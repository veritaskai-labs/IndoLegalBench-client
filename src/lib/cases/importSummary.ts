import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { ImportRow, ImportRowStatus, ImportSummary } from "@/types/caseImport";

/**
 * Aturan tampilan ringkasan impor CSV (PBI-4 AC7): filter baris, urutan, label, dan kapan tautan suite tampil.
 * Fungsi murni, supaya komponen tabel hanya merender.
 */
export type ImportFilter = "all" | ImportRowStatus;

/** Urutan tombol filter: yang gagal langsung setelah "Semua", karena itulah yang perlu diperbaiki. */
const COPY = messages(
  both({
    all: ["Semua", "All"],
    failed: ["Gagal", "Failed"],
    skipped: ["Dilewati", "Skipped"],
    created: ["Berhasil", "Created"],
    emptyAll: ["Tidak ada baris di ringkasan ini.", "There are no rows in this summary."],
    emptyFailed: ["Tidak ada baris yang gagal.", "No rows failed."],
    emptySkipped: ["Tidak ada baris yang dilewati.", "No rows were skipped."],
    emptyCreated: ["Tidak ada kasus yang berhasil masuk.", "No case was created."],
  }),
);

/** Urutan tombol saring. */
export function importFilters(): readonly ImportFilter[] {
  return ["all", "failed", "skipped", "created"];
}

export function filterLabel(filter: ImportFilter, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[filter];
}

export function statusLabel(status: ImportRowStatus, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[status];
}

/** Tabel Indonesia, untuk pemanggil yang belum memakai fungsi di atas. */
export const FILTERS: readonly { value: ImportFilter; label: string }[] = importFilters().map((value) => ({
  value,
  label: filterLabel(value, "id"),
}));

export const STATUS_LABEL: Readonly<Record<ImportRowStatus, string>> = {
  created: statusLabel("created", "id"),
  failed: statusLabel("failed", "id"),
  skipped: statusLabel("skipped", "id"),
};

export function defaultFilter(summary: ImportSummary): ImportFilter {
  return summary.failed_count > 0 ? "failed" : "all";
}

function matches(row: ImportRow, filter: ImportFilter): boolean {
  return filter === "all" || row.status === filter;
}

/** Baris untuk satu filter, urut nomor baris spreadsheet. Array dari server tidak diubah. */
export function rowsForFilter(rows: readonly ImportRow[], filter: ImportFilter): ImportRow[] {
  return rows.filter((row) => matches(row, filter)).sort((a, b) => a.row_no - b.row_no);
}

/** Dihitung dari baris, jadi angka di tombol selalu sama dengan jumlah baris yang tampil. */
export function filterCount(rows: readonly ImportRow[], filter: ImportFilter): number {
  return rows.filter((row) => matches(row, filter)).length;
}

/** Server mengarsipkan suite sementara yang kosong, jadi tautannya hanya bila ada kasus yang masuk. */
export function hasCreatedCases(summary: ImportSummary): boolean {
  return summary.success_count > 0;
}

export function emptyFilterMessage(filter: ImportFilter, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return { all: words.emptyAll, failed: words.emptyFailed, skipped: words.emptySkipped, created: words.emptyCreated }[filter];
}
