import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { previewLabels } from "@/lib/reports/labelPreview";
import type { ProductLabelMode } from "@/types/reports";

/**
 * Pratinjau nama tiap produk terpilih di laporan (SCRUM-367, PBI-15 AC9). Daftarnya dihitung previewLabels;
 * komponen ini hanya menampilkan. Kode diberikan server menurut urutan sesi, dan hasil laporan yang tersimpan
 * tetap yang berlaku. Daftarnya berganti pelan saat label diganti, supaya terlihat pilihannya berpengaruh.
 */
const COPY = messages(
  both({
    title: ["Pratinjau label", "Label preview"],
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
    <div className="mt-4 border-t border-line-soft pt-3 text-[13px] leading-5">
      <p className="font-semibold text-ink">{copy.title}</p>
      {rows.length === 0 ? (
        <p className="mt-1.5 text-muted">{copy.empty}</p>
      ) : (
        <ul key={mode} aria-label={copy.list} className="mt-1.5 animate-fade-in space-y-0.5 text-ink motion-reduce:animate-none">
          {rows.map((row, index) => (
            // Index in the key: the same product can be listed twice if two of its sessions are picked.
            <li key={`${index}-${row.productName}`}>
              {row.productName} → {row.label}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs leading-4 text-muted">{copy.note}</p>
    </div>
  );
}
