"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_LANGUAGE, type Language } from "./language";
import { getLanguage, subscribeLanguage } from "./languageStore";

/**
 * The current language, and a re-render whenever it changes (SCRUM-356).
 *
 * Every protected page subscribes directly or through a locale hook (src/i18n/pageSubscription.test.ts checks it): when a page re-renders,
 * everything inside it re-renders too and keeps its state, so plain formatter calls (formatWib, formatScore, ...)
 * show the new language and no input is lost. A child behind React.memo, or a useMemo that caches formatted text,
 * needs the returned language as a prop or dependency. The server snapshot is English, like the server HTML.
 */
export function useLanguage(): Language {
  return useSyncExternalStore(subscribeLanguage, getLanguage, () => DEFAULT_LANGUAGE);
}
