"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MOCK_ENABLED } from "@/lib/mockAuth";
import { isLanguage, type Language } from "./language";
import { saveLanguage } from "./languageApi";
import { createLanguageSaver } from "./languageSaver";
import { getLanguage, setLanguage } from "./languageStore";
import { MESSAGES, type MessageKey } from "./messages";
import { translate, type MessageVars } from "./translate";
import { useLanguage } from "./useLanguage";

export type SaveLanguage = (language: Language) => Promise<unknown>;

export type I18n = {
  language: Language;
  t: (key: MessageKey, vars?: MessageVars) => string;
  /** The user picked a language (the switch). Shown at once, saved on the account. */
  changeLanguage: (language: Language) => void;
  /** The account's language arrived from /me. Shown, remembered, not saved again. */
  applyAccountLanguage: (language: Language) => void;
  /** Grows by one for every choice the account did not take, so the switch can show a message. */
  saveFailures: number;
};

/** Last choice on this browser, only for pages before /me answers (login). The account stays the source. */
export const LANGUAGE_STORAGE_KEY = "ilb.language";

type Actions = Pick<I18n, "changeLanguage" | "applyAccountLanguage" | "saveFailures">;

const NO_ACTIONS: Actions = { changeLanguage: () => {}, applyAccountLanguage: () => {}, saveFailures: 0 };

const I18nContext = createContext<Actions>(NO_ACTIONS);

/** Storage can throw (private mode, blocked cookies); the language still works for this visit. */
function readStored(): Language | null {
  try {
    const value = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStored(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Not remembered on this browser; the account still has it.
  }
}

/** Mock login has no server to save to, so a switch only changes this browser. */
const DEFAULT_SAVE: SaveLanguage = MOCK_ENABLED ? () => Promise.resolve() : (language) => saveLanguage(language);

/**
 * Holds the actions of the language switch. The language itself lives in languageStore, which the formatters
 * read too; this provider keeps the store, localStorage and <html lang> in step, and saves choices through
 * the saver (one request in flight, roll back to what the account holds).
 */
export function I18nProvider({ children, save = DEFAULT_SAVE }: Readonly<{ children: ReactNode; save?: SaveLanguage }>) {
  const language = useLanguage();
  const [saveFailures, setSaveFailures] = useState(0);

  const [saver] = useState(() =>
    createLanguageSaver(
      {
        save,
        apply: (next) => {
          setLanguage(next);
          writeStored(next);
        },
        onFailure: () => setSaveFailures((count) => count + 1),
      },
      getLanguage(),
    ),
  );

  useEffect(() => {
    const stored = readStored();
    if (stored) saver.reset(stored);
  }, [saver]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const applyAccountLanguage = useCallback((next: Language) => {
    // An already-current account preference still supersedes a stale browser cache on mount.
    if (next === getLanguage()) writeStored(next);
    saver.reset(next);
  }, [saver]);

  const actions = useMemo<Actions>(
    () => ({ changeLanguage: saver.choose, applyAccountLanguage, saveFailures }),
    [saver, applyAccountLanguage, saveFailures],
  );

  return <I18nContext.Provider value={actions}>{children}</I18nContext.Provider>;
}

/**
 * Language, t() and the switch actions. Reads the language from the store, so it works without a provider
 * too (component tests); only the actions need the provider.
 */
export function useI18n(): I18n {
  const actions = useContext(I18nContext);
  const language = useLanguage();
  const t = useCallback(
    (key: MessageKey, vars?: MessageVars) => translate(MESSAGES[language], key, vars),
    [language],
  );
  return { ...actions, language, t };
}
