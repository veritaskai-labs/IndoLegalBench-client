import type { Language } from "@/i18n/language";
import { getLanguage } from "@/i18n/languageStore";
import { both, DEFAULT_LOCALE, messages, text, type Locale } from "@/lib/i18n/locale";
import type { MeasurementType, ProviderType } from "@/types/provider";

export const PROVIDER_TYPE_LABEL: Record<ProviderType, string> = {
  openai_compatible: "OpenAI-compatible",
  gemini_interactions: "Gemini Interactions",
  anthropic_messages: "Anthropic Messages",
};

const MEASUREMENT_TYPE_COPY = messages(both({
  automatic: ["Otomatis", "Automatic"],
  manual: ["Manual", "Manual"],
}));

/** Label Indonesia. Pencarian dan uji kontrak membaca rekaman ini. */
export const MEASUREMENT_TYPE_LABEL: Record<MeasurementType, string> = {
  automatic: MEASUREMENT_TYPE_COPY.id.automatic,
  manual: MEASUREMENT_TYPE_COPY.id.manual,
};

export function measurementTypeLabel(type: MeasurementType, locale: Locale = DEFAULT_LOCALE): string {
  return text(MEASUREMENT_TYPE_COPY, locale)[type];
}

/** Kode lokal Intl per bahasa. Rupiah tetap IDR; hanya cara menulisnya yang ikut bahasa (PBI-26 AC5). */
const INTL_LOCALE: Readonly<Record<Language, string>> = { id: "id-ID", en: "en-US" };

const RUPIAH_OPTIONS = { style: "currency", currency: "IDR", maximumFractionDigits: 0 } as const;

/** Dibuat sekali per bahasa karena pembuatan Intl.NumberFormat mahal. */
const RUPIAH: Readonly<Record<Language, Intl.NumberFormat>> = {
  id: new Intl.NumberFormat(INTL_LOCALE.id, RUPIAH_OPTIONS),
  en: new Intl.NumberFormat(INTL_LOCALE.en, RUPIAH_OPTIONS),
};

const rupiah = () => RUPIAH[getLanguage()];

/** Server mengirim Decimal sebagai string ("1500000.00"). */
export function formatRupiah(value: string | number): string {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? rupiah().format(amount) : String(value);
}

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/;

/**
 * Sisa anggaran, dibulatkan ke bawah ke rupiah (keputusan PO, 3 Nov): angka yang tampil
 * tidak pernah lebih besar dari sisa sebenarnya. Dihitung dari teks dengan BigInt, bukan
 * Number, supaya nilai Numeric(18,2) di atas 2^53 tidak meleset. Server tetap menyimpan sen.
 */
export function formatRupiahDown(value: string): string {
  const match = DECIMAL.exec(value);
  if (!match) return value;
  const [, sign, whole, fraction = ""] = match;
  const amount = BigInt(whole);
  if (sign !== "-") return rupiah().format(amount);
  // Negatif: ke bawah berarti menjauh dari nol bila ada sen (-0,50 menjadi -1).
  const hasCents = /[1-9]/.test(fraction);
  return rupiah().format(-amount - BigInt(hasCents ? 1 : 0));
}

/** Ambil angka dari isian "1.500.000" atau "Rp 1.500.000". Kosong berarti null. */
export function parseRupiahInput(text: string): number | null {
  const digits = text.replace(/\D/g, "");
  return digits === "" ? null : Number(digits);
}

/**
 * Tampilkan isian budget dengan titik ribuan saat diketik. Sengaja tidak ikut bahasa: ini masker isian, bukan
 * tampilan, jadi ketikan yang sama harus berarti angka yang sama di kedua bahasa.
 */
export function formatRupiahInput(text: string): string {
  const amount = parseRupiahInput(text);
  return amount === null ? "" : new Intl.NumberFormat("id-ID").format(amount);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : new Intl.DateTimeFormat(INTL_LOCALE[getLanguage()], { dateStyle: "medium" }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : new Intl.DateTimeFormat(INTL_LOCALE[getLanguage()], { dateStyle: "medium", timeStyle: "short" }).format(date);
}
