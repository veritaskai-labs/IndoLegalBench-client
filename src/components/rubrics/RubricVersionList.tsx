"use client";

import { useMemo, useState } from "react";

import { RubricVersionDrawer } from "@/components/rubrics/RubricVersionDrawer";
import { Badge, type Column, DataTable, EmptyState, IconButton, Pager } from "@/components/ui";
import { sortNewestFirst, toVersionRow, type VersionRow, versionRangeText } from "@/lib/rubrics/rubricVersion";
import { paginate } from "@/lib/ui/tableModel";
import type { RubricVersionSummary } from "@/types/rubric";
import { both, fill, messages, type Locale } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

/** Kartu ponsel per halaman (A3): lima kartu masih muat satu layar 390 px. */
const CARDS_PER_PAGE = 5;

const COPY = messages(
  both({
    emptyTitle: ["Belum ada versi rubrik", "No rubric version yet"],
    emptyText: ["Sesi belum bisa dinilai sebelum ada versi aktif.", "A session cannot be graded until a version is active."],
    version: ["Versi", "Version"],
    effective: ["Berlaku sejak", "Effective from"],
    createdBy: ["Dibuat oleh", "Created by"],
    approvedBy: ["Disetujui oleh", "Approved by"],
    approvedAt: ["Tanggal persetujuan", "Approval date"],
    status: ["Status", "Status"],
    list: ["Versi rubrik", "Rubric versions"],
    actions: ["Aksi", "Actions"],
    viewLabel: ["Lihat detail {title}", "View details of {title}"],
    viewTip: ["Lihat detail versi", "View version details"],
  }),
);

function StatusBadge({ row }: Readonly<{ row: VersionRow }>) {
  return (
    <Badge tone={row.isActive ? "green" : "gray"} dot>
      {row.statusLabel}
    </Badge>
  );
}

/**
 * Garis hijau versi aktif (A1) di tepi kiri baris. Bayangan inset di sel pertama mengikuti tinggi baris
 * yang sebenarnya, juga bila nama penyetuju yang panjang membuat baris lebih tinggi.
 */
const ACTIVE_ROW = "[&>td:first-child]:shadow-[inset_3px_0_0_var(--color-success)]";

/** Ikon mata satu versi (SCRUM-389). Label memuat nama versinya supaya pembaca layar bisa membedakan baris. */
function ViewButton({ row, onView }: Readonly<{ row: VersionRow; onView: (id: string) => void }>) {
  const copy = COPY[useLocale()];
  return <IconButton icon="tinjauan" label={fill(copy.viewLabel, { title: row.title })} tooltip={copy.viewTip} onClick={() => onView(row.id)} />;
}

function columns(locale: Locale, onView: (id: string) => void): readonly Column<VersionRow>[] {
  const copy = COPY[locale];
  return [
    { key: "title", header: copy.version, cell: (row) => <span className="text-sm font-semibold text-ink">{row.title}</span> },
    { key: "effectiveDate", header: copy.effective, cell: (row) => <span className="text-muted">{row.effectiveDate}</span> },
    { key: "createdBy", header: copy.createdBy, cell: (row) => row.createdBy },
    { key: "approverName", header: copy.approvedBy, cell: (row) => row.approverName },
    { key: "approvedAt", header: copy.approvedAt, cell: (row) => <span className="text-muted">{row.approvedAt}</span> },
    { key: "status", header: copy.status, cell: (row) => <StatusBadge row={row} /> },
    {
      key: "actions",
      header: copy.actions,
      cell: (row) => (
        <div className="flex items-center justify-end gap-0.5">
          <ViewButton row={row} onView={onView} />
        </div>
      ),
    },
  ];
}

function Field({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="flex justify-between gap-3 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}

/** Kartu per versi untuk ponsel (A3, pola lapDetail ponsel 390): tabel enam kolom tidak muat. */
function VersionCards({ rows, onView }: Readonly<{ rows: VersionRow[]; onView: (id: string) => void }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const [page, setPage] = useState(1);
  const paged = paginate(rows, page, CARDS_PER_PAGE);
  const from = (paged.page - 1) * CARDS_PER_PAGE + 1;

  if (rows.length === 0) {
    return <EmptyState title={copy.emptyTitle} description={copy.emptyText} className="rounded-control border border-line bg-paper" />;
  }

  return (
    <div className="space-y-3">
      <ul aria-label={copy.list} className="space-y-3">
        {paged.items.map((row) => (
          <li
            key={row.id}
            className={`rounded-control border border-line border-l-[3px] bg-paper p-4 ${row.isActive ? "border-l-success" : ""}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">{row.title}</span>
              <div className="flex items-center gap-1">
                <StatusBadge row={row} />
                <ViewButton row={row} onView={onView} />
              </div>
            </div>
            <dl className="space-y-1">
              <Field label={copy.effective} value={row.effectiveDate} />
              <Field label={copy.approvedBy} value={row.approver} />
              <Field label={copy.createdBy} value={row.createdBy} />
            </dl>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted">{versionRangeText({ from, to: from + paged.items.length - 1, total: paged.total }, locale)}</p>
      {paged.lastPage > 1 && <Pager page={paged.page} lastPage={paged.lastPage} onPageChange={setPage} />}
    </div>
  );
}

/**
 * Daftar versi rubrik, read-only (PBI-14 AC7): versi tidak pernah diubah di tempat, perubahan adalah
 * versi baru. SCRUM-375: DataTable dengan footer jumlah versi (A1), penyetuju dan tanggalnya di kolom
 * sendiri (A2), dan kartu di ponsel (A3). Semua teks tampil datang dari toVersionRow. SCRUM-389: ikon mata
 * di tiap baris dan kartu membuka sidebar detail versi tanpa pindah halaman.
 */
export function RubricVersionList({ versions }: Readonly<{ versions: RubricVersionSummary[] }>) {
  // Baris yang sama di tiap render: DataTable kembali ke halaman 1 bila identitas barisnya berubah.
  const locale = useLocale();
  const copy = COPY[locale];
  const rows = useMemo(
    () => sortNewestFirst(versions).map((version) => toVersionRow(version, locale)),
    [versions, locale],
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const tableColumns = useMemo(() => columns(locale, setOpenId), [locale]);

  return (
    <>
      <div className="hidden sm:block">
        <DataTable
          caption={copy.list}
          columns={tableColumns}
          rows={rows}
          rowKey={(row) => row.id}
          empty={<EmptyState title={copy.emptyTitle} description={copy.emptyText} />}
          summary={(range) => versionRangeText(range, locale)}
          rowClassName={(row) => (row.isActive ? ACTIVE_ROW : undefined)}
        />
      </div>
      <div className="sm:hidden">
        <VersionCards rows={rows} onView={setOpenId} />
      </div>
      {openId !== null && <RubricVersionDrawer versionId={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
