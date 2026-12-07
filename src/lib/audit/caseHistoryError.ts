import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

export type CaseHistoryError = { message: string; canRetry: boolean };

const COPY = messages(both({
  // Unreachable for now: apiFetch sends every 403 to /forbidden first.
  notAssigned: ["Anda tidak ditugaskan untuk mereview kasus ini.", "Your account is not assigned to review this case."],
  loadFailed: ["Gagal memuat riwayat kasus.", "Could not load the case history."],
}));

export function describeCaseHistoryError(
  status: number | undefined,
  locale: Locale = getLanguage(),
): CaseHistoryError {
  const copy = text(COPY, locale);
  return status === 403
    ? { message: copy.notAssigned, canRetry: false }
    : { message: copy.loadFailed, canRetry: true };
}
