import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

const REGULATION_TYPE_COPY = messages(both({
  forbidden: ["Anda tidak memiliki izin untuk melihat daftar jenis peraturan.", "You do not have permission to view the list of regulation types."],
  fallback: ["Gagal memuat daftar jenis peraturan. Coba lagi.", "Could not load the list of regulation types. Try again."],
}));

/**
 * Terjemahkan kegagalan memuat daftar jenis peraturan menjadi satu pesan untuk pengguna.
 * Pesan teknis dari server tidak ditampilkan.
 */
export function regulationTypeErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const copy = text(REGULATION_TYPE_COPY, locale);
  if (error instanceof ApiError && error.status === 403) return copy.forbidden;
  return copy.fallback;
}
