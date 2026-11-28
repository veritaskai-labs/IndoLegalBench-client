import type { Language } from "@/i18n/language";
import { getLanguage } from "@/i18n/languageStore";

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
function dayMonthYear(wib: Date): string {
  const rules = WIB_RULES[getLanguage()];
  return rules.date(wib.getUTCDate(), rules.months[wib.getUTCMonth()], wib.getUTCFullYear());
}

function clock(wib: Date): string {
  return `${pad2(wib.getUTCHours())}${WIB_RULES[getLanguage()].clockSeparator}${pad2(wib.getUTCMinutes())}`;
}

/**
 * Tampilkan waktu ISO dalam WIB, misalnya "03 Okt 2026, 14.05 WIB" atau "Oct 3, 2026, 14:05 WIB".
 * WIB tetap UTC+7 sepanjang tahun, jadi cukup geser 7 jam dan baca bagian UTC;
 * hasilnya tidak bergantung pada zona waktu browser. Teks yang bukan tanggal dikembalikan apa adanya.
 */
export function formatWib(iso: string): string {
  const wib = toWib(iso);
  if (wib === null) return iso;

  return `${dayMonthYear(wib)}, ${clock(wib)} WIB`;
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

/** Waktu relatif dalam Bahasa Indonesia untuk &lt; 7 hari; lebih dari itu pakai tanggal WIB. */
export function formatRelativeTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return iso;

  const diffMs = Date.now() - time;
  if (diffMs < 0) return formatWibDate(iso);
  if (diffMs < MINUTE_MS) return "Baru saja";
  if (diffMs < HOUR_MS) return `${Math.floor(diffMs / MINUTE_MS)} menit yang lalu`;
  if (diffMs < DAY_MS) return `${Math.floor(diffMs / HOUR_MS)} jam yang lalu`;

  const days = Math.floor(diffMs / DAY_MS);
  if (days === 1) return "Kemarin";
  if (days < 7) return `${days} hari yang lalu`;

  return formatWibDate(iso);
}