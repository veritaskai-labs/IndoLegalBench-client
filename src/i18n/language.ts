import type { components } from "@/lib/generated/api";

/** Bahasa antarmuka. Hanya Inggris dan Indonesia (PBI-26 AC1); daftarnya datang dari kontrak server. */
export type Language = components["schemas"]["Language"];

export const LANGUAGES: readonly Language[] = [];

export const DEFAULT_LANGUAGE: Language = "id";

export function isLanguage(_value: unknown): _value is Language {
  return false;
}
