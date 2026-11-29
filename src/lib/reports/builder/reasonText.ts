import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

const COPY = messages(
  both({
    generic: [
      "Sesi ini belum bisa dipakai di laporan. Hubungi Admin bila alasannya tidak jelas.",
      "This session cannot be used in a report yet. Contact an Admin if the reason is unclear.",
    ],
    NEED_AT_LEAST_TWO_PRODUCTS: [
      "Pilih sesi dari minimal dua produk untuk dibandingkan.",
      "Choose sessions from at least two products to compare.",
    ],
    DUPLICATE_PRODUCT: [
      "Satu produk hanya boleh diwakili satu sesi dalam satu laporan.",
      "A product may be represented by only one session in a report.",
    ],
    SESSION_NOT_FINISHED: [
      "Sesi ini belum selesai, jadi belum bisa menjadi dasar laporan.",
      "This session is not finished yet, so it cannot be the basis of a report.",
    ],
    SESSION_CANCELLED: [
      "Sesi ini dibatalkan. Lanjutkan sampai selesai dulu sebelum dipakai di laporan.",
      "This session was cancelled. Continue it until it is finished before using it in a report.",
    ],
    SESSION_RUN_FAILED: [
      "Proses run sesi ini gagal. Perbaiki dulu, lalu run ulang.",
      "The run of this session failed. Fix it first, then run it again.",
    ],
    SESSION_NOT_ACCEPTED_AS_IS: [
      "Sesi ini selesai dengan kegagalan dan belum diterima apa adanya oleh Admin.",
      "This session finished with failures and has not been accepted as is by an Admin.",
    ],
    SESSION_NOT_GRADED: [
      "Sesi ini belum dinilai, jadi belum punya skor untuk dilaporkan.",
      "This session has not been graded, so it has no score to report yet.",
    ],
  }),
);

/** Baris umum untuk kode yang belum dikenal halaman (misalnya kode baru dari server). */
export function genericReasonText(locale: Locale = getLanguage()): string {
  return text(COPY, locale).generic;
}

/**
 * Kalimat untuk kode alasan di 409 REPORT_NOT_COMPARABLE, yang hanya mengirim kode. Kode sesi
 * memakai kalimat yang sama persis dengan server (comparison_rules `_PESAN_TIDAK_LAYAK`) dalam bahasa Indonesia,
 * supaya alasan dari eligible-sessions dan dari 409 terbaca sama. Object.hasOwn menjaga kode seperti "toString".
 */
export function reasonText(code: string, locale: Locale = getLanguage()): string {
  const words = text(COPY, locale);
  return code !== "generic" && Object.hasOwn(words, code) ? words[code as keyof typeof words] : words.generic;
}
