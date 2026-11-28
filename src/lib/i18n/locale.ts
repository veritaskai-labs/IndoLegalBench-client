import type { Language as Locale } from "@/i18n/language";
import { getLanguage } from "@/i18n/languageStore";

export type { Language as Locale } from "@/i18n/language";
export { DEFAULT_LANGUAGE as DEFAULT_LOCALE, LANGUAGES as LOCALES, isLanguage as isLocale } from "@/i18n/language";

/** The copy for `locale`. An author's sentence is never a key, so it cannot be rewritten here. */
export function text<T>(copy: Record<Locale, T>, locale: Locale = getLanguage()): T {
  return copy[locale];
}

type MessageTree = string | readonly MessageTree[] | { readonly [key: string]: MessageTree };

/**
 * Both languages, checked against one shape. A missing or extra English key
 * fails `tsc` instead of shipping a blank label.
 */
export function messages<T extends MessageTree>(copy: Record<Locale, T>): Record<Locale, T> {
  return copy;
}

/**
 * One key, two sentences. The source lists each label once, so the two languages
 * are not a copied block. `messages` still receives `{ id, en }` with one shape.
 */
export function both<const K extends string>(
  fields: Record<K, readonly [string, string]>,
): Record<Locale, Record<K, string>> {
  const id = {} as Record<K, string>;
  const en = {} as Record<K, string>;
  for (const key of Object.keys(fields) as K[]) {
    const [indonesian, english] = fields[key];
    id[key] = indonesian;
    en[key] = english;
  }
  return { id, en };
}

/** Replace `{name}` placeholders. Values are data, not translated again. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

const COUNT = {
  id: new Intl.NumberFormat("id-ID"),
  en: new Intl.NumberFormat("en-US"),
} as const;

const ONE_DECIMAL_OPTIONS = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
const ONE_DECIMAL: Record<Locale, Intl.NumberFormat> = {
  id: new Intl.NumberFormat("id-ID", ONE_DECIMAL_OPTIONS),
  en: new Intl.NumberFormat("en-US", ONE_DECIMAL_OPTIONS),
};

export function formatOneDecimal(value: number, locale: Locale = getLanguage()): string {
  return ONE_DECIMAL[locale].format(value);
}

/**
 * A whole number in the active language: 1000 is "1.000" in Indonesian and "1,000" in English.
 */
export function formatCount(value: number, locale: Locale = getLanguage()): string {
  return COUNT[locale].format(value);
}
