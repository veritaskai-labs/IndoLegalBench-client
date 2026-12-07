import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { I18nProvider, type SaveLanguage } from "@/i18n/I18nProvider";

export function renderWithLanguageSwitch(children: ReactNode, save: SaveLanguage = async () => {}) {
  return render(<I18nProvider save={save}><LanguageSwitch />{children}</I18nProvider>);
}
