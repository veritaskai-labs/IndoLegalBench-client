"use client";

import Link from "next/link";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { LoadingState } from "@/components/ui/LoadingState";
import { useReports } from "@/hooks/useReports";
import { formatWibDate } from "@/lib/datetime/formatWib";
import { both, fill, messages, text } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { reportStatusLabel, scoreScopeLabel } from "@/lib/reports/reportRules";
import { REPORTS_COPY } from "@/lib/reports/reportsCopy";
import { httpReportsGateway, type ReportsGateway } from "@/lib/reports/reportsApi";
import type { ReportStatus, ReportSummary } from "@/types/reports";

import { ProductListCell } from "./ProductListCell";
import { PageTitle } from "@/components/ui/PageTitle";

const STATUS_CHIP: Readonly<Record<ReportStatus, string>> = {
  saved: "bg-slate-100 text-slate-700",
  published: "bg-green-100 text-green-800",
  superseded: "bg-amber-100 text-amber-900",
};

const CELL = "px-3 py-2 align-top";

const COPY = messages(
  both({
    title: ["Judul", "Title"],
    products: ["Produk", "Products"],
    caseType: ["Jenis kasus", "Case type"],
    status: ["Status", "Status"],
    created: ["Dibuat", "Created"],
    actions: ["Aksi", "Actions"],
    open: ["Buka laporan", "Open report"],
    openLabel: ["Buka laporan {title}", "Open report {title}"],
    intro: [
      "Setiap laporan tersimpan otomatis saat dibuat dan bisa dibuka ulang di sini.",
      "Every report is saved automatically when it is created and can be reopened here.",
    ],
    create: ["Buat laporan", "Create report"],
    loading: ["Memuat daftar laporan…", "Loading the report list…"],
    emptyTitle: ["Belum ada laporan tersimpan", "No saved reports yet"],
    emptyBody: ["Laporan yang Anda buat akan muncul di sini.", "Reports you create will appear here."],
  }),
);

function newestFirst(reports: readonly ReportSummary[]): ReportSummary[] {
  return [...reports].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

function ReportTable({ reports }: Readonly<{ reports: readonly ReportSummary[] }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] text-sm text-slate-800">
        <thead className="bg-slate-50 text-left text-xs text-slate-600">
          <tr>
            <th scope="col" className={CELL}>{copy.title}</th>
            <th scope="col" className={CELL}>{copy.products}</th>
            <th scope="col" className={CELL}>{copy.caseType}</th>
            <th scope="col" className={CELL}>{copy.status}</th>
            <th scope="col" className={CELL}>{copy.created}</th>
            <th scope="col" className={CELL}>{copy.actions}</th>
          </tr>
        </thead>
        <tbody>
          {newestFirst(reports).map((report) => (
            <tr key={report.id} className="border-t border-slate-100">
              <th scope="row" className={`${CELL} text-left font-bold text-ink`}>
                {report.title}
              </th>
              <td className={CELL}>
                <ProductListCell labels={report.products} />
              </td>
              <td className={CELL}>{scoreScopeLabel(report.score_scope, locale)}</td>
              <td className={CELL}>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CHIP[report.status]}`}>
                  {reportStatusLabel(report.status, locale)}
                </span>
              </td>
              <td className={`${CELL} whitespace-nowrap`}>{formatWibDate(report.created_at)}</td>
              <td className={CELL}>
                <IconButton
                  icon="tinjauan"
                  href={`/reports/comparisons/${encodeURIComponent(report.id)}`}
                  label={fill(copy.openLabel, { title: report.title })}
                  tooltip={copy.open}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Daftar laporan (D3 langkah 10), disaring server sesuai peran (D9). Tombol Terbitkan ada di halaman satu laporan
 * (PBI-17 SCRUM-335). Kolom Produk menggantikan kolom bahasa (SCRUM-364, AC9 dan AC10).
 */
export function SavedReportList({ gateway = httpReportsGateway }: Readonly<{ gateway?: ReportsGateway }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const words = text(REPORTS_COPY, locale);
  const reports = useReports(gateway);

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: words.reports, href: "/reports" }, { label: words.comparisonReports }]} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <PageTitle>{words.comparisonReports}</PageTitle>
          <p className="text-sm text-slate-600">{copy.intro}</p>
        </div>
        {/* Semua peran boleh membuat laporan (SCRUM-321), jadi tautan ini tampil di setiap keadaan daftar. */}
        <Link href="/reports/comparisons/new" className={buttonClasses({ variant: "primary" })}>
          <Icon name="tambah" />
          {copy.create}
        </Link>
      </div>
      {reports.status === "loading" && <LoadingState label={copy.loading} />}
      {reports.status === "error" && <ErrorState variant="card" message={reports.message} onRetry={reports.reload} />}
      {reports.status === "ready" &&
        (reports.data.length === 0 ? (
          <EmptyState title={copy.emptyTitle} description={copy.emptyBody} />
        ) : (
          <ReportTable reports={reports.data} />
        ))}
    </div>
  );
}
