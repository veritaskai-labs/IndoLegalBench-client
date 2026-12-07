import { getLanguage } from "@/i18n/languageStore";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import type { RoundDecision, VerdictDecision } from "@/types/review";
import type { AssignmentStatus, RoundStatus, VerdictView } from "@/types/reviewAdmin";
import type { ReviewBlocker } from "./verdictRules";

const VERDICT_FORM = messages(both({
  approve: ["Dapat dipertahankan sebagaimana tertulis", "Defensible as written"],
  revise: ["Perlu revisi", "Needs revision"],
}));

const VERDICT_HINTS = messages(both({
  approve: ["Saya bersedia mempertahankan referensi ini di depan advokat lain.", "I am willing to defend this reference before other advocates."],
  revise: ["Mengirim kasus kembali ke penulis beserta komentar Anda.", "Sends the case back to the author with your comment."],
}));

const ROUND_OUTCOMES = messages(both({
  approved: ["Kasus disetujui", "Case approved"],
  revise: ["Kasus dikembalikan ke penulis untuk revisi", "Case returned to the author for revision"],
}));

const BLOCKERS = messages(both({
  not_reviewer: ["Halaman ini untuk peninjau yang ditugaskan", "This page is for the assigned reviewer"],
  is_author: ["Anda tidak bisa meninjau kasus yang Anda tulis.", "You cannot review a case you wrote."],
}));

const ROUND_STATUSES = messages(both({
  awaiting_assignment: ["Menunggu penugasan", "Awaiting assignment"],
  open: ["Sedang dinilai", "Under review"],
  decided: ["Sudah diputuskan", "Decided"],
}));

const ASSIGNMENT_STATUSES = messages(both({
  active: ["Aktif", "Active"],
  replaced: ["Diganti", "Replaced"],
  void: ["Dibatalkan", "Voided"],
}));

const VERDICT_DECISIONS = messages(both({
  approve: ["Setuju", "Approve"],
  revise: ["Minta revisi", "Request revision"],
}));

const ROUND_DECISIONS = messages(both({
  approved: ["Disetujui", "Approved"],
  revise: ["Perlu revisi", "Needs revision"],
}));

const NOT_YET_REVIEWED = messages({
  id: "Belum menilai",
  en: "Not yet reviewed",
});

const NEW_VERSION = messages({
  id: "Versi {version} · versi yang disetujui tetap berlaku",
  en: "Version {version} · the approved version still applies",
});

/** Record, bukan string bebas: nilai baru di contract membuat tsc gagal sampai labelnya ditambah. */
export const VERDICT_LABEL: Record<VerdictDecision, string> = VERDICT_FORM.id;

export const VERDICT_HINT: Record<VerdictDecision, string> = VERDICT_HINTS.id;

/** Urutan pilihan di form: setuju dulu, lalu revisi. */
export const VERDICT_ORDER: readonly VerdictDecision[] = ["approve", "revise"];

export const ROUND_OUTCOME_LABEL: Record<RoundDecision, string> = ROUND_OUTCOMES.id;

/** Penjelasan untuk halaman bila pengguna tidak boleh menilai; server hanya akan menjawab 403 dan itu melempar ke /forbidden. */
export const BLOCKER_MESSAGE: Record<ReviewBlocker, string> = BLOCKERS.id;

/** Record<RoundStatus, string>: kalau server menambah status baru, tsc gagal sampai labelnya diisi. */
export const ROUND_STATUS_LABEL: Record<RoundStatus, string> = ROUND_STATUSES.id;

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = ASSIGNMENT_STATUSES.id;

/** Versi pendek untuk tabel admin; VERDICT_LABEL yang panjang dipakai di form reviewer. */
export const VERDICT_DECISION_LABEL: Record<VerdictDecision, string> = VERDICT_DECISIONS.id;

export const ROUND_DECISION_LABEL: Record<RoundDecision, string> = ROUND_DECISIONS.id;

export function verdictFormLabel(decision: VerdictDecision, locale: Locale = getLanguage()): string {
  return text(VERDICT_FORM, locale)[decision];
}

export function verdictHint(decision: VerdictDecision, locale: Locale = getLanguage()): string {
  return text(VERDICT_HINTS, locale)[decision];
}

export function roundOutcomeLabel(decision: RoundDecision, locale: Locale = getLanguage()): string {
  return text(ROUND_OUTCOMES, locale)[decision];
}

export function blockerMessage(blocker: ReviewBlocker, locale: Locale = getLanguage()): string {
  return text(BLOCKERS, locale)[blocker];
}

export function roundStatusLabel(status: RoundStatus, locale: Locale = getLanguage()): string {
  return text(ROUND_STATUSES, locale)[status];
}

export function assignmentStatusLabel(status: AssignmentStatus, locale: Locale = getLanguage()): string {
  return text(ASSIGNMENT_STATUSES, locale)[status];
}

export function verdictDecisionLabel(decision: VerdictDecision, locale: Locale = getLanguage()): string {
  return text(VERDICT_DECISIONS, locale)[decision];
}

export function roundDecisionLabel(decision: RoundDecision, locale: Locale = getLanguage()): string {
  return text(ROUND_DECISIONS, locale)[decision];
}

/** AC3 meminta status penilaian sudah atau belum, jadi null pun punya kata-katanya sendiri. */
export function verdictLabel(
  verdict: VerdictView | null | undefined,
  locale: Locale = getLanguage(),
): string {
  return verdict ? verdictDecisionLabel(verdict.decision, locale) : text(NOT_YET_REVIEWED, locale);
}

/** F-02: versi baru kasus yang sudah disetujui. Versi lama tetap berlaku sampai versi ini diputuskan. */
export function newVersionLabel(version: number | null, locale: Locale = getLanguage()): string | null {
  return version === null ? null : fill(text(NEW_VERSION, locale), { version });
}
