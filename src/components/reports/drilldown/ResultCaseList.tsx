"use client";

import Link from "next/link";
import { useMemo } from "react";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { buttonClasses } from "@/components/ui/Button";
import { type Column, DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { useDrilldownReport, useResultCases } from "@/hooks/useReportDrilldown";
import { both, fill, messages, type Locale } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { formatScore } from "@/lib/grading/scoreFormat";
import { httpDrilldownGateway, type DrilldownGateway } from "@/lib/reports/drilldownApi";
import {
  canRetryDrilldown,
  contentRequestText,
  type ProductNumber,
  reportTrail,
  resultCaseHref,
  resultCasesHref,
  sameSplitProducts,
} from "@/lib/reports/drilldownRules";
import { measurementKindLabel, REPORT_LABELS } from "@/lib/reports/reportLabels";
import { httpReportsGateway, type ReportsGateway } from "@/lib/reports/reportsApi";
import type { SortState } from "@/lib/ui/tableModel";
import type { ReportCaseScoreRead, ReportResultCasesRead } from "@/types/reports";
import { PageTitle } from "@/components/ui/PageTitle";

const COPY = messages(
  both({
    trail: ["Kasus di balik angka", "Cases behind the number"],
    loading: ["Memuat kasus…", "Loading cases…"],
    heading: ["Kasus di balik angka {product}", "Cases behind the number {product}"],
    caseCode: ["Kode kasus", "Case code"],
    version: ["Versi", "Version"],
    caseType: ["Jenis kasus", "Case type"],
    content: ["Isi kasus", "Case content"],
    open: ["Buka jawaban", "Open answer"],
    closed: ["Tertutup", "Closed"],
    countOne: ["1 kasus", "1 case"],
    countMany: ["{n} kasus", "{n} cases"],
    emptyTitle: ["Tidak ada kasus di balik angka ini", "No cases behind this number"],
    emptyBody: ["Angka ini tidak dibentuk oleh kasus dasar mana pun.", "This number is not built from any base case."],
    products: ["Produk di laporan ini", "Products in this report"],
  }),
);
const SPLIT_TAG: Readonly<Record<ReportCaseScoreRead["split_tag"], string>> = { test: "Test", dev: "Dev" };
const PAGE_SIZE = 10;

/**
 * Kolom daftar kasus (SCRUM-346 A2): pengurutan dan paginasi bersama DataTable (AC4). Kode kasus menjadi tautan
 * hanya bila server menyatakan isinya boleh dibuka peran ini (AC3, content_visible); kolom terakhir adalah aksi
 * "Buka jawaban" untuk kasus yang sama, atau "Tertutup" (temuan N6). Tautannya membawa urutan daftar, supaya
 * "Kasus berikutnya" di detail kasus mengikuti urutan yang sama (SCRUM-378).
 */
function caseColumns(
  reportId: string,
  resultId: string,
  sort: SortState | null,
  locale: Locale,
): Column<ReportCaseScoreRead>[] {
  const copy = COPY[locale];
  const labels = REPORT_LABELS[locale];
  const href = (item: ReportCaseScoreRead) => resultCaseHref(reportId, resultId, item.case_id, sort);
  return [
    {
      key: "case_code",
      header: copy.caseCode,
      sortable: true,
      cell: (item) =>
        item.content_visible ? (
          <Link href={href(item)} className="font-medium text-accent-ink hover:underline">
            {item.case_code}
          </Link>
        ) : (
          <span className="font-medium text-ink">{item.case_code}</span>
        ),
    },
    { key: "case_version_no", header: copy.version, cell: (item) => `v${item.case_version_no}` },
    { key: "split_tag", header: copy.caseType, cell: (item) => SPLIT_TAG[item.split_tag] },
    { key: "det_score", header: labels.deterministic, sortable: true, cell: (item) => formatScore(item.det_score) },
    { key: "llm_score", header: labels.llm, sortable: true, cell: (item) => formatScore(item.llm_score) },
    {
      key: "open",
      header: copy.content,
      cell: (item) =>
        item.content_visible ? (
          <Link
            href={href(item)}
            className={`${buttonClasses({ variant: "ghost", size: "sm" })} relative`}
          >
            {copy.open} <span className="sr-only">{item.case_code}</span>
            <span aria-hidden="true"> ›</span>
          </Link>
        ) : (
          <span className="text-xs text-muted">{copy.closed}</span>
        ),
    },
  ];
}

/** Urutan daftar dan perubahannya; disimpan halaman di alamat (?urut=), lihat parseCaseSort (SCRUM-378). */
type SortProps = Readonly<{ sort: SortState | null; onSortChange?: (sort: SortState) => void }>;

function CaseTable({ reportId, data, sort, onSortChange }: Readonly<{ reportId: string; data: ReportResultCasesRead }> & SortProps) {
  // Kunci dan arahnya, bukan objek sort, supaya objek baru dari alamat yang sama tidak membangun ulang kolom.
  const sortKey = sort?.key;
  const direction = sort?.direction;
  const locale = useLocale();
  const copy = useText(COPY);
  const columns = useMemo(
    () => caseColumns(reportId, data.result_id, sortKey && direction ? { key: sortKey, direction } : null, locale),
    [reportId, data.result_id, sortKey, direction, locale],
  );
  return (
    <DataTable
      columns={columns}
      rows={data.cases}
      rowKey={(item) => item.case_id}
      pageSize={PAGE_SIZE}
      caption={fill(copy.heading, { product: data.product_label })}
      initialSort={sort}
      onSortChange={onSortChange}
    />
  );
}

/**
 * Pindah ke angka yang sama milik produk lain di laporan ini tanpa kembali ke laporan (SCRUM-346 A2). Hanya tampil
 * bila laporan sudah dimuat dan punya lebih dari satu produk untuk jenis nilai ini.
 */
function ProductSwitch({
  reportId,
  resultId,
  products,
  sort,
}: Readonly<{ reportId: string; resultId: string; products: readonly ProductNumber[]; sort: SortState | null }>) {
  const copy = useText(COPY);
  if (products.length < 2) return null;
  return (
    <nav aria-label={copy.products}>
      <ul className="flex list-none flex-wrap gap-2 p-0">
        {products.map((product) => {
          const current = product.resultId === resultId;
          return (
            <li key={product.resultId}>
              <Link
                href={resultCasesHref(reportId, product.resultId, sort)}
                aria-current={current ? "page" : undefined}
                // Pil, bukan tombol: bentuk dan isi hitamnya tetap; hanya hover-nya sama dengan Button ghost (review #135).
                className="inline-flex h-8 items-center rounded-full border border-line px-3 text-xs font-medium text-ink hover:bg-surface aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              >
                {product.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CaseListBody({
  reportId,
  data,
  products,
  sort,
  onSortChange,
}: Readonly<{ reportId: string; data: ReportResultCasesRead; products: readonly ProductNumber[] }> & SortProps) {
  const someHidden = data.cases.some((item) => !item.content_visible);
  const locale = useLocale();
  const copy = COPY[locale];
  const labels = REPORT_LABELS[locale];
  const count = data.cases.length === 1 ? copy.countOne : fill(copy.countMany, { n: data.cases.length });
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <PageTitle>{fill(copy.heading, { product: data.product_label })}</PageTitle>
        <p className="text-sm text-slate-600">
          {labels.splits[data.score_split]} · {measurementKindLabel(data.measurement_kind, locale)} · {labels.rubric}{" "}
          {data.rubric_version} · {count}
        </p>
      </div>
      <ProductSwitch reportId={reportId} resultId={data.result_id} products={products} sort={sort} />
      {data.cases.length === 0 ? (
        <EmptyState title={copy.emptyTitle} description={copy.emptyBody} />
      ) : (
        <CaseTable reportId={reportId} data={data} sort={sort} onSortChange={onSortChange} />
      )}
      {someHidden && (
        <p role="note" className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
          {contentRequestText(locale)}
        </p>
      )}
    </div>
  );
}

/**
 * Daftar kasus dan versi kasus di balik satu angka laporan, beserta skornya (PBI-16 AC1, D6 langkah 1–3). Semua
 * peran yang boleh membaca laporan melihat daftar ini; isi kasus hanya terbuka sesuai content_visible (AC3).
 * Laporannya ikut dimuat sebagai konteks (SCRUM-346 A2): judul di breadcrumb dan pindah produk. Bila laporan gagal
 * dimuat, daftar tetap tampil dengan breadcrumb biasa. Urutan yang dipilih datang dari alamat dan dilaporkan
 * kembali ke halaman, supaya kembali dari detail kasus membuka urutan yang sama (SCRUM-378).
 */
export function ResultCaseList({
  reportId,
  resultId,
  sort = null,
  onSortChange,
  gateway = httpDrilldownGateway,
  reportsGateway = httpReportsGateway,
}: Readonly<{
  reportId: string;
  resultId: string;
  sort?: SortState | null;
  onSortChange?: (sort: SortState) => void;
  gateway?: DrilldownGateway;
  reportsGateway?: ReportsGateway;
}>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const cases = useResultCases(reportId, resultId, gateway);
  const report = useDrilldownReport(reportId, reportsGateway);
  const products =
    report.status === "ready" && cases.status === "ready" ? sameSplitProducts(report.data, cases.data.score_split) : [];

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          ...reportTrail(reportId, report.status === "ready" ? report.data.title : null, locale),
          { label: copy.trail },
        ]}
      />
      {cases.status === "loading" && <LoadingState label={copy.loading} />}
      {cases.status === "error" && (
        <ErrorState
          variant="card"
          message={cases.message}
          onRetry={canRetryDrilldown(cases.message) ? cases.reload : undefined}
        />
      )}
      {cases.status === "ready" && (
        <CaseListBody reportId={reportId} data={cases.data} products={products} sort={sort} onSortChange={onSortChange} />
      )}
    </div>
  );
}
