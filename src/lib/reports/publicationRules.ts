import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { formatWibDate } from "@/lib/datetime/formatWib";
import type { Role } from "@/lib/auth";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import type { ReplaceCandidate, ReportSummary } from "@/types/reports";

import { REPORTS_COPY } from "./reportsCopy";

const COPY = messages(
  both({
    devScores: [
      "Laporan ini memuat skor dev, jadi tidak bisa diterbitkan. Buat laporan dengan nilai Test untuk diterbitkan.",
      "This report contains dev scores, so it cannot be published. Create a report with Test values to publish it.",
    ],
    notPublishable: [
      "Laporan ini sudah terbit atau versi yang dipilih sudah diganti. Tutup dialog lalu muat ulang halaman.",
      "This report is already published, or the selected version has been replaced. Close the dialog and reload the page.",
    ],
    publicationGone: [
      "Versi terbit yang dipilih sudah tidak ada. Tutup dialog lalu pilih lagi.",
      "The selected published version no longer exists. Close the dialog and choose again.",
    ],
    productsMismatch: [
      "Laporan pengganti harus membandingkan produk yang sama dengan versi yang diganti. Tutup dialog lalu pilih lagi.",
      "The replacement report must compare the same products as the version it replaces. Close the dialog and choose again.",
    ],
    notFound: ["Laporan tidak ditemukan.", "Report not found."],
    adminOnly: ["Hanya Admin yang bisa menerbitkan laporan.", "Only Admins can publish reports."],
    publishFailed: ["Laporan gagal diterbitkan. Coba lagi.", "The report could not be published. Try again."],
    listFailed: ["Gagal memuat daftar laporan terbit. Coba lagi.", "Could not load the published reports. Try again."],
    candidatesFailed: [
      "Gagal memuat laporan dengan produk yang sama. Coba lagi.",
      "Could not load the reports with the same products. Try again.",
    ],
    created: ["dibuat", "created"],
    published: ["terbit", "published"],
  }),
);

/**
 * Aturan penerbitan laporan di layar (PBI-17 SCRUM-335, AC9, AC10, AC12). Server (SCRUM-332) tetap menjadi
 * penentu: layar hanya menyembunyikan tombol yang pasti ditolak dan menerjemahkan penolakan server.
 */

export const REPORT_HAS_DEV_SCORES = "REPORT_HAS_DEV_SCORES";
export const REPORT_NOT_PUBLISHABLE = "REPORT_NOT_PUBLISHABLE";
export const PUBLICATION_NOT_FOUND = "PUBLICATION_NOT_FOUND";
export const REPORT_NOT_FOUND = "REPORT_NOT_FOUND";
/** SCRUM-371: server menolak penggantian bila set produk kedua laporan berbeda, walau layar sudah menyaring. */
export const REPORT_PRODUCTS_MISMATCH = "REPORT_PRODUCTS_MISMATCH";

/** Sama maknanya dengan pesan server (ensure_publishable), dipakai sebelum dan sesudah tombol ditekan. */
export function devScoresMessage(locale: Locale = getLanguage()): string {
  return text(COPY, locale).devScores;
}

/** AC9: penerbitan manual oleh Admin saja. */
export function canPublish(role: Role): boolean {
  return role === "admin";
}

export type PublishState = "ready" | "dev_scores" | "already_published" | "superseded";

/** Tertutup bawaan seperti server: penanda dev ATAU jenis nilai selain Test sudah cukup untuk menolak (AC12). */
export function publishState(report: Pick<ReportSummary, "status" | "has_dev_scores" | "score_scope">): PublishState {
  if (report.status === "published") return "already_published";
  if (report.status === "superseded") return "superseded";
  if (report.has_dev_scores || report.score_scope !== "test") return "dev_scores";
  return "ready";
}

export function publishErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  if (error instanceof ApiError) {
    // Kalimat server didahulukan supaya keduanya tidak berbeda; DEV_SCORES_MESSAGE untuk sebelum tombol ditekan.
    if (error.code === REPORT_HAS_DEV_SCORES) return error.serverMessage ?? words.devScores;
    if (error.code === REPORT_NOT_PUBLISHABLE) return words.notPublishable;
    if (error.code === PUBLICATION_NOT_FOUND) return words.publicationGone;
    if (error.code === REPORT_PRODUCTS_MISMATCH) return words.productsMismatch;
    if (error.status === 404) return words.notFound;
    if (error.status === 403) return words.adminOnly;
  }
  return words.publishFailed;
}

/** Semua peran yang login boleh membaca daftarnya (AC9), jadi gagal di sini selalu layak dicoba lagi. */
export function publishedListErrorMessage(locale: Locale = getLanguage()): string {
  return text(COPY, locale).listFailed;
}

export function versionLabel(versionNo: number, locale: Locale = getLanguage()): string {
  return fill(text(REPORTS_COPY, locale).version, { n: versionNo });
}

/** Gagal memuat pilihan ganti versi (SCRUM-373); selalu layak dicoba lagi karena pemanggilnya Admin. */
export function replaceCandidatesErrorMessage(locale: Locale = getLanguage()): string {
  return text(COPY, locale).candidatesFailed;
}

/**
 * Satu pilihan di dropdown ganti versi (SCRUM-373, feedback UAT sprint 4). Produk dan tanggal ikut ditulis supaya
 * Admin bisa membedakan laporan dengan judul mirip dan melihat produknya sama. Versi terbit punya nomor versi dan
 * tanggal terbit; laporan tersimpan pengganti belum terbit, jadi tanggalnya tanggal dibuat (server SCRUM-371).
 */
export function replaceCandidateLabel(
  candidate: Pick<ReplaceCandidate, "title" | "version_no" | "product_labels" | "date">,
  locale: Locale = getLanguage(),
): string {
  const words = text(COPY, locale);
  const products = productLabelsText(candidate.product_labels, locale);
  const date = formatWibDate(candidate.date);
  if (candidate.version_no == null) return `${candidate.title} · ${products} · ${words.created} ${date}`;
  return `${candidate.title} (${versionLabel(candidate.version_no, locale)}) · ${products} · ${words.published} ${date}`;
}

/** AC10: nama sudah dibekukan server menurut aturan PBI-15 (nama asli atau kode); layar tidak mengubahnya. */
export function productLabelsText(labels: readonly string[], locale: Locale = getLanguage()): string {
  return labels.length > 0 ? labels.join(", ") : text(REPORTS_COPY, locale).noProducts;
}
