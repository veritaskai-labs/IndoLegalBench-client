"use client";

import { TrendChart } from "@/components/reports/trend/TrendChart";
import { TrendNotices } from "@/components/reports/trend/TrendNotices";
import { TrendPdfButton } from "@/components/reports/trend/TrendPdfButton";
import { TrendTable } from "@/components/reports/trend/TrendTable";
import { monthLabel } from "@/lib/reports/trend/trendChart";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import type { AsyncResource } from "@/hooks/useAsyncResource";
import type { TrendGateway, TrendQuery } from "@/lib/reports/trend/trendApi";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { trendMetricLabel } from "@/lib/reports/trend/trendLabels";
import { hasDrawablePoint, hasSinglePoint, trendWarnings } from "@/lib/reports/trend/trendRules";
import type { TrendRead } from "@/types/reports";

/**
 * Isi halaman tren untuk satu kombinasi pilihan: loading, error, kosong, atau grafik dengan tabel dan unduhan.
 * Garis hanya digambar bila ada titik yang punya skor; tanpa itu hanya peringatan dan tabelnya yang tampil
 * (PBI-17 AC11). Judul tabel mengikuti pilihan metrik di layar, bukan isi balasan.
 */
const COPY = messages(
  both({
    loading: ["Memuat tren…", "Loading the trend…"],
    emptyTitle: ["Belum ada tren", "No trend yet"],
    emptyBody: [
      "Produk ini belum punya sesi yang sudah selesai dan dinilai pada jenis kasus ini.",
      "This product has no finished and graded session for this case type yet.",
    ],
    caption: ["{metric} {product} per bulan", "{metric} {product} per month"],
    single: [
      "Tren butuh data minimal dua bulan. Data {months} sudah tampil di tabel di bawah.",
      "A trend needs data from at least two months. The data of {months} is already in the table below.",
    ],
  }),
);

export function TrendResult({
  trend,
  query,
  gateway,
}: Readonly<{
  trend: AsyncResource<TrendRead> & { reload: () => void };
  query: TrendQuery;
  gateway: TrendGateway;
}>) {
  const locale = useLocale();
  const copy = COPY[locale];
  if (trend.status === "loading") return <LoadingState label={copy.loading} />;
  if (trend.status === "error") return <ErrorState message={trend.message} onRetry={trend.reload} />;

  const { points, product_name: productName } = trend.data;
  if (points.length === 0) {
    return (
      <EmptyState
        title={copy.emptyTitle}
        description={copy.emptyBody}
      />
    );
  }

  return (
    <div className="space-y-4">
      <TrendNotices warnings={trendWarnings(trend.data, locale)} />
      {hasSinglePoint(points) && <SingleMonthNote points={points} />}
      {hasDrawablePoint(points) && <TrendChart points={points} metric={query.metric} />}
      <TrendTable points={points} caption={fill(copy.caption, { metric: trendMetricLabel(query.metric, locale), product: productName })} />
      <TrendPdfButton query={query} gateway={gateway} />
    </div>
  );
}

/**
 * Hanya satu bulan punya skor (SCRUM-346 A3): sebut bulan itu, karena tidak selalu bulan ini (review #125).
 * Dipanggil hanya bila hasSinglePoint benar, jadi bulan bernilai itu pasti ada.
 */
function SingleMonthNote({ points }: Readonly<{ points: TrendRead["points"] }>) {
  const locale = useLocale();
  const scored = points.filter((point) => point.value !== null).map((point) => monthLabel(point.month, locale));
  return (
    <p role="note" className="rounded-control bg-surface px-3 py-2 text-sm text-ink-soft">
      {fill(COPY[locale].single, { months: scored.join(", ") })}
    </p>
  );
}
