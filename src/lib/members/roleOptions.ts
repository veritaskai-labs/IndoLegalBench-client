import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { Role } from "@/types";

const ROLES = messages(both({
  admin: ["Admin", "Admin"],
  contributor: ["Kontributor", "Contributor"],
  viewer: ["Viewer", "Viewer"],
  developer_ai: ["Developer AI", "Developer AI"],
}));

const ORDER: readonly Role[] = ["admin", "contributor", "viewer", "developer_ai"];

/**
 * Peran yang bisa dipilih Admin untuk satu akun (PBI-24 AC1, SCRUM-184): satu daftar untuk pilihan peran,
 * formulir tambah pengguna, dan filter, supaya ketiganya tidak berbeda. Namanya mengikuti bahasa.
 */
export function roleOptions(locale: Locale = getLanguage()): readonly { value: Role; label: string }[] {
  const names = text(ROLES, locale);
  return ORDER.map((value) => ({ value, label: names[value] }));
}
