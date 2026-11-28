"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "./I18nProvider";

/** Once /me answers, show the account's language (PBI-26 AC7: the same on every device). Renders nothing. */
export function AccountLanguageSync() {
  const auth = useAuth();
  const { applyAccountLanguage } = useI18n();
  const accountLanguage = auth.status === "authenticated" ? auth.user.language : null;

  useEffect(() => {
    if (accountLanguage !== null) applyAccountLanguage(accountLanguage);
  }, [accountLanguage, applyAccountLanguage]);

  return null;
}

/**
 * Tells the user when a choice could not be saved. It must sit above LanguageBoundary: the roll back changes the
 * language, which remounts everything inside the boundary, and a watcher there would forget the failure.
 */
export function LanguageSaveFailureToast() {
  const { saveFailures, t } = useI18n();
  const { showToast } = useToast();
  const seen = useRef(saveFailures);

  useEffect(() => {
    if (saveFailures === seen.current) return;
    seen.current = saveFailures;
    showToast(t("language.saveFailed"));
  }, [saveFailures, showToast, t]);

  return null;
}

/**
 * Remounts its children when the language changes, so every plain formatter call (formatWib, formatScore, ...)
 * renders again in the new language without each of them subscribing. Cost: unsaved form input inside is lost
 * on a switch, and the pages fetch their data again once.
 */
export function LanguageBoundary({ children }: Readonly<{ children: ReactNode }>) {
  const { language } = useI18n();
  return <Fragment key={language}>{children}</Fragment>;
}
