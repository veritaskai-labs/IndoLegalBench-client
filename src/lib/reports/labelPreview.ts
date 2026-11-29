import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { ProductLabelMode } from "@/types/reports";

/**
 * Nama dan penjelasan tiap pilihan label produk (SCRUM-367, PBI-15 AC9). Satu tabel dipakai oleh pilihan di form
 * dan keterangannya, supaya nama opsi dan penjelasannya tidak berbeda.
 */
const MODES = messages(
  both({
    realName: ["Nama asli", "Real name"],
    realNameHelp: [
      "Laporan menulis nama produk sesuai penulisan aslinya, mis. AiYU. Cocok untuk laporan internal.",
      "The report writes the product name as it was originally written, e.g. AiYU. Suited for internal reports.",
    ],
    code: ["Kode (anonim)", "Code (anonymous)"],
    codeHelp: [
      "Laporan menyamarkan produk sebagai Product A, Product B, dan seterusnya. Nama aslinya hanya Admin yang bisa melihat, di panel pemetaan pada detail laporan.",
      "The report hides products as Product A, Product B, and so on. Only an Admin can see the real names, in the mapping panel on the report detail.",
    ],
  }),
);

export function labelModeText(mode: ProductLabelMode, locale: Locale = getLanguage()): { label: string; help: string } {
  const words = text(MODES, locale);
  return mode === "code"
    ? { label: words.code, help: words.codeHelp }
    : { label: words.realName, help: words.realNameHelp };
}

/** Indonesian table for the report builder form until it reads labelModeText (next commit). */
export const LABEL_MODE_TEXT: Readonly<Record<ProductLabelMode, { label: string; help: string }>> = {
  real_name: labelModeText("real_name", "id"),
  code: labelModeText("code", "id"),
};

export interface LabelPreviewRow {
  productName: string;
  label: string;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Kode menurut urutan produk: 0 jadi Product A, 25 jadi Product Z, 26 jadi Product AA (sama dengan server). */
export function codeLabel(index: number): string {
  if (index < 0) throw new RangeError(`urutan produk tidak boleh negatif: ${index}`);
  let letters = "";
  let number = index + 1;
  while (number > 0) {
    letters = LETTERS[(number - 1) % LETTERS.length] + letters;
    number = Math.floor((number - 1) / LETTERS.length);
  }
  return `Product ${letters}`;
}

/**
 * Pratinjau nama produk di laporan sebelum laporan dibuat. Server memberi kode menurut urutan sesi yang dikirim,
 * jadi pratinjau memakai urutan pilihan yang sama. Hanya untuk tampilan; yang tersimpan tetap hasil server.
 */
export function previewLabels(mode: ProductLabelMode, productNames: readonly string[]): LabelPreviewRow[] {
  return productNames.map((productName, index) => ({
    productName,
    label: mode === "code" ? codeLabel(index) : productName,
  }));
}
