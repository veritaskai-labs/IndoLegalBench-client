import { getLanguage } from "@/i18n/languageStore";
import { formatScore } from "@/lib/grading/scoreFormat";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";

import { toNumber } from "./reportChart";
import { REPORT_LABELS } from "./reportLabels";
import type { ReportRow } from "./reportSections";

export type HighlightMetric = "deterministic" | "llm" | "failureRate";

export type ReportHighlight = {
  metric: HighlightMetric;
  title: string;
  /** Produk dengan nilai terbaik; lebih dari satu bila seri. */
  leaders: string[];
  sentence: string;
};

type Entry = { product: string; value: number; text: string };

const COPY = messages(
  both({
    and: [" dan ", " and "],
    lastAnd: [", dan ", ", and "],
    tied: ["{names} seri di {value}.", "{names} tied at {value}."],
    leads: ["{name} {best} dengan {value}.", "{name} is {best} at {value}."],
    next: ["Berikutnya {names} {value}.", "Next {names} {value}."],
    highest: ["tertinggi", "highest"],
    lowest: ["paling rendah", "lowest"],
    noFailures: [
      "Tidak ada kegagalan teknis pada {n} produk otomatis ({value}%).",
      "No technical failures across {n} automatic products ({value}%).",
    ],
  }),
);

/** "A", "A dan B", "A, B, dan C" in Indonesian; "A", "A and B", "A, B, and C" in English. */
function joinNames(names: readonly string[], locale: Locale): string {
  const words = text(COPY, locale);
  if (names.length <= 2) return names.join(words.and);
  return `${names.slice(0, -1).join(", ")}${words.lastAnd}${names.at(-1)}`;
}

/**
 * Kelompok nilai dari yang terbaik: kelompok pertama juara (bisa seri), kelompok kedua runner-up. Nilai yang sama
 * dibandingkan sebagai angka, jadi "1.0" dan "1.00" seri. Urutan dalam kelompok mengikuti urutan peringkat server.
 */
function groupsByBest(entries: readonly Entry[], lowerIsBetter: boolean): Entry[][] {
  const values = [...new Set(entries.map((entry) => entry.value))].sort((a, b) => (lowerIsBetter ? a - b : b - a));
  return values.map((value) => entries.filter((entry) => entry.value === value));
}

function scoreEntries(rows: readonly ReportRow[], pick: (row: ReportRow) => string | null, locale: Locale): Entry[] {
  return rows.flatMap((row) => {
    const raw = pick(row);
    const value = toNumber(raw);
    return value === null ? [] : [{ product: row.session.product_label, value, text: formatScore(raw, locale) }];
  });
}

/** Kalimat juara, seri, dan runner-up, misalnya "A tertinggi dengan 0,91. Berikutnya B 0,87." */
function rankSentence(groups: readonly Entry[][], best: string, locale: Locale, unit = ""): string {
  const words = text(COPY, locale);
  const [first, second] = groups;
  const names = first.map((entry) => entry.product);
  const value = `${first[0].text}${unit}`;
  if (names.length > 1) return fill(words.tied, { names: joinNames(names, locale), value });
  const lead = fill(words.leads, { name: names[0], best, value });
  if (!second) return lead;
  const next = fill(words.next, {
    names: joinNames(second.map((entry) => entry.product), locale),
    value: `${second[0].text}${unit}`,
  });
  return `${lead} ${next}`;
}

function scoreHighlight(
  rows: readonly ReportRow[],
  metric: "deterministic" | "llm",
  pick: (row: ReportRow) => string | null,
  locale: Locale,
): ReportHighlight[] {
  const groups = groupsByBest(scoreEntries(rows, pick, locale), false);
  if (groups.length === 0) return [];
  return [
    {
      metric,
      title: metric === "deterministic" ? REPORT_LABELS[locale].deterministic : REPORT_LABELS[locale].llm,
      leaders: groups[0].map((entry) => entry.product),
      sentence: rankSentence(groups, text(COPY, locale).highest, locale),
    },
  ];
}

/**
 * Tingkat kegagalan teknis (AC2): makin rendah makin baik, dan tidak berlaku untuk produk manual, jadi produk
 * manual tidak ikut dibandingkan. Bila semua produk otomatis 0, kalimatnya menyebut itu, bukan juara seri.
 */
function failureHighlight(rows: readonly ReportRow[], locale: Locale): ReportHighlight[] {
  const words = text(COPY, locale);
  const automatic = rows.filter((row) => row.session.measurement_kind !== "manual");
  const entries = scoreEntries(automatic, (row) => row.result.failure_rate, locale);
  const groups = groupsByBest(entries, true);
  if (groups.length === 0) return [];
  const leaders = groups[0].map((entry) => entry.product);
  const sentence =
    groups.length === 1 && groups[0][0].value === 0
      ? fill(words.noFailures, { n: entries.length, value: groups[0][0].text })
      : rankSentence(groups, words.lowest, locale, "%");
  return [{ metric: "failureRate", title: REPORT_LABELS[locale].columns[7], leaders, sentence }];
}

/**
 * Kartu sorotan di atas tabel peringkat (SCRUM-346 A6, disetujui PO 25 Nov): satu kartu per angka yang dipisah PRD
 * (PBI-15 AC6), dihitung dari baris laporan yang sudah ada, tanpa data baru. Tidak ada skor target (AC7). Kartu
 * untuk angka yang tidak dimiliki produk mana pun tidak dibuat. Teks berbahasa Indonesia dengan koma desimal.
 */
export function reportHighlights(rows: readonly ReportRow[], locale: Locale = getLanguage()): ReportHighlight[] {
  return [
    ...scoreHighlight(rows, "deterministic", (row) => row.result.det_score, locale),
    ...scoreHighlight(rows, "llm", (row) => row.result.llm_score, locale),
    ...failureHighlight(rows, locale),
  ];
}
