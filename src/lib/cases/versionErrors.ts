import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

export type VersionAction = "fork" | "history" | "compare" | "open";

const VERSION_COPY = messages(both({
  locked: ["Versi yang sudah disetujui tidak bisa diubah. Buat versi baru dulu.", "An approved version cannot be changed. Start a new version first."],
  inProgress: ["Sudah ada versi baru yang sedang dikerjakan atau ditinjau.", "A new version is already being edited or reviewed."],
  noApproved: ["Kasus ini belum punya versi yang disetujui, jadi belum bisa dibuatkan versi baru.", "This case has no approved version yet, so a new version cannot be started."],
  forkForbidden: ["Anda tidak memiliki izin untuk membuat versi baru kasus ini.", "You do not have permission to start a new version of this case."],
  historyForbidden: ["Anda tidak memiliki izin untuk melihat riwayat versi kasus ini.", "You do not have permission to view this case's version history."],
  compareForbidden: ["Anda tidak memiliki izin untuk membandingkan versi kasus ini.", "You do not have permission to compare versions of this case."],
  openForbidden: ["Anda tidak memiliki izin untuk melihat draf versi baru kasus ini.", "You do not have permission to view this case's new-version draft."],
  caseNotFound: ["Kasus tidak ditemukan.", "The case was not found."],
  compareNotFound: ["Salah satu versi yang dipilih tidak ditemukan.", "One of the selected versions was not found."],
  forkFallback: ["Gagal membuat versi baru. Coba lagi.", "Could not start a new version. Try again."],
  historyFallback: ["Gagal memuat riwayat versi.", "Could not load the version history."],
  compareFallback: ["Gagal membandingkan versi. Coba lagi.", "Could not compare the versions. Try again."],
  openFallback: ["Gagal memuat draf versi baru. Coba lagi.", "Could not load the new-version draft. Try again."],
  compareInvalid: ["Pilih dua nomor versi yang valid untuk dibandingkan.", "Choose two valid version numbers to compare."],
}));

/** Dipakai juga oleh pesan simpan kasus, supaya kalimatnya satu. Indonesian, for existing imports. */
export const VERSION_LOCKED_MESSAGE = VERSION_COPY.id.locked;

export function versionLockedMessage(locale: Locale = getLanguage()): string {
  return text(VERSION_COPY, locale).locked;
}

/**
 * Terjemahkan error API versi menjadi satu pesan untuk pengguna.
 * Kode server dicek lebih dulu, baru status HTTP, supaya 409 yang berbeda tidak jadi satu pesan umum.
 */
export function mapVersionError(
  error: unknown,
  action: VersionAction,
  locale: Locale = getLanguage(),
): string {
  const copy = text(VERSION_COPY, locale);
  const forbidden = {
    fork: copy.forkForbidden,
    history: copy.historyForbidden,
    compare: copy.compareForbidden,
    open: copy.openForbidden,
  }[action];
  const notFound = {
    fork: copy.caseNotFound,
    history: copy.caseNotFound,
    compare: copy.compareNotFound,
    open: copy.caseNotFound,
  }[action];
  const fallback = {
    fork: copy.forkFallback,
    history: copy.historyFallback,
    compare: copy.compareFallback,
    open: copy.openFallback,
  }[action];

  if (!(error instanceof ApiError)) return fallback;
  if (error.code === "VERSION_IN_PROGRESS") return copy.inProgress;
  if (error.code === "NO_APPROVED_VERSION") return copy.noApproved;
  if (error.code === "VERSION_LOCKED") return copy.locked;
  if (error.status === 403) return forbidden;
  if (error.status === 404) return notFound;
  if (error.status === 422 && action === "compare") return copy.compareInvalid;
  return fallback;
}
