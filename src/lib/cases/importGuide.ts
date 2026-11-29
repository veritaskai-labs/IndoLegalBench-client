import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

/**
 * Isi panduan template CSV impor kasus (PBI-4 AC5). Nama kolom harus sama dengan template server; tes
 * membandingkannya dengan deskripsi GET /case-imports/template di contract/openapi.json.
 * Batas panjang teks tidak ditulis di sini: itu aturan server, dan baris yang melanggar dilaporkan gagal.
 */
export interface GuideColumn {
  /** Nama kolom persis seperti di baris header template. */
  name: string;
  /** Penjelasan isi kolom. */
  meaning: string;
  /** Contoh isi sel, selalu placeholder sintetis (bukan isi kasus nyata). "" berarti boleh kosong. */
  example: string;
  /** true bila sel berisi list JSON. */
  jsonList: boolean;
}

const COPY = messages(
  both({
    title: ["Judul kasus.", "The title of the case."],
    question: ["Pertanyaan hukum yang diajukan ke AI.", "The legal question put to the AI."],
    category: ["Kategori, teks bebas.", "The category, free text."],
    splitTag: [
      "Isi dev, test, atau biarkan kosong. Tag boleh ditentukan setelah impor.",
      "Write dev, test, or leave it empty. The tag can be set after the import.",
    ],
    legalRefs: [
      "List JSON rujukan hukum. Tiap isi boleh teks biasa; rincian terstruktur (jenis, nomor, tahun, pasal) paling mudah dilengkapi di editor kasus setelah impor.",
      "A JSON list of legal references. Each item may be plain text; the structured details (type, number, year, pasal) are easiest to complete in the case editor after the import.",
    ],
    mustContain: ["List JSON frasa yang wajib ada di jawaban.", "A JSON list of phrases that must be in the answer."],
    mustNotContain: [
      "List JSON frasa yang tidak boleh ada di jawaban.",
      "A JSON list of phrases that must not be in the answer.",
    ],
    expectedConclusion: ["Kesimpulan jawaban yang diharapkan, teks.", "The expected conclusion of the answer, text."],
    jsonReason: [
      "Kolom ini dibaca sebagai list JSON. Penulisan yang tidak valid membuat barisnya gagal diimpor dan dilaporkan beserta alasannya di ringkasan hasil.",
      "This column is read as a JSON list. An invalid format makes its row fail to import, and the row is reported with its reason in the result summary.",
    ],
  }),
);

/**
 * Kolom template dalam bahasa akun. Contoh isian (example) adalah data kasus: dibiarkan Indonesia di kedua bahasa,
 * termasuk istilah hukumnya ("Pasal", "Undang-Undang"), karena pengguna menyalinnya ke berkas CSV (PBI-26 AC3, AC4).
 */
export function guideColumns(locale: Locale = getLanguage()): GuideColumn[] {
  const words = text(COPY, locale);
  return [
    { name: "title", meaning: words.title, example: "Contoh judul kasus", jsonList: false },
    { name: "question", meaning: words.question, example: "Contoh pertanyaan hukum?", jsonList: false },
    { name: "category", meaning: words.category, example: "Contoh kategori", jsonList: false },
    { name: "split_tag", meaning: words.splitTag, example: "", jsonList: false },
    {
      name: "legal_refs",
      meaning: words.legalRefs,
      example: '["Pasal 1 Undang-Undang Contoh", "Contoh rujukan kedua"]',
      jsonList: true,
    },
    { name: "must_contain", meaning: words.mustContain, example: '["frasa pertama", "frasa kedua"]', jsonList: true },
    { name: "must_not_contain", meaning: words.mustNotContain, example: '["frasa terlarang"]', jsonList: true },
    { name: "expected_conclusion", meaning: words.expectedConclusion, example: "Contoh kesimpulan", jsonList: false },
  ];
}

export function jsonFormatReason(locale: Locale = getLanguage()): string {
  return text(COPY, locale).jsonReason;
}

/** Tabel dan kalimat Indonesia, untuk pemanggil yang belum memakai fungsi di atas. */
export const GUIDE_COLUMNS: readonly GuideColumn[] = guideColumns("id");
export const JSON_FORMAT_REASON = jsonFormatReason("id");

export function jsonListColumns(locale: Locale = getLanguage()): GuideColumn[] {
  return guideColumns(locale).filter((column) => column.jsonList);
}
