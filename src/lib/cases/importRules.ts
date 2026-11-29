/**
 * Aturan tampilan halaman impor CSV (PBI-4 SCRUM-340). Pemeriksaan di sini hanya bantuan sebelum
 * mengunggah; validasi berkas yang sebenarnya (UTF-8, header, maksimal 500 baris, ukuran) ada di server.
 */

import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

const COPY = messages(
  both({
    noFile: ["Pilih berkas CSV untuk diimpor.", "Choose a CSV file to import."],
    notCsv: [
      "Berkas harus berupa .csv. Dari Google Sheets: File > Download > Comma Separated Values (.csv).",
      "The file must be a .csv. From Google Sheets: File > Download > Comma Separated Values (.csv).",
    ],
    empty: ["Berkas kosong. Ekspor ulang dari Google Sheets.", "The file is empty. Export it again from Google Sheets."],
  }),
);

export function noFileMessage(locale: Locale = getLanguage()): string {
  return text(COPY, locale).noFile;
}

export function notCsvMessage(locale: Locale = getLanguage()): string {
  return text(COPY, locale).notCsv;
}

/** Pemeriksaan di browser sebelum berkas dikirim (AC4). Server tetap memeriksa lagi. */
export function precheckFile(file: File | null, locale: Locale = getLanguage()): string | null {
  if (file === null) return noFileMessage(locale);
  if (!file.name.toLowerCase().endsWith(".csv")) return notCsvMessage(locale);
  if (file.size === 0) return text(COPY, locale).empty;
  return null;
}
