"use client";

import Link from "next/link";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { IconButton } from "@/components/ui/IconButton";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAsyncResource } from "@/hooks/useAsyncResource";
import { both, fill, messages, text } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { formatWibDate } from "@/lib/datetime/formatWib";
import { httpPublicationGateway, type PublicationGateway } from "@/lib/reports/publicationApi";
import { productLabelsText, publishedListErrorMessage, versionLabel } from "@/lib/reports/publicationRules";
import { REPORTS_COPY } from "@/lib/reports/reportsCopy";
import type { PublishedReportListItem } from "@/types/reports";
import { PageTitle } from "@/components/ui/PageTitle";

const CELL = "px-3 py-2 align-top";

const COPY = messages(
  both({
    title: ["Judul", "Title"],
    version: ["Versi", "Version"],
    products: ["Produk", "Products"],
    published: ["Diterbitkan", "Published"],
    actions: ["Aksi", "Actions"],
    open: ["Buka laporan", "Open report"],
    openLabel: ["Buka laporan {title}", "Open report {title}"],
    intro: [
      "Laporan perbandingan yang diterbitkan Admin, untuk semua pengguna yang login. Versi lama yang sudah diganti tetap tersimpan dan bisa dibuka dari",
      "Comparison reports published by an Admin, for every signed-in user. Old versions that were replaced stay saved and can be opened from",
    ],
    loading: ["Memuat daftar laporan terbit…", "Loading the published reports…"],
    emptyTitle: ["Belum ada laporan terbit", "No published reports yet"],
    emptyBody: [
      "Laporan yang diterbitkan Admin akan muncul di sini.",
      "Reports published by an Admin will appear here.",
    ],
  }),
);

function PublishedTable({ items }: Readonly<{ items: readonly PublishedReportListItem[] }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] text-sm text-slate-800">
        <thead className="bg-slate-50 text-left text-xs text-slate-600">
          <tr>
            <th scope="col" className={CELL}>{copy.title}</th>
            <th scope="col" className={CELL}>{copy.version}</th>
            <th scope="col" className={CELL}>{copy.products}</th>
            <th scope="col" className={CELL}>{copy.published}</th>
            <th scope="col" className={CELL}>{copy.actions}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t border-slate-100">
              <th scope="row" className={`${CELL} text-left font-bold text-ink`}>
                {item.title}
              </th>
              <td className={`${CELL} whitespace-nowrap`}>{versionLabel(item.version_no, locale)}</td>
              <td className={CELL}>{productLabelsText(item.product_labels, locale)}</td>
              <td className={`${CELL} whitespace-nowrap`}>{formatWibDate(item.published_at)}</td>
              <td className={CELL}>
                <IconButton
                  icon="tinjauan"
                  href={`/reports/comparisons/${encodeURIComponent(item.report_id)}`}
                  label={fill(copy.openLabel, { title: item.title })}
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
 * Laporan terbit (PBI-17 SCRUM-335, AC9): versi yang sedang terbit, terbaru dulu seperti urutan server, untuk
 * semua pengguna yang login. Hanya di dalam platform: tidak ada tautan publik atau tombol bagikan. Nama produk
 * adalah label beku dari server menurut aturan PBI-15 (AC10). Versi yang sudah diganti tidak ada di daftar ini
 * tetapi tetap tersimpan dan bisa dibuka dari Laporan perbandingan (status Digantikan).
 */
export function PublishedReportList({ gateway = httpPublicationGateway }: Readonly<{ gateway?: PublicationGateway }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const words = text(REPORTS_COPY, locale);
  const published = useAsyncResource<PublishedReportListItem[]>(
    "published-reports",
    () => gateway.listPublished(),
    () => publishedListErrorMessage(),
  );

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: words.reports, href: "/reports" }, { label: words.publishedReports }]} />
      <div>
        <PageTitle>{words.publishedReports}</PageTitle>
        <p className="text-sm text-slate-600">
          {copy.intro}{" "}
          <Link href="/reports/comparisons" className="font-bold text-ink hover:underline">
            {words.comparisonReports}
          </Link>
          .
        </p>
      </div>
      {published.status === "loading" && <LoadingState label={copy.loading} />}
      {published.status === "error" && <ErrorState variant="card" message={published.message} onRetry={published.reload} />}
      {published.status === "ready" &&
        (published.data.length === 0 ? (
          <EmptyState title={copy.emptyTitle} description={copy.emptyBody} />
        ) : (
          <PublishedTable items={published.data} />
        ))}
    </div>
  );
}
