import { ApiError } from "@/lib/apiClient";
import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

import { noFileMessage, notCsvMessage } from "./importRules";

const COPY = messages(
  both({
    tooLarge: ["Berkas terlalu besar. Pecah menjadi beberapa berkas.", "The file is too large. Split it into several files."],
    IMPORT_FILE_NOT_UTF8: [
      "Berkas harus berpengkodean UTF-8. Ekspor ulang dari Google Sheets.",
      "The file must be UTF-8 encoded. Export it again from Google Sheets.",
    ],
    IMPORT_FILE_UNREADABLE: [
      "Berkas CSV rusak dan tidak bisa dibaca. Ekspor ulang dari Google Sheets.",
      "The CSV file is damaged and cannot be read. Export it again from Google Sheets.",
    ],
    IMPORT_HEADER_MISMATCH: [
      "Header tidak sama dengan template. Pakai template dari sistem tanpa mengubah nama atau urutan kolom.",
      "The header does not match the template. Use the template from the system without changing the column names or their order.",
    ],
    IMPORT_FILE_EMPTY: ["Berkas tidak berisi baris kasus.", "The file has no case rows."],
    IMPORT_TOO_MANY_ROWS: [
      "Berkas berisi lebih dari 500 baris kasus. Pecah menjadi beberapa berkas.",
      "The file has more than 500 case rows. Split it into several files.",
    ],
    IMPORT_BATCH_NOT_FOUND: ["Ringkasan impor tidak ditemukan.", "The import summary was not found."],
    forbidden: [
      "Hanya Kontributor dan Admin yang boleh mengimpor kasus.",
      "Only Contributors and Admins may import cases.",
    ],
    serverError: ["Impor gagal karena kesalahan server. Coba lagi.", "The import failed because of a server error. Try again."],
    network: [
      "Tidak bisa terhubung ke server. Periksa koneksi. Bila berkas sudah sempat dikirim, mengunggah ulang aman: baris yang sudah masuk dilewati.",
      "Cannot reach the server. Check the connection. If the file may already have been sent, uploading it again is safe: rows that are already in are skipped.",
    ],
    generic: ["Terjadi kesalahan. Coba lagi.", "Something went wrong. Try again."],
  }),
);

/** Kode penolakan seluruh berkas (422) yang punya kalimat cadangan. */
const WHOLE_FILE_CODES: ReadonlySet<string> = new Set([
  "IMPORT_FILE_REQUIRED",
  "IMPORT_FILE_NOT_CSV",
  "IMPORT_FILE_NOT_UTF8",
  "IMPORT_FILE_TOO_LARGE",
  "IMPORT_FILE_UNREADABLE",
  "IMPORT_HEADER_MISMATCH",
  "IMPORT_FILE_EMPTY",
  "IMPORT_TOO_MANY_ROWS",
]);

/** Kalimat cadangan per kode, dipakai bila server tidak mengirim kalimatnya sendiri. */
function fallbackFor(code: string, locale: Locale): string | undefined {
  const words: Readonly<Record<string, string>> = text(COPY, locale);
  if (code === "IMPORT_FILE_REQUIRED") return noFileMessage(locale);
  if (code === "IMPORT_FILE_NOT_CSV") return notCsvMessage(locale);
  if (code === "IMPORT_FILE_TOO_LARGE") return words.tooLarge;
  return WHOLE_FILE_CODES.has(code) || code === "IMPORT_BATCH_NOT_FOUND" ? words[code] : undefined;
}

function apiMessage(error: ApiError, locale: Locale): string {
  const words = text(COPY, locale);
  if (error.status === 403) return words.forbidden;
  const fallback = fallbackFor(error.code, locale);
  if (fallback !== undefined) {
    const fromServer = error.serverMessage?.trim() ?? "";
    return fromServer === "" ? fallback : fromServer;
  }
  if (error.status === 413) return words.tooLarge;
  return words.serverError;
}

export function importErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  if (error instanceof ApiError) return apiMessage(error, locale);
  if (error instanceof TypeError) return words.network;
  return words.generic;
}

export function isFileRejected(error: unknown): boolean {
  return error instanceof ApiError && error.status === 422 && WHOLE_FILE_CODES.has(error.code);
}
