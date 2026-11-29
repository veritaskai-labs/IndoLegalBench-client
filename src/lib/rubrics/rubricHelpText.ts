import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

const HELP = messages(
  both({
    effectiveDate: ["Tanggal versi rubrik ini mulai dipakai untuk penilaian.", "The date this rubric version starts to be used for grading."],
    approvedByName: [
      "Nama orang dari tim legal yang menyetujui versi rubrik ini. Boleh dikosongkan.",
      "The name of the legal team member who approved this rubric version. May be left empty.",
    ],
    approvedAt: [
      "Tanggal versi rubrik ini disetujui. Boleh dikosongkan bila belum ada.",
      "The date this rubric version was approved. May be left empty if there is none yet.",
    ],
    judgePromptQuality: ["Instruksi untuk penilai LLM saat menilai kualitas jawaban.", "The instruction for the LLM judge when it grades answer quality."],
    judgePromptFormat: [
      "Instruksi untuk penilai LLM saat menilai kesesuaian format jawaban.",
      "The instruction for the LLM judge when it grades whether the answer follows the format.",
    ],
    scale: [
      "Beri nama tiap skor. Nama ini tampil di hasil penilaian. Centang Lulus untuk skor yang dianggap lulus.",
      "Name each score. The name shows in the grading results. Tick Pass for the scores that count as passing.",
    ],
    descriptors: [
      "Ciri jawaban yang pantas mendapat skor tiap skor. Nama skor diambil dari Skala nilai.",
      "What an answer looks like when it deserves each score. The score names come from the Score scale.",
    ],
    aspectName: ["Nama singkat aspek yang dinilai.", "A short name for the aspect that is graded."],
    aspectPath: [
      "Deterministik dinilai dengan aturan tetap, LLM judge dinilai oleh model penilai.",
      "Deterministic is graded with fixed rules, LLM judge is graded by the judge model.",
    ],
    aspectWeight: [
      "Bobot aspek ini terhadap skor akhir, berupa angka. Kosongkan bila tanpa bobot.",
      "The weight of this aspect in the final score, as a number. Leave empty for no weight.",
    ],
    aspectDefinition: ["Penjelasan arti aspek ini bagi penilai.", "An explanation of what this aspect means to the judge."],
  }),
);

const PLACEHOLDERS = messages(
  both({
    approvedByName: ["Nama anggota tim legal", "Name of the legal team member"],
    judgePromptQuality: [
      "Contoh: Nilai apakah jawaban menjawab pertanyaan hukum dengan benar dan lengkap.",
      "Example: Judge whether the answer answers the legal question correctly and completely.",
    ],
    judgePromptFormat: [
      "Contoh: Nilai apakah jawaban tersusun runtut dan mudah dibaca.",
      "Example: Judge whether the answer is well ordered and easy to read.",
    ],
    levelLabel: ["Contoh: Sempurna dan Komprehensif", "Example: Perfect and Comprehensive"],
    aspectName: ["Contoh: Kesimpulan", "Example: Conclusion"],
    aspectWeight: ["Contoh: 25", "Example: 25"],
    aspectDefinition: ["Contoh: Ketepatan kesimpulan akhir jawaban.", "Example: The accuracy of the final conclusion of the answer."],
    descriptor: [
      "Contoh: Kesimpulan benar dan didukung dasar hukum yang tepat.",
      "Example: The conclusion is right and supported by the right legal basis.",
    ],
  }),
);

/** Teks bantuan tiap isian dalam bahasa akun. */
export function rubricHelp(locale: Locale = getLanguage()) {
  return text(HELP, locale);
}

/** Contoh isian (placeholder) dalam bahasa akun. */
export function rubricPlaceholder(locale: Locale = getLanguage()) {
  return text(PLACEHOLDERS, locale);
}

/** Tabel Indonesia, untuk pemanggil yang belum memakai fungsi di atas. */
export const RUBRIC_HELP = HELP.id;
export const RUBRIC_PLACEHOLDER = PLACEHOLDERS.id;
