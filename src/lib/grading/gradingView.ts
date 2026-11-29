import { getLanguage } from "@/i18n/languageStore";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import { attemptStatusLabel } from "@/lib/runs/sessionDetail";
import { nonBlankText } from "@/lib/text";
import type { SplitTag } from "@/types/case";
import type { AttemptGradeResult, AttemptSource, CaseGradeResult, ScorePair, ThreeScores } from "@/types/grading";
import { formatScore } from "./scoreFormat";

const COPY = messages(
  both({
    dev: ["Dev", "Dev"],
    test: ["Test", "Test"],
    combined: ["Gabungan", "Combined"],
    deterministic: ["Deterministik", "Deterministic"],
    quality: ["Kualitas LLM", "LLM quality"],
    format: ["Format LLM", "LLM format"],
    llmRange: [
      "Nilainya 0,00 sampai 1,00: bagian kriteria kasus yang terpenuhi.",
      "The value is 0.00 to 1.00: the share of case criteria that are met.",
    ],
    deterministicHelp: [
      "Skor aturan tetap tanpa model: bagian rujukan peraturan dan pasal di kasus yang disebut dengan benar oleh jawaban. Nilainya 0,00 sampai 1,00.",
      "Fixed-rule score without a model: the share of regulation and Pasal references in the case that the answer names correctly. The value is 0.00 to 1.00.",
    ],
    qualityHelp: [
      "Skor penilai LLM untuk kualitas jawaban, dari prompt penilai kualitas di rubrik {version}.",
      "LLM judge score for answer quality, from the quality judge prompt in rubric {version}.",
    ],
    formatHelp: [
      "Skor penilai LLM untuk format jawaban, dari prompt penilai format di rubrik {version}.",
      "LLM judge score for answer format, from the format judge prompt in rubric {version}.",
    ],
    automatic: ["Otomatis", "Automatic"],
    manual: ["Manual", "Manual"],
    regulation_not_cited: ["Peraturan tidak disebut", "Regulation not cited"],
    article_not_cited: ["Pasal tidak disebut", "Pasal not cited"],
    chained_refs_incomplete: ["Rujukan berangkai kurang", "Chained references incomplete"],
    criterion_unmet: ["Kriteria tidak terpenuhi", "Criterion not met"],
    masked: ["Kasus test disamarkan", "Test case hidden"],
    notGraded: ["Tidak dinilai: gangguan teknis", "Not graded: technical disruption"],
    attempt: ["Percobaan {n}", "Attempt {n}"],
  }),
);

/** Urutan kelompok skor di tabel Rata-rata skor. Record atas kunci kontrak: kelompok baru membuat tsc gagal. */
export const SCORE_GROUPS: readonly (keyof ThreeScores)[] = ["dev", "test", "combined"];

export function scoreGroupLabel(group: keyof ThreeScores, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[group];
}

export type ScorePath = keyof ScorePair;

/**
 * Jalur deterministik, lalu dua aspek penilai LLM yang dilaporkan terpisah (server#114 bff8755,
 * SCRUM-225). Urutan di sini adalah urutan kolom di setiap tabel skor.
 */
export const SCORE_PATHS: readonly ScorePath[] = ["deterministic", "quality", "format"];

export function scorePathLabel(path: ScorePath, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[path];
}

/**
 * Penjelasan satu kolom skor untuk ikon info di tabel Rata-rata skor (SCRUM-375 C4). Jalur LLM menyebut
 * prompt di rubrik versi hasil itu, jalur deterministik menyebut aturannya (citation_score.py). Istilah hukum
 * "Pasal" tetap Indonesia di teks Inggris (PBI-26 AC4).
 */
export function scoreHelp(path: ScorePath, versionLabel: string, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  if (path === "deterministic") return words.deterministicHelp;
  const sentence = path === "quality" ? words.qualityHelp : words.formatHelp;
  return `${fill(sentence, { version: versionLabel })} ${words.llmRange}`;
}

/** Asal percobaan (AC9): dari pengukuran otomatis atau diisi tangan di sesi manual. */
export function attemptSourceLabel(source: AttemptSource, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[source];
}

/**
 * Kode alasan standar (AC5). Server mengirim kode yang stabil dan client yang memberi teks; empat
 * kode ini yang di-seed migrasi server 8ead8669ff79. Bukan Record atas enum karena kontrak
 * mengirimnya sebagai string bebas. Kode yang tidak dikenal tampil apa adanya.
 */
const REASON_CODES: ReadonlySet<string> = new Set([
  "regulation_not_cited",
  "article_not_cited",
  "chained_refs_incomplete",
  "criterion_unmet",
]);

export function reasonLabel(code: string, locale: Locale = getLanguage()): string {
  const words: Readonly<Record<string, string>> = text(COPY, locale);
  return REASON_CODES.has(code) ? words[code] : code;
}

export function maskedCaseLabel(locale: Locale = getLanguage()): string {
  return text(COPY, locale).masked;
}

/** Setiap skor sudah berupa teks, satu per jalur. Tidak ada nilai gabungan (AC1). */
export type ScoreCells = Record<ScorePath, string>;

export interface AttemptRow {
  id: string;
  label: string;
  statusLabel: string;
  scored: boolean;
  scores: ScoreCells;
  note: string | null;
  sourceLabel: string;
  /** Penjelasan penilai LLM (AC5); null bila tidak ada atau percobaan tidak dinilai. */
  explanation: string | null;
  /** Alasan standar yang sudah berupa teks (AC5). */
  reasons: string[];
}

/** Satu baris tabel hasil, siap tampil tanpa logika di komponen. */
export interface CaseRow {
  id: string;
  code: string | null;
  title: string;
  splitTag: SplitTag | null;
  masked: boolean;
  scores: ScoreCells;
  attempts: AttemptRow[];
}

const NO_SCORE: ScoreCells = scoreCells(null);

/** Skor yang null atau tidak dikirim (semua field ScorePair opsional) tampil sebagai tanda pisah. */
export function scoreCells(pair: ScorePair | null | undefined): ScoreCells {
  return Object.fromEntries(SCORE_PATHS.map((path) => [path, formatScore(pair?.[path])])) as ScoreCells;
}

/**
 * Gangguan teknis (jawaban kosong, AI menolak, penilai gagal) tidak dinilai dan tidak menurunkan
 * skor (AC4). Skor, penjelasan dan alasan yang tetap terbawa pada percobaan seperti itu tidak
 * ditampilkan, supaya tidak terlihat seolah dinilai.
 */
export function toAttemptRow(attempt: AttemptGradeResult, locale: Locale = getLanguage()): AttemptRow {
  const words = text(COPY, locale);
  const disrupted = attempt.is_technical_disruption;
  return {
    id: attempt.attempt_id,
    label: fill(words.attempt, { n: attempt.repetition_no }),
    statusLabel: attemptStatusLabel(attempt.status, locale),
    scored: !disrupted,
    scores: disrupted ? { ...NO_SCORE } : scoreCells(attempt.score),
    note: disrupted ? words.notGraded : null,
    sourceLabel: attemptSourceLabel(attempt.source, locale),
    explanation: disrupted ? null : nonBlankText(attempt.explanation),
    reasons: disrupted ? [] : (attempt.reasons ?? []).map((code) => reasonLabel(code, locale)),
  };
}

/**
 * Kasus test yang dilihat Developer AI hanya masuk ke skor agregat (AC8). Server sudah
 * menyamarkannya; di sini lapisan kedua: baris tersamar dibangun tanpa membaca isi kasus sama
 * sekali, jadi isi yang terbawa karena kesalahan server tetap tidak sampai ke tabel.
 */
export function toCaseRow(item: CaseGradeResult, locale: Locale = getLanguage()): CaseRow {
  const splitTag = item.split_tag ?? null;
  if (item.masked) {
    return {
      id: item.snapshot_item_id,
      code: null,
      title: maskedCaseLabel(locale),
      splitTag,
      masked: true,
      scores: { ...NO_SCORE },
      attempts: [],
    };
  }

  return {
    id: item.snapshot_item_id,
    code: item.case_code,
    title: item.title,
    splitTag,
    masked: false,
    scores: scoreCells(item.scores),
    attempts: [...(item.attempts ?? [])].sort((a, b) => a.repetition_no - b.repetition_no).map((attempt) => toAttemptRow(attempt, locale)),
  };
}
