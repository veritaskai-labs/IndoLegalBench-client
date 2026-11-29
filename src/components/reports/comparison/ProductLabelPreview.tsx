import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { previewLabels } from "@/lib/reports/labelPreview";
import type { ProductLabelMode } from "@/types/reports";

/**
 * Pratinjau nama tiap produk terpilih di laporan (SCRUM-367, PBI-15 AC9). Daftarnya dihitung previewLabels;
 * komponen ini hanya menampilkan. Kode diberikan server menurut urutan sesi, dan hasil laporan yang tersimpan
 * tetap yang berlaku.
 */
const COPY = messages(
  both({
    empty: ["Pilih sesi untuk melihat pratinjau label.", "Choose sessions to see the label preview."],
    list: ["Pratinjau label produk", "Product label preview"],
    note: [
      "Kode mengikuti urutan pilihan sesi. Laporan yang tersimpan tetap menjadi acuan.",
      "Codes follow the order in which sessions were chosen. The saved report stays the reference.",
    ],
  }),
);

export function ProductLabelPreview({
  mode,
  productNames,
}: Readonly<{ mode: ProductLabelMode; productNames: readonly string[] }>) {
  const copy = useText(COPY);
  const rows = previewLabels(mode, productNames);
  return (
    <div className="space-y-1 text-sm">
      {rows.length === 0 ? (
        <p className="text-slate-600">{copy.empty}</p>
      ) : (
        <ul aria-label={copy.list} className="space-y-0.5 text-slate-800">
          {rows.map((row, index) => (
            // Index in the key: the same product can be listed twice if two of its sessions are picked.
            <li key={`${index}-${row.productName}`}>
              {row.productName} → {row.label}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-500">
        {copy.note}
      </p>
    </div>
  );
}
