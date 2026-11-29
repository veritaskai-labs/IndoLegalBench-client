import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

/**
 * Penjelasan istilah laporan untuk pembaca non-teknis (SCRUM-346 temuan N5, A5 dan ikon info di header tabel,
 * disetujui PO 25 Nov). Satu sumber untuk tooltip kolom dan panel "Cara membaca laporan ini", supaya keduanya
 * tidak berbeda. Isinya dari aturan PRD Sprint 4 PBI-15 dan PBI-16. Istilah hukum seperti "Pasal" tetap Indonesia
 * di teks Inggris (PBI-26 AC4).
 */
export type GuideKey = "rank" | "deterministic" | "llm" | "graded" | "failureRate" | "markers";

export type GuideEntry = { term: string; text: string };

const GUIDE = messages(
  both({
    rankTerm: ["Peringkat", "Rank"],
    rankText: [
      "Produk diurutkan menurut skor. Tidak ada target skor atau nilai acuan.",
      "Products are ordered by score. There is no target score or reference value.",
    ],
    deterministicTerm: ["Skor deterministik", "Deterministic score"],
    deterministicText: [
      "Skor jalur rujukan peraturan dan pasal, angka desimal dua digit. Ditampilkan terpisah dari skor penilai LLM dan tidak digabung.",
      "Score of the regulation and Pasal reference path, a decimal number with two digits. Shown apart from the LLM judge score and never combined with it.",
    ],
    llmTerm: ["Skor penilai LLM", "LLM judge score"],
    llmText: [
      "Skor dari model penilai memakai rubrik yang versinya tertulis di bawah judul laporan.",
      "Score from the judge model using the rubric whose version is written under the report title.",
    ],
    gradedTerm: ["Kasus dinilai", "Cases graded"],
    gradedText: [
      "Perbandingan hanya dihitung pada kasus yang dijawab semua produk yang dibandingkan. Jumlah dasarnya tertulis di bawah judul.",
      "The comparison counts only the cases that every compared product answered. The base number is written under the title.",
    ],
    failureTerm: ["Tingkat kegagalan", "Failure rate"],
    failureText: [
      "Tingkat kegagalan teknis pemanggilan, dihitung dari semua upaya termasuk percobaan ulang. Bukan jawaban salah, dan tidak berlaku untuk produk manual.",
      "Rate of technical call failures, counted over all tries including retries. It is not a wrong answer, and it does not apply to manual products.",
    ],
    markersTerm: ["Penanda", "Markers"],
    markersText: [
      "Uji coba: sesi uji coba. Versi model berbeda: versi model produk berbeda antarsesi. Jumlah percobaan berbeda: sesi manual dengan jumlah percobaan tidak sama.",
      "Trial: a trial session. Different model version: the product model version differs between sessions. Different number of attempts: manual sessions with an unequal number of attempts.",
    ],
    scoresTerm: ["Skor dev dan test", "Dev and test scores"],
    scoresText: [
      "Skor resmi hanya dari kasus test. Laporan dengan skor dev hanya untuk internal dan tidak bisa diterbitkan.",
      "Official scores come from test cases only. A report with dev scores is for internal use and cannot be published.",
    ],
  }),
);

/** Penjelasan satu kolom dalam bahasa akun. */
export function columnGuide(key: GuideKey, locale: Locale = getLanguage()): GuideEntry {
  const words = text(GUIDE, locale);
  const entries: Record<GuideKey, GuideEntry> = {
    rank: { term: words.rankTerm, text: words.rankText },
    deterministic: { term: words.deterministicTerm, text: words.deterministicText },
    llm: { term: words.llmTerm, text: words.llmText },
    graded: { term: words.gradedTerm, text: words.gradedText },
    failureRate: { term: words.failureTerm, text: words.failureText },
    markers: { term: words.markersTerm, text: words.markersText },
  };
  return entries[key];
}

const COLUMN_ORDER: readonly GuideKey[] = ["rank", "deterministic", "llm", "graded", "failureRate", "markers"];

/** Urutan panel: kolom tabel dari kiri ke kanan, lalu aturan yang tidak punya kolom sendiri. */
export function reportGuideEntries(locale: Locale = getLanguage()): GuideEntry[] {
  const words = text(GUIDE, locale);
  return [...COLUMN_ORDER.map((key) => columnGuide(key, locale)), { term: words.scoresTerm, text: words.scoresText }];
}

/** Indonesian tables for callers that have not moved to the functions above yet. */
export const COLUMN_GUIDE: Readonly<Record<GuideKey, GuideEntry>> = Object.fromEntries(
  COLUMN_ORDER.map((key) => [key, columnGuide(key, "id")]),
) as Record<GuideKey, GuideEntry>;
export const REPORT_GUIDE: readonly GuideEntry[] = reportGuideEntries("id");
