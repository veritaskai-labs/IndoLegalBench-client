"use client";

import { useEffect, useRef } from "react";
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
 * Tells the user when a choice could not be saved (the screen has already gone back to the saved language).
 * It lives in the layout, outside any page, so it reports once whatever page is open.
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
