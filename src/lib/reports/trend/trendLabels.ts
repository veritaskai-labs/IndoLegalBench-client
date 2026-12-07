import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { ScoreScope, TrendMetric, TrendRange } from "@/types/reports";

const COPY = messages(
  both({
    total: ["Skor total", "Total score"],
    deterministic: ["Deterministik", "Deterministic"],
    llm: ["Penilai LLM", "LLM judge"],
    range3m: ["3 bulan", "3 months"],
    range6m: ["6 bulan", "6 months"],
    range12m: ["12 bulan", "12 months"],
    rangeAll: ["Semua", "All"],
    scopeTest: ["Test only", "Test only"],
    scopeDev: ["Dev only", "Dev only"],
    scopeAll: ["All", "All"],
    RUBRIC_VERSION: ["Versi rubrik penilaian berbeda", "Different grading rubric version"],
    JUDGE_MODEL: ["Model penilai berbeda", "Different judge model"],
    SUITE_VERSION: ["Versi suite atau kasus berbeda", "Different suite or case version"],
    MODEL_VERSION_DIFFERS: ["Versi model produk berbeda", "Different product model version"],
    breakOther: ["Data pembanding berbeda", "Different comparison data"],
    REPETITIONS_DIFFER: ["Jumlah percobaan berbeda", "Different number of attempts"],
    TRIAL_SESSION: ["Sesi percobaan", "Trial session"],
    MANUAL_ANSWER_RANGE_OVER_LIMIT: ["Rentang jawaban manual melewati batas", "Manual answer range is over the limit"],
    markerOther: ["Penanda tambahan", "Extra marker"],
    NO_SHARED_CASES: [
      "Tidak ada kasus yang sama antar sesi, jadi garis tren tidak digambar.",
      "The sessions share no cases, so no trend line is drawn.",
    ],
    RUBRIC_VERSION_BREAK: [
      "Versi rubrik penilaian berbeda, jadi garis ke bulan yang berubah tidak digambar.",
      "Different grading rubric version, so no line is drawn to the changed month.",
    ],
    JUDGE_MODEL_BREAK: [
      "Model penilai berbeda, jadi garis ke bulan yang berubah tidak digambar.",
      "Different judge model, so no line is drawn to the changed month.",
    ],
    SUITE_VERSION_BREAK: [
      "Versi suite atau kasus berbeda, jadi garis ke bulan yang berubah tidak digambar.",
      "Different suite or case version, so no line is drawn to the changed month.",
    ],
    warningOther: ["Ada peringatan pada data tren ini.", "There is a warning on this trend data."],
  }),
);

/** Urutan pilihan di filter: skor total lebih dulu (AC3). */
export const TREND_METRICS: readonly TrendMetric[] = ["total", "deterministic", "llm"];
export const TREND_RANGES: readonly TrendRange[] = ["3m", "6m", "12m", "all"];

export function trendMetricLabel(metric: TrendMetric, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[metric];
}

export function trendRangeLabel(range: TrendRange, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return { "3m": words.range3m, "6m": words.range6m, "12m": words.range12m, all: words.rangeAll }[range];
}

/** Jenis kasus: All, Test only, Dev only (AC12). Istilah ini sama di kedua bahasa. */
export function trendScopeLabel(scope: ScoreScope, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return { test: words.scopeTest, dev: words.scopeDev, dev_test: words.scopeAll }[scope];
}

function known(code: string, locale: Locale, fallback: "breakOther" | "markerOther" | "warningOther"): string {
  const words: Readonly<Record<string, string>> = text(COPY, locale);
  return Object.hasOwn(words, code) ? words[code] : words[fallback];
}

export function breakLabel(code: string, locale: Locale = getLanguage()): string {
  return known(code, locale, "breakOther");
}

export function markerLabel(code: string, locale: Locale = getLanguage()): string {
  return known(code, locale, "markerOther");
}

export function warningLabel(code: string, locale: Locale = getLanguage()): string {
  return known(code, locale, "warningOther");
}
