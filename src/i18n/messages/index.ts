import type { Language } from "../language";
import { getLanguage } from "../languageStore";
import { translate, type MessageTree, type MessageVars } from "../translate";
import { both } from "@/lib/i18n/locale";

const language = both({
  label: ["Bahasa", "Language"],
  saveFailed: ["Pilihan bahasa gagal disimpan. Silakan coba lagi.", "Your language choice could not be saved. Please try again."],
});

const time = both({
  justNow: ["Baru saja", "Just now"],
  minuteAgo: ["1 menit yang lalu", "1 minute ago"],
  minutesAgo: ["{n} menit yang lalu", "{n} minutes ago"],
  hourAgo: ["1 jam yang lalu", "1 hour ago"],
  hoursAgo: ["{n} jam yang lalu", "{n} hours ago"],
  yesterday: ["Kemarin", "Yesterday"],
  daysAgo: ["{n} hari yang lalu", "{n} days ago"],
});

export const MESSAGES = {
  en: { language: language.en, time: time.en },
  id: { language: language.id, time: time.id },
} satisfies Record<Language, MessageTree>;

/** Semua kunci daun bertitik, misalnya "time.minutesAgo". Salah ketik kunci adalah error tipe. */
type Leaves<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];
export type MessageKey = Leaves<(typeof MESSAGES)["en"]>;

/** Teks dalam bahasa yang sedang dipakai, untuk kode di luar React (formatter). Komponen memakai useI18n. */
export function t(key: MessageKey, vars?: MessageVars): string {
  return translate(MESSAGES[getLanguage()], key, vars);
}
