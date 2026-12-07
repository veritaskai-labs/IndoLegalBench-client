import { getLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import { allowedScoreScopes } from "@/lib/reports/builder/builderRules";
import type { Role } from "@/types";
import type { EligibleSession, ReportLanguage, ScoreScope, TrendPointRead, TrendRead } from "@/types/reports";

import type { TrendQuery } from "./trendApi";
import { breakLabel, markerLabel, warningLabel } from "./trendLabels";

export interface ProductOption {
  id: string;
  name: string;
}

const COPY = messages(
  both({
    forbidden: ["Peran Anda hanya boleh melihat tren skor test.", "Your role may only see the trend of test scores."],
    missing: ["Produk tidak ditemukan.", "Product not found."],
    failed: ["Tren gagal dimuat. Coba lagi.", "The trend could not be loaded. Try again."],
    pdfFailed: ["PDF tren gagal dimuat. Coba lagi.", "The trend PDF could not be loaded. Try again."],
  }),
);

/**
 * Jenis kasus yang benar-benar dikirim: pilihan yang tidak lagi boleh diganti ke test, skor resmi (PBI-17 AC1,
 * AC12). Daftar yang boleh dipilih sama dengan pembuat laporan (allowedScoreScopes), jadi aturan skor dev tetap di
 * satu tempat. Ini hanya tampilan: server tetap menolak dengan 403.
 */
export function effectiveTrendScope(role: Role | null, scope: ScoreScope): ScoreScope {
  return allowedScoreScopes(role).includes(scope) ? scope : "test";
}

/**
 * Produk untuk pemilih, satu kali per produk dan urut nama. Sumbernya daftar sesi laporan, karena terbuka untuk
 * semua peran, sedangkan daftar produk lain terbatas per peran. Produk tanpa sesi layak tetap muncul; trennya
 * sendiri yang menjawab kosong.
 */
export function productOptions(sessions: readonly EligibleSession[]): ProductOption[] {
  const byId = new Map<string, string>();
  for (const session of sessions) {
    if (!byId.has(session.product_id)) byId.set(session.product_id, session.product_name);
  }
  return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "id"));
}

/** Pesan untuk kegagalan yang artinya jelas bagi pembaca; null untuk sisanya, yang cukup dicoba lagi. */
function knownFailure(error: unknown, locale: Locale): string | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 403 && error.code === "TREND_SCOPE_FORBIDDEN") return text(COPY, locale).forbidden;
  if (error.status === 404) return text(COPY, locale).missing;
  return null;
}

export function trendErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return knownFailure(error, locale) ?? text(COPY, locale).failed;
}

export function trendPdfErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  return knownFailure(error, locale) ?? text(COPY, locale).pdfFailed;
}

/**
 * Nama berkas unduhan memuat produk dan semua pilihan, supaya dua unduhan tidak saling menimpa. Id produk
 * datang dari pilihan pengguna, jadi karakter selain huruf, angka, garis bawah, dan tanda hubung diganti. Akhirannya
 * bahasa PDF, seperti nama berkas dari server.
 */
export function trendPdfFileName({ productId, scope, metric, range }: TrendQuery, language: ReportLanguage): string {
  return `tren-${productId.replaceAll(/[^A-Za-z0-9_-]/g, "-")}-${scope}-${metric}-${range}-${language}.pdf`;
}

/** Ada titik yang punya skor. Bila tidak ada, garis tidak digambar sama sekali (PBI-17 AC11). */
export function hasDrawablePoint(points: readonly TrendPointRead[]): boolean {
  return points.some((point) => point.value !== null);
}

/**
 * Tepat satu bulan punya skor (SCRUM-346 A3, temuan N3): grafik hanya berisi satu titik tanpa garis, jadi halaman
 * menjelaskan bahwa tren butuh minimal dua bulan. Tanpa bulan yang punya skor, AC11 sudah menjelaskannya sendiri.
 */
export function hasSinglePoint(points: readonly TrendPointRead[]): boolean {
  return points.filter((point) => point.value !== null).length === 1;
}

/** Alasan garis diputus lebih dulu, lalu penanda titik, dalam bahasa pembaca (PBI-17 AC5). */
export function pointNotes(point: TrendPointRead, locale: Locale = getLanguage()): string[] {
  return [...point.breaks.map((code) => breakLabel(code, locale)), ...point.markers.map((code) => markerLabel(code, locale))];
}

/** Peringatan tren dalam bahasa pembaca, satu kali per teks walau server mengulang kodenya. */
export function trendWarnings(read: TrendRead, locale: Locale = getLanguage()): string[] {
  return [...new Set(read.warnings.map((code) => warningLabel(code, locale)))];
}
