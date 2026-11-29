import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import type { ProductLabelMapping } from "@/types/reports";

const COPY = messages(
  both({
    caption: ["Pemetaan kode produk", "Product code mapping"],
    note: [
      "Daftar ini hanya terlihat oleh Admin dan tidak ikut PDF dan publikasi.",
      "Only Admins can see this list, and it is not part of the PDF or the publication.",
    ],
    code: ["Kode", "Code"],
    realName: ["Nama asli", "Real name"],
    unavailable: ["Produk tidak tersedia", "Product not available"],
  }),
);

const CELL = "px-3 py-2 text-left";

/**
 * Panel pemetaan kode ke nama asli di detail laporan berlabel kode (SCRUM-367, PBI-15 AC9). Server hanya mengirim
 * pemetaan ke Admin dan hanya untuk laporan mode kode; selain itu nilainya kosong dan panel tidak tampil. Panel ini
 * sengaja di luar ReportDocument, jadi tidak ikut PDF (dibuat server) dan tidak ikut halaman publikasi.
 */
export function ProductMappingPanel({
  mapping,
}: Readonly<{ mapping?: readonly ProductLabelMapping[] | null }>) {
  const copy = useText(COPY);
  if (!mapping || mapping.length === 0) return null;
  return (
    <section aria-labelledby="product-mapping-title" className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
      <h2 id="product-mapping-title" className="text-base font-semibold text-slate-900">
        {copy.caption}
      </h2>
      <p className="text-sm text-slate-600">{copy.note}</p>
      <table className="w-full max-w-md border-separate border-spacing-0 text-sm text-slate-800">
        <caption className="sr-only">{copy.caption}</caption>
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th scope="col" className={CELL}>
              {copy.code}
            </th>
            <th scope="col" className={CELL}>
              {copy.realName}
            </th>
          </tr>
        </thead>
        <tbody>
          {mapping.map((row) => (
            <tr key={row.label} className="border-t border-slate-100">
              <td className={CELL}>{row.label}</td>
              <td className={CELL}>{row.real_name ?? copy.unavailable}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
