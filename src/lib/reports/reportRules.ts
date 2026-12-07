import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import { productLabelsText } from "@/lib/reports/publicationRules";
import type { ReportLanguage, ReportStatus, ScoreScope } from "@/types/reports";

const COPY = messages(
  both({
    saved: ["Tersimpan", "Saved"],
    published: ["Terbit", "Published"],
    superseded: ["Digantikan", "Superseded"],
    test: ["Test", "Test"],
    dev: ["Dev", "Dev"],
    devTest: ["Dev + Test", "Dev + Test"],
    hidden: [
      "Laporan tidak ditemukan atau Anda tidak punya akses untuk membukanya.",
      "The report was not found, or you do not have access to open it.",
    ],
    loadFailed: ["Gagal memuat laporan. Coba lagi.", "Could not load the report. Try again."],
    listFailed: ["Gagal memuat daftar laporan. Coba lagi.", "Could not load the report list. Try again."],
    pdfFailed: ["PDF gagal dimuat. Coba lagi.", "The PDF could not be loaded. Try again."],
    otherProducts: ["+{n} produk lain", "+{n} more products"],
  }),
);

/** Label status di bagian aplikasi, dalam bahasa akun. */
export function reportStatusLabel(status: ReportStatus, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[status];
}

/** Jenis nilai laporan untuk daftar laporan tersimpan (PBI-15 AC14). */
export function scoreScopeLabel(scope: ScoreScope, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return scope === "dev_test" ? words.devTest : words[scope];
}

export function hiddenReportText(locale: Locale = getLanguage()): string {
  return text(COPY, locale).hidden;
}

/** Label tombol "+N produk lain" di kolom Produk. */
export function otherProductsLabel(count: number, locale: Locale = getLanguage()): string {
  return text(COPY, locale).otherProducts.replace("{n}", String(count));
}

/** Still Indonesian aliases until the report builder form reads the functions above (next commit). */
export const REPORT_STATUS_LABEL: Readonly<Record<ReportStatus, string>> = {
  saved: COPY.id.saved,
  published: COPY.id.published,
  superseded: COPY.id.superseded,
};
export const SCORE_SCOPE_LABEL: Readonly<Record<ScoreScope, string>> = {
  test: COPY.id.test,
  dev: COPY.id.dev,
  dev_test: COPY.id.devTest,
};
export const HIDDEN_REPORT = COPY.id.hidden;

/** Satu pesan untuk semua status ini supaya halaman tidak membocorkan laporan milik orang lain (D9); 422 = id salah ketik. */
const HIDDEN_STATUSES = new Set([403, 404, 422]);

function isHiddenReport(error: unknown): boolean {
  return error instanceof ApiError && HIDDEN_STATUSES.has(error.status);
}

export function reportErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return isHiddenReport(error) ? hiddenReportText(locale) : text(COPY, locale).loadFailed;
}

/** Semua peran boleh membaca daftarnya (D9), jadi gagal di sini selalu layak dicoba lagi. */
export function reportListErrorMessage(locale: Locale = getLanguage()): string {
  return text(COPY, locale).listFailed;
}

export function pdfErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return isHiddenReport(error) ? hiddenReportText(locale) : text(COPY, locale).pdfFailed;
}

/**
 * Pratinjau PDF di dalam halaman hanya kalau browser menyatakan bisa menampilkan PDF (Fase 0 K5). Properti
 * yang tidak ada, seperti di browser lama, dianggap tidak bisa; sebagian besar ponsel juga menjawab false.
 */
export function supportsInlinePdf(nav: { pdfViewerEnabled?: boolean } | undefined): boolean {
  return nav?.pdfViewerEnabled === true;
}

/**
 * Nama berkas unduhan sama dengan server (pdf.py report_pdf_filename): memakai id, bukan judul yang diketik
 * pengguna. Id datang dari URL, jadi karakter selain huruf, angka, garis bawah, dan tanda hubung diganti.
 */
export function reportPdfFileName(reportId: string, language: ReportLanguage): string {
  return `laporan-${reportId.replaceAll(/[^A-Za-z0-9_-]/g, "-")}-${language}.pdf`;
}

/** Sampai jumlah ini semua produk ditulis; lebih dari itu dipotong, karena "A, B +1" tidak menghemat apa pun. */
const PRODUCTS_IN_FULL = 3;
const PRODUCTS_WHEN_CUT = 2;

export type ProductColumn = { shown: string; hiddenCount: number; full: string };

/**
 * Kolom Produk di daftar laporan (SCRUM-364, PBI-15 AC9): daftar panjang dipotong jadi "A, B" plus jumlah sisanya,
 * dan daftar lengkapnya untuk tooltip. Label sudah dibekukan server (nama asli atau kode), jadi urutan dan
 * namanya tidak diubah di layar.
 */
export function productColumn(labels: readonly string[], locale: Locale = getLanguage()): ProductColumn {
  const full = productLabelsText(labels, locale);
  if (labels.length <= PRODUCTS_IN_FULL) return { shown: full, hiddenCount: 0, full };
  return {
    shown: labels.slice(0, PRODUCTS_WHEN_CUT).join(", "),
    hiddenCount: labels.length - PRODUCTS_WHEN_CUT,
    full,
  };
}
