import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import { ApiError } from "@/lib/apiClient";

const COPY = messages(
  both({
    forbidden: ["Peran Anda tidak lagi boleh membuat versi rubrik. Muat ulang halaman.", "Your role may no longer create rubric versions. Reload the page."],
    invalid: ["Isian rubrik belum valid. Periksa kembali isian yang ditandai.", "The rubric form is not valid yet. Check the marked fields again."],
    conflict: ["Versi rubrik bentrok dengan versi lain. Muat ulang daftar lalu coba lagi.", "The rubric version conflicts with another version. Reload the list and try again."],
    failed: ["Versi rubrik gagal disimpan. Coba lagi.", "The rubric version could not be saved. Try again."],
    loadFailed: [
      "Daftar versi rubrik gagal dimuat. Periksa koneksi, lalu coba lagi. Data rubrik tidak berubah.",
      "The list of rubric versions could not be loaded. Check the connection, then try again. The rubric data is unchanged.",
    ],
    detailNotFound: ["Versi rubrik tidak ditemukan.", "The rubric version was not found."],
    detailFailed: [
      "Detail versi rubrik gagal dimuat. Periksa koneksi, lalu coba lagi. Data rubrik tidak berubah.",
      "The rubric version could not be loaded. Check the connection, then try again. The rubric data is unchanged.",
    ],
  }),
);

/**
 * Pesan error rubrik (PBI-14 AC7). Pesan dipilih dari status HTTP, dan pesan dari server menang bila ada: server yang tahu
 * aturan mana yang gagal (bobot, nama kosong, skala), klien tidak menyalinnya.
 */

/** Pesan server yang bisa dibaca; kosong atau spasi saja dianggap tidak ada. */
function serverReason(error: ApiError): string | null {
  const message = error.serverMessage?.trim();
  return message ? error.serverMessage : null;
}

/** POST /admin/rubrics. */
export function createErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  if (error instanceof ApiError) {
    if (error.status === 403) return words.forbidden;
    if (error.status === 422) {
      return serverReason(error) ?? words.invalid;
    }
    if (error.status === 409) {
      return serverReason(error) ?? words.conflict;
    }
  }
  return words.failed;
}

/**
 * GET /admin/rubrics: apa pun penyebabnya, yang bisa dilakukan Admin sama, yaitu mencoba lagi. Pesan
 * juga menyebut bahwa data rubrik aman, supaya gagal memuat tidak dikira versi hilang (SCRUM-375 A3).
 */
export const loadErrorMessage: (error?: unknown, locale?: Locale) => string = (_error, locale = getLanguage()) =>
  text(COPY, locale).loadFailed;

/** GET /admin/rubrics/{id}: 404 berarti versinya tidak ada, selain itu yang bisa dilakukan Admin adalah mencoba lagi. */
export function detailErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return error instanceof ApiError && error.status === 404 ? words.detailNotFound : words.detailFailed;
}

/** Server menulis posisi dengan titik (aspects.0.name); input di form memakai kurung (aspects[0].name). */
function formPath(serverField: string): string {
  return serverField.replace(/\.(\d+)(?=\.|$)/g, "[$1]");
}

/**
 * Field dan pesan dari 422, untuk ditaruh di samping input yang ditolak server. Null bila tidak
 * ada yang bisa ditempatkan di samping input, dan pemanggil memakai createErrorMessage.
 */
export function fieldErrorOf(error: unknown): { field: string; message: string } | null {
  if (!(error instanceof ApiError) || error.status !== 422 || error.field === null) return null;
  const message = serverReason(error);
  return message === null ? null : { field: formPath(error.field), message };
}
