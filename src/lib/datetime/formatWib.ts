import type { Language } from "@/i18n/language";
import { getLanguage } from "@/i18n/languageStore";
import { t, type MessageKey } from "@/i18n/messages";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const pad2 = (value: number) => String(value).padStart(2, "0");

type WibRules = {
  months: readonly string[];
  date: (day: number, month: string, year: number) => string;
  clockSeparator: string;
};

/**
 * Cara menulis tanggal dan jam per bahasa (PBI-26 AC5). Indonesia tetap persis seperti sebelum SCRUM-356
 * ("03 Okt 2026, 14.05"); Inggris mengikuti tanggal Inggris dari server dan en-US di browser ("Oct 3, 2026, 14:05").
 * Bahasa baru cukup satu entri di sini.
 */
const WIB_RULES: Readonly<Record<Language, WibRules>> = {
  id: {
    months: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
    date: (day, month, year) => `${pad2(day)} ${month} ${year}`,
    clockSeparator: ".",
  },
  en: {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    date: (day, month, year) => `${month} ${day}, ${year}`,
    clockSeparator: ":",
  },
};

/** Geser ke WIB dan baca bagian UTC; null untuk teks yang bukan tanggal. */
function toWib(iso: string): Date | null {
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? null : new Date(time + WIB_OFFSET_MS);
}

/** Bahasa dibaca saat dipanggil, bukan saat modul dimuat, supaya pergantian bahasa langsung terlihat. */
function dayMonthYear(wib: Date, language: Language = getLanguage()): string {
  const rules = WIB_RULES[language];
  return rules.date(wib.getUTCDate(), rules.months[wib.getUTCMonth()], wib.getUTCFullYear());
}

function clock(wib: Date, language: Language = getLanguage()): string {
  return `${pad2(wib.getUTCHours())}${WIB_RULES[language].clockSeparator}${pad2(wib.getUTCMinutes())}`;
}

/**
 * Tampilkan waktu ISO dalam WIB, misalnya "03 Okt 2026, 14.05 WIB" atau "Oct 3, 2026, 14:05 WIB".
 * WIB tetap UTC+7 sepanjang tahun, jadi cukup geser 7 jam dan baca bagian UTC;
 * hasilnya tidak bergantung pada zona waktu browser. Teks yang bukan tanggal dikembalikan apa adanya.
 */
export function formatWib(iso: string, language: Language = getLanguage()): string {
  const wib = toWib(iso);
  if (wib === null) return iso;

  return `${dayMonthYear(wib, language)}, ${clock(wib, language)} WIB`;
}

/**
 * Tanggal WIB saja, misalnya "27 Okt 2026", untuk nilai yang server kirim sebagai tanggal
 * (YYYY-MM-DD) maupun waktu lengkap. Teks yang bukan tanggal dikembalikan apa adanya.
 */
export function formatWibDate(iso: string): string {
  const wib = toWib(iso);
  return wib === null ? iso : dayMonthYear(wib);
}

/**
 * Jam WIB saja, untuk penanda "Diperbarui …" di dasbor (AC2).
 * Teks yang bukan tanggal jadi string kosong supaya penandanya tidak ditampilkan.
 */
export function formatWibClock(iso: string): string {
  const wib = toWib(iso);
  return wib === null ? "" : clock(wib);
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Waktu relatif dalam bahasa yang dipakai untuk < 7 hari; lebih dari itu, atau waktu di masa depan, pakai tanggal WIB. */
export function formatRelativeTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return iso;

  const diffMs = Date.now() - time;
  if (diffMs < 0) return formatWibDate(iso);
  if (diffMs < MINUTE_MS) return t("time.justNow");
  if (diffMs < HOUR_MS) return countAgo(Math.floor(diffMs / MINUTE_MS), "time.minuteAgo", "time.minutesAgo");
  if (diffMs < DAY_MS) return countAgo(Math.floor(diffMs / HOUR_MS), "time.hourAgo", "time.hoursAgo");

  const days = Math.floor(diffMs / DAY_MS);
  if (days === 1) return t("time.yesterday");
  if (days < 7) return t("time.daysAgo", { n: days });

  return formatWibDate(iso);
}

/** Bentuk tunggal untuk tepat 1 ("1 minute ago", bukan "1 minutes ago"). */
function countAgo(n: number, one: MessageKey, many: MessageKey): string {
  return n === 1 ? t(one) : t(many, { n });
}

/** Nomor hari WIB sejak epoch; selisih dua nomor adalah selisih hari kalender WIB. */
const wibDayNumber = (ms: number) => Math.floor((ms + WIB_OFFSET_MS) / DAY_MS);

const LAST_MODIFIED_UNITS = { minute: "menit", hour: "jam", day: "hari" } as const;
function lastModifiedAgo(count: number, unit: keyof typeof LAST_MODIFIED_UNITS, locale: Language): string {
  if (locale === "id") return `${count} ${LAST_MODIFIED_UNITS[unit]} lalu`;
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

/**
 * Waktu "Terakhir Kali Diubah" di daftar kasus (SCRUM-381): "40 menit lalu", "5 jam lalu", "Kemarin",
 * "3 hari lalu", dan dari satu minggu ke atas tanggal dengan jam WIB. Jam dipakai untuk tanggal WIB yang sama;
 * "Kemarin" dan "N hari lalu" menghitung hari kalender WIB. Dibuat terpisah dari formatRelativeTime
 * karena SuiteList dan halaman suite memakai kata dan batas yang berbeda. Waktu di depan jam browser
 * ditampilkan sebagai tanggal dan jam, bukan hitungan mundur. Teks yang bukan tanggal dikembalikan apa adanya.
 */
export function formatLastModified(iso: string, locale: Language = getLanguage()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return iso;

  const now = Date.now();
  const diffMs = now - time;
  if (diffMs < 0) return formatWib(iso, locale);
  if (diffMs < MINUTE_MS) return locale === "en" ? "Just now" : "Baru saja";
  if (diffMs < HOUR_MS) return lastModifiedAgo(Math.floor(diffMs / MINUTE_MS), "minute", locale);

  // Dari sini yang dihitung hari kalender WIB, bukan kelipatan 24 jam, supaya "Kemarin" berarti tanggal kemarin.
  const days = wibDayNumber(now) - wibDayNumber(time);
  if (days === 0) return lastModifiedAgo(Math.floor(diffMs / HOUR_MS), "hour", locale);
  if (days === 1) return locale === "en" ? "Yesterday" : "Kemarin";
  if (days < 7) return lastModifiedAgo(days, "day", locale);

  return formatWib(iso, locale);
}
