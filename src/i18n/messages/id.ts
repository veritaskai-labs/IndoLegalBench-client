import type { Messages } from "./index";

/** Teks Bahasa Indonesia. Bentuknya harus sama dengan en.ts; kunci yang kurang atau berlebih adalah error tipe. */
export const id: Messages = {
  language: {
    label: "Bahasa",
    saveFailed: "Pilihan bahasa gagal disimpan. Silakan coba lagi.",
    unsavedTitle: "Ganti bahasa?",
    unsavedBody: "Ada perubahan yang belum disimpan di halaman ini. Mengganti bahasa akan membuangnya.",
    unsavedConfirm: "Ganti",
    keepEditing: "Lanjut mengedit",
  },
  time: {
    justNow: "Baru saja",
    minuteAgo: "1 menit yang lalu",
    minutesAgo: "{n} menit yang lalu",
    hourAgo: "1 jam yang lalu",
    hoursAgo: "{n} jam yang lalu",
    yesterday: "Kemarin",
    daysAgo: "{n} hari yang lalu",
  },
};
