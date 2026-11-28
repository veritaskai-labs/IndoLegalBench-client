import type { components } from "@/lib/generated/api";

/** Bahasa antarmuka. Hanya Inggris dan Indonesia (PBI-26 AC1); daftarnya datang dari kontrak server. */
export type Language = components["schemas"]["Language"];

/** Record, bukan array biasa: bila kontrak menambah bahasa, TypeScript meminta entrinya di sini. */
const LANGUAGE_SET: Readonly<Record<Language, true>> = { en: true, id: true };

export const LANGUAGES = Object.keys(LANGUAGE_SET) as readonly Language[];

/** Bawaan Inggris, sama dengan server (PBI-26 AC1). */
export const DEFAULT_LANGUAGE: Language = "en";

/** Nilai dari luar (localStorage, URL) bisa apa saja; hanya kode persis "en" atau "id" yang lolos. */
export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && Object.hasOwn(LANGUAGE_SET, value);
}
