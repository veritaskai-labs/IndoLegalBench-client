import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";

const COPY = messages(both({
  cannotDeactivateSelf: ["Anda tidak dapat menonaktifkan akun Anda sendiri.", "You cannot deactivate your own account."],
  cannotChangeOwnRole: ["Anda tidak dapat mengubah peran akun Anda sendiri.", "You cannot change the role of your own account."],
  forbidden: ["Anda tidak memiliki akses untuk tindakan ini.", "You do not have access to this action."],
  notFound: ["Pengguna tidak ditemukan. Muat ulang daftar lalu coba lagi.", "User not found. Reload the list and try again."],
  invalid: ["Data yang dikirim tidak valid.", "The submitted data is not valid."],
  network: ["Terjadi kesalahan jaringan.", "A network error occurred."],
  loadFailed: ["Gagal memuat daftar anggota.", "Could not load the member list."],
  createFailed: ["Gagal menambahkan pengguna.", "Could not add the user."],
  roleFailed: ["Gagal mengubah peran pengguna.", "Could not change the user's role."],
  deactivateFailed: ["Gagal menonaktifkan akun.", "Could not deactivate the account."],
  activateFailed: ["Gagal mengaktifkan kembali akun.", "Could not reactivate the account."],
  saveFailed: ["Gagal menyimpan perubahan.", "Could not save the change."],
  questionOne: [
    "{count} kasus menunggu penilaian akan masuk daftar penugasan ulang. Lanjutkan?",
    "{count} case waiting for grading will move to the reassignment list. Continue?",
  ],
  questionMany: [
    "{count} kasus menunggu penilaian akan masuk daftar penugasan ulang. Lanjutkan?",
    "{count} cases waiting for grading will move to the reassignment list. Continue?",
  ],
}));

export type AdminMessage = keyof (typeof COPY)["id"];

/** Kalimat tetap untuk layar anggota dalam bahasa yang sedang dipakai, di luar React (hook dan pemanggil API). */
export function adminText(key: AdminMessage, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[key];
}

// ApiError hanya membawa `code`, jadi pesan untuk pengguna dipetakan di sini
// supaya layar tidak menampilkan kode mentah seperti UNKNOWN_ERROR.
const CODE_MESSAGE: Record<string, AdminMessage> = {
  CANNOT_DEACTIVATE_SELF: "cannotDeactivateSelf",
  CANNOT_CHANGE_OWN_ROLE: "cannotChangeOwnRole",
  FORBIDDEN: "forbidden",
  not_found: "notFound",
  validation_error: "invalid",
};

export function adminErrorMessage(err: unknown, fallback: string, locale: Locale = getLanguage()): string {
  if (!(err instanceof ApiError)) return adminText("network", locale);
  return Object.hasOwn(CODE_MESSAGE, err.code) ? adminText(CODE_MESSAGE[err.code], locale) : fallback;
}

/** Pertanyaan di dialog konfirmasi ubah peran atau nonaktifkan (PBI-24 AC8). */
export function confirmationQuestion(count: number, locale: Locale = getLanguage()): string {
  return fill(adminText(count === 1 ? "questionOne" : "questionMany", locale), { count });
}
