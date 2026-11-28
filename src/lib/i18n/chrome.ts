import { both, messages } from "./locale";

/**
 * Words shared by the case, review, product and measurement screens
 * (buttons, empty and error states, the pager). Other modules use the same
 * controls, so these words follow the language too. Their own sentences stay
 * for SCRUM-358.
 */
export const CHROME = messages(both({
  optional: ["Opsional", "Optional"],
  cancel: ["Batal", "Cancel"],
  close: ["Tutup", "Close"],
  previous: ["Sebelumnya", "Previous"],
  next: ["Berikutnya", "Next"],
  page: ["Halaman {page} dari {last}", "Page {page} of {last}"],
  emptyTitle: ["Tidak ada data ditemukan", "No data found"],
  emptyDescription: ["Belum ada item yang terdaftar atau sesuai kriteria pencarian.", "Nothing is listed yet, or nothing matches the search."],
  errorMessage: ["Terjadi kesalahan saat memuat data.", "Something went wrong while loading the data."],
  errorTitle: ["Gagal Memuat Data", "Could not load data"],
  retry: ["Coba lagi", "Try again"],
  loading: ["Memuat…", "Loading…"],
}));
