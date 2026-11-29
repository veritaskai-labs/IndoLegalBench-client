import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { guideColumns } from "@/lib/cases/importGuide";
import { JsonFormatBadge } from "./JsonFormatBadge";

const CODE = "rounded bg-slate-100 px-1 font-mono text-xs text-slate-800";

const COPY = messages(
  both({
    summary: ["Panduan menyiapkan CSV di Google Sheets", "Guide to preparing the CSV in Google Sheets"],
    step1Before: ["Unduh template, lalu di Google Sheets buka ", "Download the template, then in Google Sheets open "],
    step1Menu: ["File > Impor > Unggah", "File > Import > Upload"],
    step1After: [" dan pilih berkas template itu.", " and choose the template file."],
    step2: [
      "Jangan mengubah baris pertama (nama dan urutan kolom). Satu baris berisi satu kasus, maksimal 500 baris kasus per berkas; pecah sheet yang lebih besar menjadi beberapa berkas.",
      "Do not change the first row (the column names and their order). One row holds one case, at most 500 case rows per file; split a bigger sheet into several files.",
    ],
    step3: [
      "Field boleh dikosongkan. Kasus masuk sebagai draf dan dilengkapi di editor sebelum diajukan review oleh dua reviewer.",
      "Fields may be left empty. Cases come in as drafts and are completed in the editor before they are submitted for review by two reviewers.",
    ],
    step4Before: ["Kolom list ditulis sebagai list JSON dalam satu sel, misalnya ", "List columns are written as a JSON list in one cell, for example "],
    step4After: [
      ". Tulis apa adanya; tanda kutip di dalamnya diurus Google Sheets saat diunduh.",
      ". Write it as it is; Google Sheets takes care of the quotes inside it when you download.",
    ],
    step5Before: ["Unduh dengan ", "Download with "],
    step5Menu: ["File > Download > Comma Separated Values (.csv)", "File > Download > Comma Separated Values (.csv)"],
    step5After: [
      ". Google Sheets memakai UTF-8 dan pemisah koma. Jangan membuka lalu menyimpan ulang berkas di Excel; bila terpaksa, pilih format CSV UTF-8.",
      ". Google Sheets uses UTF-8 and a comma separator. Do not open and save the file again in Excel; if you have to, choose the CSV UTF-8 format.",
    ],
    step6: [
      "Kode kasus tidak perlu diisi, sistem membuat kode baru. Baris yang sama dengan kasus yang sudah ada (judul dan pertanyaan sama) dilewati, jadi mengunggah ulang berkas yang sama aman.",
      "The case code does not need to be filled in; the system makes a new one. A row that equals an existing case (same title and question) is skipped, so uploading the same file again is safe.",
    ],
    table: ["Kolom template CSV", "CSV template columns"],
    column: ["Kolom", "Column"],
    meaning: ["Isi", "Meaning"],
    example: ["Contoh", "Example"],
    empty: ["(kosong)", "(empty)"],
  }),
);

/**
 * Panduan menyiapkan CSV impor kasus di Google Sheets (PBI-4 AC5). Contoh selalu placeholder (L1) dan tetap
 * Indonesia di kedua bahasa, karena itu data kasus yang disalin ke CSV (PBI-26 AC3, AC4).
 */
export function ImportGuide() {
  const copy = useText(COPY);
  const locale = useLocale();
  return (
    <details className="rounded-lg border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">{copy.summary}</summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
        <li>
          {copy.step1Before}
          <strong>{copy.step1Menu}</strong>
          {copy.step1After}
        </li>
        <li>{copy.step2}</li>
        <li>{copy.step3}</li>
        <li>
          {copy.step4Before}
          <code className={CODE}>[&quot;frasa pertama&quot;, &quot;frasa kedua&quot;]</code>
          {copy.step4After}
        </li>
        <li>
          {copy.step5Before}
          <strong>{copy.step5Menu}</strong>
          {copy.step5After}
        </li>
        <li>{copy.step6}</li>
      </ol>
      <div className="mt-4 overflow-x-auto">
        <table aria-label={copy.table} className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th scope="col" className="py-2 pr-4">{copy.column}</th>
              <th scope="col" className="py-2 pr-4">{copy.meaning}</th>
              <th scope="col" className="py-2">{copy.example}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top text-slate-700">
            {guideColumns(locale).map((column) => (
              <tr key={column.name}>
                <td className="py-2 pr-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className={CODE}>{column.name}</code>
                    {column.jsonList && <JsonFormatBadge />}
                  </div>
                </td>
                <td className="min-w-48 py-2 pr-4">{column.meaning}</td>
                <td className="whitespace-nowrap py-2 font-mono text-xs">
                  {column.example === "" ? <span className="font-sans italic text-slate-400">{copy.empty}</span> : column.example}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
