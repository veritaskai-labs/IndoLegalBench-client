import { DEFAULT_LANGUAGE, type Language } from "./language";

/*
 * Satu sumber bahasa yang sedang dipakai. Formatter (formatWib, formatScore, ...) adalah fungsi biasa yang dipanggil
 * di banyak berkas, jadi mereka membaca dari sini tanpa perlu argumen bahasa di setiap pemanggil. Komponen
 * berlangganan lewat useSyncExternalStore (Observer), sehingga React tahu kapan harus menggambar ulang.
 */
let current: Language = DEFAULT_LANGUAGE;
const listeners = new Set<() => void>();

export function getLanguage(): Language {
  return current;
}

/** Bahasa yang sama tidak memberi kabar: kabar memicu remount yang membuang isian form yang belum disimpan. */
export function setLanguage(next: Language): void {
  if (next === current) return;
  current = next;
  for (const listener of [...listeners]) listener();
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
