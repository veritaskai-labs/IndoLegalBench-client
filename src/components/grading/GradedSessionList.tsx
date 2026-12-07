"use client";

import { useMemo } from "react";

import { DataTable, EmptyState, ErrorState, IconButton, LoadingState, type Column } from "@/components/ui";
import type { AsyncResource } from "@/hooks/useAsyncResource";
import { formatWib } from "@/lib/datetime/formatWib";
import {
  gradedAtSortValue,
  judgeLabel,
  reportRunHref,
  reportRunStatusLabel,
  rubricVersionSortValue,
} from "@/lib/grading/gradingRules";
import { formatRupiah } from "@/lib/providers/format";
import type { GradedRunListItem } from "@/types/grading";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

const COPY = messages(
  both({
    session: ["Sesi", "Session"],
    product: ["Produk", "Product"],
    judge: ["LLM judge", "LLM judge"],
    rubric: ["Versi rubrik", "Rubric version"],
    graded: ["Dinilai", "Graded"],
    status: ["Status", "Status"],
    measurementCost: ["Biaya pengukuran", "Measurement cost"],
    gradingCost: ["Biaya penilaian", "Grading cost"],
    total: ["Total", "Total"],
    actions: ["Aksi", "Actions"],
    openLabel: ["Buka hasil {name}", "Open the results of {name}"],
    openTip: ["Buka hasil", "Open results"],
    caption: ["Hasil penilaian per run", "Grading results per run"],
    emptyTitle: ["Belum ada sesi yang dinilai.", "No graded sessions yet."],
    emptyBody: [
      "Sesi tampil di sini setelah selesai dan dinilai Admin.",
      "Sessions appear here once they are finished and graded by an Admin.",
    ],
  }),
);

type Locale = ReturnType<typeof useLocale>;
type Copy = (typeof COPY)[Locale];

const NO_VALUE = "–";

/** Biaya tersimpan. Null adalah tanda kosong, bukan Rp 0. */
function formatCost(value: string | null): string {
  return value === null ? NO_VALUE : formatRupiah(value);
}

function costColumn(
  key: "measurement_cost_idr" | "judge_cost_idr" | "total_cost_idr",
  header: string,
): Column<GradedRunListItem> {
  return { key, header, sortable: true, cell: (item) => <span className="tabular-nums">{formatCost(item[key])}</span> };
}

/** Kolom tabel Laporan. Semua rata kiri, dan hanya kolom yang berguna untuk dibandingkan yang bisa diurutkan. */
function buildColumns(copy: Copy, locale: Locale): Column<GradedRunListItem>[] {
  return [
    { key: "label", header: copy.session, sortable: true, cell: (item) => <span className="font-semibold text-ink">{item.label}</span> },
    { key: "product_name", header: copy.product, sortable: true, cell: (item) => item.product_name },
    { key: "judge", header: copy.judge, cell: (item) => judgeLabel(item.judge, locale) ?? NO_VALUE },
    {
      key: "rubric_version",
      header: copy.rubric,
      sortable: true,
      sortValue: (item) => rubricVersionSortValue(item.rubric_version),
      cell: (item) => item.rubric_version,
    },
    {
      key: "graded_at",
      header: copy.graded,
      sortable: true,
      sortValue: (item) => gradedAtSortValue(item.graded_at),
      cell: (item) => <span className="whitespace-nowrap">{formatWib(item.graded_at)}</span>,
    },
    { key: "status", header: copy.status, cell: (item) => reportRunStatusLabel(item, locale) },
    costColumn("measurement_cost_idr", copy.measurementCost),
    costColumn("judge_cost_idr", copy.gradingCost),
    costColumn("total_cost_idr", copy.total),
    {
      key: "actions",
      header: copy.actions,
      cell: (item) => (
        <IconButton icon="tinjauan" href={reportRunHref(item)} label={fill(copy.openLabel, { name: item.label })} tooltip={copy.openTip} />
      ),
    },
  ];
}

/**
 * Daftar hasil penilaian di Laporan, satu baris per grading run (PBI-14 AC8, PBI-22 AC9, K-21):
 * nilai ulang menambah baris dan baris lama tetap ada, jadi judge dan versi rubrik bisa dibedakan.
 * Biaya pengukuran, biaya penilaian, dan total datang dari GET /results/sessions (SCRUM-299) dan
 * memakai formatRupiah. Null memakai tanda kosong yang sama dengan judge yang tidak ada. 0.00
 * tetap Rupiah, termasuk biaya pengukuran sesi manual.
 *
 * SCRUM-392 (PBI-25 AC12, AC16): tabelnya DataTable bersama, jadi urutan dan paginasinya sama dengan tabel lain.
 * Semua kolom rata kiri. Nama sesi teks hitam tebal, bukan tautan; run dibuka dari ikon di kolom Aksi, dan ikon itu
 * membuka run barisnya sendiri, bukan selalu run terbaru. Aturan urut versi rubrik dan waktu ada di gradingRules.
 * Data dan muat ulang datang dari useGradedSessions, dan server yang menyaring sesi serta peran.
 */
export function GradedSessionList({
  sessions,
}: Readonly<{ sessions: AsyncResource<GradedRunListItem[]> & { reload: () => void } }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const columns = useMemo(() => buildColumns(copy, locale), [copy, locale]);

  if (sessions.status === "loading") return <LoadingState />;
  if (sessions.status === "error") return <ErrorState variant="card" message={sessions.message} onRetry={sessions.reload} />;

  return (
    <DataTable
      columns={columns}
      rows={sessions.data}
      rowKey={(item) => item.grading_run_id}
      caption={copy.caption}
      empty={<EmptyState title={copy.emptyTitle} description={copy.emptyBody} />}
    />
  );
}
