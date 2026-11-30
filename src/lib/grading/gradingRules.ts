import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { Role } from "@/types";
import type { GradedRunListItem, GradingJudge, GradingProgress } from "@/types/grading";
import type { SessionDetail, SessionStatus } from "@/types/measurement";

/** Sama dengan GRADABLE_SESSION_STATUSES di server#114 (ensure_session_gradable). */
const GRADABLE: ReadonlySet<SessionStatus> = new Set(["running", "finished", "finished_with_failures"]);

export type GradeInput = {
  session: Pick<SessionDetail, "status" | "archived_at">;
  role: Role | null;
  /** Sesi sudah punya hasil penilaian. */
  graded: boolean;
};

/**
 * Tombol Nilai (PBI-14 AC6) hanya untuk yang akan diterima server: Admin, sesi yang belum
 * diarsipkan, dengan status yang boleh dinilai. Hanya untuk penilaian pertama; setelah ada hasil,
 * menilai lagi adalah "Nilai ulang dengan versi terbaru" dari SCRUM-228. Syarat sesi manual (semua
 * jawaban terisi) menyusul dari PBI-22, karena server belum memeriksanya. Server tetap yang
 * menolak (403/409).
 */
export function canGrade({ session, role, graded }: GradeInput): boolean {
  return role === "admin" && isGradableSession(session) && !graded;
}

/** Sesi yang diterima server untuk dinilai, pertama kali maupun ulang: belum diarsipkan dan berstatus boleh. */
export function isGradableSession(session: GradeInput["session"]): boolean {
  return session.archived_at === null && GRADABLE.has(session.status);
}

/** Peran yang boleh membuka hasil penilaian sesi di Laporan. Server#133 (list_graded_sessions) tetap menolak peran lain. */
const GRADED_SESSION_ROLES: ReadonlySet<Role> = new Set(["admin", "contributor"]);

/**
 * Daftar sesi yang dinilai di Laporan hanya ditawarkan ke Admin dan Kontributor. Viewer murni hanya boleh
 * melihat skor test (PBI-15 AC7, AC14, PBI-17 AC1) dan tidak boleh melihat isi kasus (PBI-16 AC3), jadi
 * daftar ini disembunyikan darinya. Ini hanya menyembunyikan di client; server belum menolak Viewer.
 */
export function canSeeGradedSessions(role: Role | null): boolean {
  return role !== null && GRADED_SESSION_ROLES.has(role);
}

/** 404 sebelum penilaian pertama: hasil kosong, bukan kesalahan. */
export function isNotGraded(error: unknown): boolean {
  return error instanceof ApiError && error.code === "GRADING_NOT_FOUND";
}

const COPY = messages(
  both({
    notFound: ["Sesi tidak ditemukan. Muat ulang halaman.", "Session not found. Reload the page."],
    SESSION_NOT_GRADABLE: [
      "Sesi ini belum bisa dinilai. Hanya sesi yang berjalan atau sudah selesai yang bisa dinilai.",
      "This session cannot be graded yet. Only a running or finished session can be graded.",
    ],
    SESSION_ARCHIVED: ["Sesi yang sudah diarsipkan tidak bisa dinilai.", "An archived session cannot be graded."],
    RUBRIC_VERSION_NOT_FOUND: [
      "Versi rubrik yang dipilih tidak ditemukan. Muat ulang halaman.",
      "The chosen rubric version was not found. Reload the page.",
    ],
    FORBIDDEN: [
      "Hanya Admin yang bisa memicu penilaian. Muat ulang halaman.",
      "Only an Admin can start grading. Reload the page.",
    ],
    RUBRIC_NOT_ACTIVE: [
      "Belum ada versi rubrik yang aktif. Aktifkan satu versi rubrik dulu, lalu nilai lagi.",
      "No rubric version is active yet. Activate a rubric version first, then grade again.",
    ],
    NOT_COMPLETE: [
      "Semua kasus dan percobaan harus terisi sebelum sesi manual dapat dinilai.",
      "Every case and attempt must be filled in before a manual session can be graded.",
    ],
    MANUAL_SESSION_STATUS_INVALID: [
      "Status sesi manual tidak valid untuk dinilai.",
      "The status of the manual session is not valid for grading.",
    ],
    ANSWERS_CHANGED_DURING_GRADING: [
      "Jawaban berubah selama proses penilaian berjalan. Muat ulang dan coba lagi.",
      "The answers changed while grading was running. Reload and try again.",
    ],
    JUDGE_NOT_ELIGIBLE: [
      "Penilai yang dipilih tidak aktif atau bukan produk otomatis. Pilih penilai lain.",
      "The chosen judge is not active or is not an automatic product. Choose another judge.",
    ],
    JUDGE_REQUIRED: ["Pilih penilai LLM dulu sebelum menilai.", "Choose an LLM judge before grading."],
    GRADING_IN_PROGRESS: [
      "Penilaian sesi ini masih berjalan. Tunggu sampai selesai; progresnya tampil di halaman sesi.",
      "Grading of this session is still running. Wait until it finishes; its progress is on the session page.",
    ],
    gradeFailed: ["Penilaian gagal. Coba lagi.", "Grading failed. Try again."],
    JUDGE_PRICING_MISSING: [
      "Harga token penilai ini belum lengkap, jadi biayanya belum bisa diperkirakan. Lengkapi harga di halaman Produk AI.",
      "The token prices of this judge are incomplete, so the cost cannot be estimated. Complete the prices on the AI Products page.",
    ],
    JUDGE_NOT_CONFIGURED: [
      "Sesi ini belum punya penilai LLM dan belum ada yang dipilih.",
      "This session has no LLM judge and none has been chosen.",
    ],
    JUDGE_PROVIDER_NOT_FOUND: [
      "Produk penilai tidak ditemukan atau bukan produk AI otomatis. Muat ulang halaman.",
      "The judge product was not found or is not an automatic AI product. Reload the page.",
    ],
    estimateFailed: ["Perkiraan biaya gagal dimuat. Coba lagi.", "The cost estimate could not be loaded. Try again."],
    resultsForbidden: [
      "Hasil penilaian sesi yang masih berjalan hanya dapat dilihat Admin.",
      "The grading results of a session that is still running can only be seen by an Admin.",
    ],
    resultsFailed: ["Gagal memuat hasil penilaian. Coba lagi.", "Could not load the grading results. Try again."],
    sessionsForbidden: [
      "Daftar hasil penilaian hanya dapat dilihat Admin, Viewer, dan Kontributor.",
      "The list of grading results can only be seen by Admins, Viewers and Contributors.",
    ],
    sessionsFailed: [
      "Gagal memuat daftar sesi yang dinilai. Coba lagi.",
      "Could not load the list of graded sessions. Try again.",
    ],
    runsForbidden: [
      "Riwayat penilaian hanya dapat dilihat Admin. Muat ulang halaman.",
      "The grading history can only be seen by an Admin. Reload the page.",
    ],
    GRADING_RUN_NOT_FOUND: [
      "Hasil penilaian ini tidak ditemukan. Muat ulang halaman.",
      "This grading result was not found. Reload the page.",
    ],
    runsFailed: ["Gagal memuat riwayat penilaian. Coba lagi.", "Could not load the grading history. Try again."],
    progressForbidden: [
      "Progres penilaian hanya dapat dilihat Admin. Muat ulang halaman.",
      "The grading progress can only be seen by an Admin. Reload the page.",
    ],
    progressFailed: ["Gagal memuat progres penilaian. Coba lagi.", "Could not load the grading progress. Try again."],
    nothingSaved: ["Tidak ada hasil yang tersimpan.", "No results were saved."],
    judge_not_configured: [
      "Penilai LLM belum dipilih untuk penilaian ini. Pilih penilai LLM lalu coba lagi.",
      "No LLM judge has been chosen for this grading. Choose an LLM judge and try again.",
    ],
    judge_unavailable: [
      "Penilai LLM tidak dapat dihubungi. Periksa produknya di halaman Produk AI lalu coba lagi.",
      "The LLM judge cannot be reached. Check its product on the AI Products page and try again.",
    ],
    judge_pricing_missing: [
      "Harga token produk penilai LLM belum lengkap. Lengkapi harga masuk dan keluar di halaman Produk AI.",
      "The token prices of the LLM judge product are incomplete. Complete the input and output prices on the AI Products page.",
    ],
    judge_budget_exhausted: [
      "Anggaran bulanan produk penilai LLM habis. Tambah anggarannya di halaman Produk AI atau pilih penilai lain.",
      "The monthly budget of the LLM judge product is used up. Add budget on the AI Products page or choose another judge.",
    ],
    judge_incomplete: [
      "Penilai LLM tidak memberi penilaian yang lengkap. Coba nilai ulang.",
      "The LLM judge did not give a complete grading. Try grading again.",
    ],
    NO_SCORE: [
      "Tidak ada jawaban yang dapat diberi skor, misalnya karena semua jawaban kosong atau ditolak.",
      "No answer could be scored, for example because every answer is empty or was refused.",
    ],
    GRADING_INTERRUPTED: [
      "Penilaian terhenti di tengah jalan karena layanan penilai berhenti.",
      "Grading stopped halfway because the grading service stopped.",
    ],
    SESSION_ARCHIVED_RUNNING: ["Sesi diarsipkan saat penilaian berjalan.", "The session was archived while grading was running."],
    ANSWERS_CHANGED_RUNNING: ["Jawaban berubah saat penilaian berjalan.", "The answers changed while grading was running."],
    GRADING_ERROR: ["Terjadi kesalahan saat menilai.", "An error occurred while grading."],
    retryTitle: ["Coba nilai ulang sesi ini?", "Try grading this session again?"],
    retryConfirm: ["Coba Nilai Ulang", "Retry grading"],
    unknownJudge: ["Judge tidak diketahui", "Unknown judge"],
    notRecorded: ["tidak tercatat", "not recorded"],
    failedRun: ["Gagal dinilai", "Grading failed"],
    latest: ["Terbaru", "Latest"],
    previous: ["Sebelumnya", "Previous"],
  }),
);

type ErrorWords = Readonly<Record<string, string>>;

function messageFor(codes: readonly string[], error: unknown, fallback: string, locale: Locale): string {
  const words: ErrorWords = text(COPY, locale);
  const code = error instanceof ApiError ? error.code : null;
  return code !== null && codes.includes(code) ? words[code] : fallback;
}

const GRADE_CODES = [
  "SESSION_NOT_GRADABLE",
  "SESSION_ARCHIVED",
  "RUBRIC_VERSION_NOT_FOUND",
  "FORBIDDEN",
  "RUBRIC_NOT_ACTIVE",
  "NOT_COMPLETE",
  "MANUAL_SESSION_STATUS_INVALID",
  "ANSWERS_CHANGED_DURING_GRADING",
  "JUDGE_NOT_ELIGIBLE",
  "JUDGE_REQUIRED",
  "GRADING_IN_PROGRESS",
] as const;

/** MEASUREMENT_NOT_FOUND dipakai bersama oleh semua daftar di bawah: sesinya sudah tidak ada. */
function withNotFound(error: unknown, locale: Locale, other: () => string): string {
  if (error instanceof ApiError && error.code === "MEASUREMENT_NOT_FOUND") return text(COPY, locale).notFound;
  return other();
}

export function gradeErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return withNotFound(error, locale, () => messageFor(GRADE_CODES, error, text(COPY, locale).gradeFailed, locale));
}

export function estimateErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const codes = [...GRADE_CODES, "JUDGE_PRICING_MISSING", "JUDGE_NOT_CONFIGURED", "JUDGE_PROVIDER_NOT_FOUND"];
  return withNotFound(error, locale, () => messageFor(codes, error, text(COPY, locale).estimateFailed, locale));
}

function forbiddenOr(error: unknown, locale: Locale, forbidden: keyof typeof COPY.id, failed: keyof typeof COPY.id, extra: readonly string[] = []): string {
  const words: ErrorWords = text(COPY, locale);
  if (error instanceof ApiError && error.code === "FORBIDDEN") return words[forbidden];
  return withNotFound(error, locale, () => messageFor(extra, error, words[failed], locale));
}

export function resultsErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return forbiddenOr(error, locale, "resultsForbidden", "resultsFailed");
}

export function sessionsErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return error instanceof ApiError && error.code === "FORBIDDEN" ? words.sessionsForbidden : words.sessionsFailed;
}

export function runsErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return forbiddenOr(error, locale, "runsForbidden", "runsFailed", ["GRADING_RUN_NOT_FOUND"]);
}

export function runResultsErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return forbiddenOr(error, locale, "resultsForbidden", "resultsFailed", ["GRADING_RUN_NOT_FOUND"]);
}

export function progressErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return forbiddenOr(error, locale, "progressForbidden", "progressFailed");
}

const FAILURE_CODES: ReadonlySet<string> = new Set([
  "judge_not_configured",
  "judge_unavailable",
  "judge_pricing_missing",
  "judge_budget_exhausted",
  "judge_incomplete",
  "NO_SCORE",
  "GRADING_INTERRUPTED",
  "GRADING_ERROR",
]);

const NOT_RETRYABLE: ReadonlySet<string> = new Set(["SESSION_ARCHIVED"]);

/** Judul dan tombol dialog nilai ulang setelah penilaian gagal. */
export function retryGradingDialog(locale: Locale = getLanguage()): { title: string; confirmLabel: string } {
  const words = text(COPY, locale);
  return { title: words.retryTitle, confirmLabel: words.retryConfirm };
}

export function canRetryGrading(errorCode: string | null | undefined): boolean {
  return !(errorCode && NOT_RETRYABLE.has(errorCode));
}

/** Alasan gagal dari server, selalu diakhiri keterangan bahwa tidak ada hasil yang tersimpan. */
export function gradingFailureMessage(errorCode: string | null | undefined, locale: Locale = getLanguage()): string {
  const words: ErrorWords = text(COPY, locale);
  let key: string | null = null;
  if (errorCode === "SESSION_ARCHIVED") key = "SESSION_ARCHIVED_RUNNING";
  else if (errorCode === "ANSWERS_CHANGED_DURING_GRADING") key = "ANSWERS_CHANGED_RUNNING";
  else if (errorCode && FAILURE_CODES.has(errorCode)) key = errorCode;
  return key === null ? words.nothingSaved : `${words[key]} ${words.nothingSaved}`;
}

export function isGradingActive(progress: Pick<GradingProgress, "status"> | null): boolean {
  return progress?.status === "queued" || progress?.status === "running";
}

/**
 * LLM judge satu run untuk kolom Laporan: produk dan model yang dilaporkan. Null bila run lama tidak
 * punya judge, supaya tampilan memilih tanda kosongnya sendiri.
 */
export function judgeLabel(judge: GradingJudge | null | undefined, locale: Locale = getLanguage()): string | null {
  if (!judge) return null;
  const parts = [judge.name, judge.model_version].filter((part): part is string => Boolean(part));
  return parts.length === 0 ? text(COPY, locale).unknownJudge : parts.join(" · ");
}

/**
 * LLM judge di ringkasan hasil penilaian (K-11, SCRUM-291): klien perlu tahu AI mana yang menilai.
 * Run lama yang dinilai sebelum judge dicatat tetap diberi keterangan, supaya barisnya tidak hilang
 * dan tidak dikira galat.
 */
export function resultJudgeText(judge: GradingJudge | null | undefined, locale: Locale = getLanguage()): string {
  return judgeLabel(judge, locale) ?? text(COPY, locale).notRecorded;
}

/** Halaman satu run di Laporan. Kedua id berasal dari server, jadi di-encode supaya tidak mengubah path. */
export function reportRunHref(item: Pick<GradedRunListItem, "session_id" | "grading_run_id">): string {
  return `/reports/sessions/${encodeURIComponent(item.session_id)}/runs/${encodeURIComponent(item.grading_run_id)}`;
}

/** Status satu baris Laporan: gagal dinilai, atau run terbaru, atau run yang sudah digantikan nilai ulang. */
export function reportRunStatusLabel(
  item: Pick<GradedRunListItem, "status" | "is_latest">,
  locale: Locale = getLanguage(),
): string {
  const words = text(COPY, locale);
  if (item.status === "failed") return words.failedRun;
  return item.is_latest ? words.latest : words.previous;
}

const RUBRIC_VERSION = /^v(\d+)$/i;

/**
 * Nilai urut kolom Versi rubrik di Laporan (SCRUM-392): "v2" dan "v10" jadi angka supaya v2 tampil sebelum v10.
 * Label yang bukan vN tetap teks, jadi tetap bisa diurutkan.
 */
export function rubricVersionSortValue(version: string): number | string {
  const match = RUBRIC_VERSION.exec(version);
  return match ? Number(match[1]) : version;
}

/**
 * Nilai urut kolom Dinilai di Laporan (SCRUM-392): milidetik dari waktu ISO, jadi urutannya mengikuti jam, bukan
 * teks. Waktu yang tidak terbaca menjadi null supaya barisnya tampil paling akhir.
 */
export function gradedAtSortValue(gradedAt: string): number | null {
  const time = Date.parse(gradedAt);
  return Number.isNaN(time) ? null : time;
}
