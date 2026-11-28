import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

/**
 * Teks bantuan editor kasus (SCRUM-109, AC6).
 *
 * TODO(SA-1): draf dari aturan SCRUM-103. Ganti dengan teks final dari SA
 * begitu ada; komponen cukup membaca konstanta ini.
 */
const CASE_HELP_TEXT = messages(both({
  identity: ["Identitas membuat kasus mudah dicari dan dirujuk di laporan.", "The identity makes a case easy to find and cite in a report."],
  caseCode: ["Kode unik kasus. Huruf, angka, titik, garis bawah, atau tanda hubung.", "Unique case code. Letters, numbers, dots, underscores, or hyphens."],
  title: ["Ringkasan singkat persoalan hukumnya.", "A short summary of the legal issue."],
  category: ["Opsional. Bidang hukum, misalnya ketenagakerjaan.", "Optional. The area of law, for example employment."],
  question: ["Pertanyaan persis seperti yang akan dikirim ke produk AI.", "The question exactly as it will be sent to the AI product."],
  legalRefs: ["Dasar hukum jawaban yang benar. Minimal satu rujukan. Pilih seberapa dalam: nama peraturan saja, sampai pasal, atau sampai pasal dan angka. Teks Bebas hanya untuk rujukan yang tidak bisa ditulis terstruktur.", "The legal basis of the correct answer. At least one reference. Choose how far it goes: the regulation name only, down to the Pasal, or down to the Pasal and Angka. Free text is only for a reference that cannot be written in a structured form."],
  answerCriteria: ["Dipakai untuk menilai jawaban. Isi minimal satu: frasa wajib, frasa terlarang, atau kesimpulan.", "Used to score the answer. Fill in at least one: a required phrase, a forbidden phrase, or a conclusion."],
  refForm: ["Pilih seberapa dalam rujukan ini menunjuk peraturan.", "Choose how far this reference points into the regulation."],
  regulationType: ["Pilih jenis yang spesifik kalau ada, misalnya Peraturan Menteri Keuangan, bukan jenis umum seperti Permen.", "Choose a specific type when one exists, for example Peraturan Menteri Keuangan, not a general type such as Permen."],
  number: ["Nomor peraturan persis seperti di judulnya. Boleh memakai huruf dan angka.", "The regulation number exactly as it appears in the title. Letters and numbers are allowed."],
  year: ["Tahun peraturan diundangkan.", "The year the regulation was enacted."],
  about: ["Judul peraturan setelah kata \"tentang\".", "The regulation title after the word \"tentang\"."],
  pasal: ["Nomor pasal, angka biasa atau Romawi, misalnya 156 atau II.", "The Pasal number, ordinary or Roman numerals, for example 156 or II."],
  angka: ["Nomor angka di dalam pasal, angka biasa atau Romawi, misalnya 5 atau IV.", "The Angka number inside the Pasal, ordinary or Roman numerals, for example 5 or IV."],
  ayat: ["Ayat di dalam pasal.", "The Ayat inside the Pasal."],
  huruf: ["Huruf di dalam ayat.", "The Huruf inside the Ayat."],
  freeText: ["Untuk rujukan yang tidak bisa ditulis terstruktur. Disimpan apa adanya.", "For a reference that cannot be written in a structured form. Stored as typed."],
  mustContain: ["Frasa yang wajib ada di jawaban yang benar. Satu frasa per baris.", "Phrases that must appear in a correct answer. One phrase per line."],
  mustNotContain: ["Frasa yang menandakan jawaban salah bila muncul. Satu frasa per baris.", "Phrases that mark an answer as wrong if they appear. One phrase per line."],
  expectedConclusion: ["Kesimpulan hukum yang seharusnya dicapai jawaban.", "The legal conclusion the answer should reach."],
  splitTag: ["Tag menentukan metodologi dataset (pembagian data dev dan test), bukan tingkat kesulitan kasus.", "The tag sets the dataset methodology (how data is split between dev and test), not how hard the case is."],
}));

/** Indonesian help text. Existing imports keep reading this. */
export const CASE_HELP = CASE_HELP_TEXT.id;

export function caseHelp(locale: Locale = getLanguage()) {
  return text(CASE_HELP_TEXT, locale);
}

/**
 * Contoh isian yang tampil di kolom kosong (SCRUM-131, masukan UAT #4).
 * Hanya contoh bentuk isian, bukan materi uji.
 */
const CASE_PLACEHOLDER_TEXT = messages(both({
  caseCode: ["PHK-001", "PHK-001"],
  title: ["PHK sepihak tanpa pesangon", "Unilateral dismissal without severance"],
  category: ["Ketenagakerjaan", "Employment"],
  question: ["Apakah perusahaan wajib membayar pesangon jika …?", "Must the company pay severance if …?"],
  regulationType: ["Ketik untuk mencari, misalnya UU", "Type to search, for example UU"],
  number: ["13", "13"],
  year: ["2003", "2003"],
  about: ["Ketenagakerjaan", "Employment"],
  pasal: ["156", "156"],
  angka: ["5", "5"],
  ayat: ["1", "1"],
  huruf: ["a", "a"],
  freeText: ["Tulis rujukan persis seperti aslinya", "Write the reference exactly as it appears"],
  mustContain: ["pesangon", "severance"],
  mustNotContain: ["tidak berhak atas pesangon", "not entitled to severance"],
  expectedConclusion: ["Pekerja berhak atas pesangon.", "The worker is entitled to severance."],
}));

/** Indonesian placeholders. Existing imports keep reading this. */
export const CASE_PLACEHOLDER = CASE_PLACEHOLDER_TEXT.id;

export function casePlaceholder(locale: Locale = getLanguage()) {
  return text(CASE_PLACEHOLDER_TEXT, locale);
}
