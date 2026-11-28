"use client";

import { createContext, useContext, type ReactNode } from "react";
import { text, type Locale } from "./locale";
import { useLanguage } from "@/i18n/useLanguage";

const LocaleContext = createContext<Locale | null>(null);

/** Override the language for an isolated component tree. */
export function LocaleProvider({
  locale,
  children,
}: Readonly<{ locale: Locale; children: ReactNode }>) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** Prefer a subtree override when provided. Otherwise follow the account language store. */
export function useLocale(): Locale {
  const language = useLanguage();
  return useContext(LocaleContext) ?? language;
}

/** The catalog entry for the language on screen. */
export function useText<T>(copy: Record<Locale, T>): T {
  return text(copy, useLocale());
}
