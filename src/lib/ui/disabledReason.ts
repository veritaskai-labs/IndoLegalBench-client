import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";

/** Satu syarat isian: nama yang ditampilkan ke pengguna dan apakah sudah terpenuhi. */
export type Requirement = readonly [label: string, met: boolean];

const COPY = messages(both({
  lead: ["Lengkapi dulu: {items}.", "Fill these in first: {items}."],
  pair: ["dan", "and"],
  last: ["dan", "and"],
}));

/** Kalimat alasan tombol mati dari syarat yang belum terpenuhi, atau null bila semuanya terpenuhi. */
export function missingRequirementsText(
  requirements: readonly Requirement[],
  locale: Locale = getLanguage(),
): string | null {
  const missing = requirements.filter(([, met]) => !met).map(([label]) => label);
  if (missing.length === 0) return null;
  const copy = text(COPY, locale);
  return copy.lead.replace("{items}", joinList(missing, copy.pair, copy.last));
}

function joinList(items: readonly string[], pair: string, last: string): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} ${pair} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, ${last} ${items.at(-1)}`;
}
