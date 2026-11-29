import { getLanguage } from "@/i18n/languageStore";
import { formatWibDate } from "@/lib/datetime/formatWib";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import type { GraderPath } from "@/types/rubric";
import { createEmptyDraft, type DraftAspect, type DraftLevel, type RubricDraft } from "./rubricDraft";

/**
 * Pemeriksaan form versi baru sebelum dikirim (SCRUM-375 B1, B5). Hanya aturan "isian wajib tidak
 * kosong" yang dicek di sini, sama dengan TeksWajib di server, supaya Admin tahu bagian mana yang
 * belum lengkap sebelum menekan Simpan. Aturan antar-isian (bobot 100, lulus di atas gagal, nama
 * ganda) tetap hanya di server dan pesannya tetap datang lewat 422.
 */

/** Label jalur penilaian di form dan ringkasan; jalur baru dari server hanya menambah satu baris. */
const COPY = messages(
  both({
    deterministic: ["Deterministik", "Deterministic"],
    llm: ["LLM judge", "LLM judge"],
    effectiveDate: ["Isi tanggal berlaku sejak.", "Fill in the effective date."],
    promptQuality: ["Isi prompt penilai kualitas.", "Fill in the quality judge prompt."],
    promptFormat: ["Isi prompt penilai format.", "Fill in the format judge prompt."],
    levelLabel: ["Isi label skor {score}.", "Fill in the label of score {score}."],
    aspectName: ["Isi nama aspek {n}.", "Fill in the name of aspect {n}."],
    aspectDefinition: ["Isi definisi aspek {n}.", "Fill in the definition of aspect {n}."],
    sectionInfo: ["Informasi versi", "Version information"],
    sectionPrompt: ["Prompt penilai", "Judge prompts"],
    sectionScale: ["Skala nilai", "Score scale"],
    sectionAspect: ["Aspek {n}", "Aspect {n}"],
    and: [" dan ", " and "],
    summary: [
      "{total} isian wajib belum diisi di {sections}. Versi belum disimpan.",
      "{total} required fields are empty in {sections}. The version has not been saved.",
    ],
    noScore: ["belum ada skor", "no score yet"],
    scores: ["skor {list}", "score {list}"],
    passLine: ["Lulus: {pass}. Tidak lulus: {fail}.", "Pass: {pass}. Fail: {fail}."],
    weight: ["bobot {value}", "weight {value}"],
    rowEffective: ["Berlaku sejak", "Effective from"],
    rowApprover: ["Penyetuju", "Approver"],
    rowPassing: ["Skor lulus", "Passing scores"],
    rowAspects: ["Aspek", "Aspects"],
  }),
);

export function graderPathLabel(path: GraderPath, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[path];
}

/** Indonesian table for callers that have not moved to graderPathLabel yet. */
export const GRADER_PATH_LABEL: Record<GraderPath, string> = {
  deterministic: graderPathLabel("deterministic", "id"),
  llm: graderPathLabel("llm", "id"),
};

export interface RequiredProblem {
  /** Path field seperti yang dipakai form untuk galat 422 (aspects[0].name). */
  path: string;
  sectionId: string;
  message: string;
}

export interface FormSection {
  id: string;
  title: string;
  /** Jumlah isian wajib yang masih kosong di bagian ini. */
  problems: number;
  complete: boolean;
}

export const SECTION_INFO = "informasi";
export const SECTION_PROMPT = "prompt";
export const SECTION_SCALE = "skala";

/** Id bagian satu aspek; nomornya ikut urutan, sama seperti label "Aspek 1". */
export function aspectSectionId(index: number): string {
  return `aspek-${index + 1}`;
}

function blank(text: string): boolean {
  return text.trim() === "";
}

/** Isian wajib yang kosong, urut dari atas form, supaya fokus bisa pindah ke yang pertama. */
export function requiredProblems(draft: RubricDraft, locale: Locale = getLanguage()): RequiredProblem[] {
  const words = text(COPY, locale);
  const problems: RequiredProblem[] = [];
  const need = (missing: boolean, path: string, sectionId: string, message: string) => {
    if (missing) problems.push({ path, sectionId, message });
  };

  need(blank(draft.effectiveDate), "effective_date", SECTION_INFO, words.effectiveDate);
  need(blank(draft.judgePromptQuality), "judge_prompt_quality", SECTION_PROMPT, words.promptQuality);
  need(blank(draft.judgePromptFormat), "judge_prompt_format", SECTION_PROMPT, words.promptFormat);
  draft.levels.forEach((level, index) => {
    need(blank(level.label), `levels[${index}].label`, SECTION_SCALE, fill(words.levelLabel, { score: level.score }));
  });
  draft.aspects.forEach((aspect, index) => {
    const number = index + 1;
    const section = aspectSectionId(index);
    need(blank(aspect.name), `aspects[${index}].name`, section, fill(words.aspectName, { n: number }));
    need(blank(aspect.definition), `aspects[${index}].definition`, section, fill(words.aspectDefinition, { n: number }));
  });
  return problems;
}

/**
 * Bagian form untuk navigasi kanan (B1): centang bila lengkap, jumlah isian kosong bila belum. Form
 * yang sudah menghitung requiredProblems memberikannya, jadi pemeriksaan tidak berjalan dua kali per ketikan.
 */
export function formSections(
  draft: RubricDraft,
  problems: readonly RequiredProblem[] = requiredProblems(draft),
  locale: Locale = getLanguage(),
): FormSection[] {
  const words = text(COPY, locale);
  const section = (id: string, title: string): FormSection => {
    const count = problems.filter((problem) => problem.sectionId === id).length;
    return { id, title, problems: count, complete: count === 0 };
  };
  return [
    section(SECTION_INFO, words.sectionInfo),
    section(SECTION_PROMPT, words.sectionPrompt),
    section(SECTION_SCALE, words.sectionScale),
    ...draft.aspects.map((_, index) => section(aspectSectionId(index), fill(words.sectionAspect, { n: index + 1 }))),
  ];
}

/** "a", "a dan b", "a, b dan c". */
function joinWithDan(items: readonly string[], locale: Locale): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")}${text(COPY, locale).and}${items.at(-1)}`;
}

/** Ringkasan galat di atas form (B5): berapa yang kosong dan di bagian mana. */
export function problemSummary(sections: readonly FormSection[], locale: Locale = getLanguage()): string {
  const incomplete = sections.filter((section) => section.problems > 0);
  const total = incomplete.reduce((sum, section) => sum + section.problems, 0);
  return fill(text(COPY, locale).summary, { total, sections: joinWithDan(incomplete.map((section) => section.title), locale) });
}

/** Dua skor memakai "dan" (5 dan 4); lebih dari dua cukup koma (3, 2, 1, 0), seperti desain. */
function scoreList(scores: readonly number[], locale: Locale): string {
  return scores.length === 2 ? `${scores[0]}${text(COPY, locale).and}${scores[1]}` : scores.join(", ");
}

function passingScores(levels: readonly DraftLevel[]) {
  return {
    passing: levels.filter((level) => level.isPassing).map((level) => level.score),
    failing: levels.filter((level) => !level.isPassing).map((level) => level.score),
  };
}

/** Ringkasan ambang lulus di bawah tabel skala (B2). */
export function passingSummary(levels: readonly DraftLevel[], locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  const { passing, failing } = passingScores(levels);
  const part = (scores: number[]) => (scores.length === 0 ? words.noScore : fill(words.scores, { list: scoreList(scores, locale) }));
  return fill(words.passLine, { pass: part(passing), fail: part(failing) });
}

function sameAspectAsFresh(aspect: DraftAspect, fresh: DraftAspect): boolean {
  return (
    blank(aspect.name) &&
    blank(aspect.weight) &&
    blank(aspect.definition) &&
    aspect.graderPath === fresh.graderPath &&
    Object.values(aspect.descriptors).every(blank)
  );
}

/**
 * Form masih sama dengan form baru (B6): Batal dan template langsung jalan tanpa konfirmasi, seperti
 * prototipe. Centang Lulus atau jalur yang diubah juga dihitung, karena template akan menimpanya.
 */
export function isDraftEmpty(draft: RubricDraft): boolean {
  const fresh = createEmptyDraft();
  const textsBlank = [draft.effectiveDate, draft.approvedByName, draft.approvedAt, draft.judgePromptQuality, draft.judgePromptFormat].every(blank);
  const levelsFresh =
    draft.levels.length === fresh.levels.length &&
    draft.levels.every((level, index) => blank(level.label) && level.isPassing === fresh.levels[index].isPassing);
  const aspectsFresh = draft.aspects.length === 1 && sameAspectAsFresh(draft.aspects[0], fresh.aspects[0]);
  return textsBlank && levelsFresh && aspectsFresh;
}

export interface SummaryRow {
  label: string;
  values: string[];
}

const DASH = "-";

function approverLine(name: string, approvedAt: string): string {
  const trimmed = name.trim();
  if (trimmed === "") return DASH;
  return blank(approvedAt) ? trimmed : `${trimmed} · ${formatWibDate(approvedAt)}`;
}

function aspectLine(aspect: DraftAspect, index: number, locale: Locale): string {
  const parts = [String(index + 1), aspect.name.trim(), graderPathLabel(aspect.graderPath, locale)];
  if (!blank(aspect.weight)) parts.push(fill(text(COPY, locale).weight, { value: aspect.weight.trim() }));
  return parts.join(" · ");
}

/** Isi dialog "Simpan Versi N?" (B4): hal yang tidak bisa diubah setelah versi disimpan. */
export function saveSummaryRows(draft: RubricDraft, locale: Locale = getLanguage()): SummaryRow[] {
  const words = text(COPY, locale);
  const { passing } = passingScores(draft.levels);
  return [
    { label: words.rowEffective, values: [formatWibDate(draft.effectiveDate)] },
    { label: words.rowApprover, values: [approverLine(draft.approvedByName, draft.approvedAt)] },
    { label: words.rowPassing, values: [passing.length === 0 ? DASH : scoreList(passing, locale)] },
    { label: words.rowAspects, values: draft.aspects.map((aspect, index) => aspectLine(aspect, index, locale)) },
  ];
}
