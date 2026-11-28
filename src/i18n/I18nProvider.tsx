"use client";

import { type ReactNode } from "react";
import type { Language } from "./language";
import type { MessageKey } from "./messages";
import type { MessageVars } from "./translate";

export type SaveLanguage = (language: Language) => Promise<unknown>;

export type I18n = {
  language: Language;
  t: (key: MessageKey, vars?: MessageVars) => string;
  changeLanguage: (language: Language) => void;
  applyAccountLanguage: (language: Language) => void;
  saveFailures: number;
};

export const LANGUAGE_STORAGE_KEY = "ilb.language";

export function I18nProvider({ children }: Readonly<{ children: ReactNode; save?: SaveLanguage }>) {
  return <>{children}</>;
}

export function useI18n(): I18n {
  return { language: "en", t: (key) => key, changeLanguage: () => {}, applyAccountLanguage: () => {}, saveFailures: 0 };
}
