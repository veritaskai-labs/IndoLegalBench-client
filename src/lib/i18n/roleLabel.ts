import { getLanguage } from "@/i18n/languageStore";
import type { Role } from "@/types";

import { both, messages, text, type Locale } from "./locale";

const COPY = messages(
  both({
    contributor: ["Kontributor", "Contributor"],
    admin: ["Admin", "Admin"],
    viewer: ["Pembaca", "Viewer"],
    developer_ai: ["Developer AI", "Developer AI"],
  }),
);

/** Nama peran dalam bahasa akun. ROLE_LABEL di types tetap nama Indonesia untuk pemanggil lama. */
export function roleLabel(role: Role, locale: Locale = getLanguage()): string {
  return text(COPY, locale)[role];
}
