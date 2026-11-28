import type { Language } from "./language";

export type LanguageSaverPorts = {
  /** Store the choice on the account (PATCH /me/language). Rejects when it was not stored. */
  save: (language: Language) => Promise<unknown>;
  /** Show this language now (store + localStorage). */
  apply: (language: Language) => void;
  /** The latest choice could not be stored and the screen went back to the saved language. */
  onFailure: () => void;
};

export type LanguageSaver = {
  /** The account's language is known (from /me): nothing to save. */
  reset: (language: Language) => void;
  /** The user picked a language: show it at once, store it on the account. */
  choose: (language: Language) => void;
  /** Resolves when nothing is being saved any more (for tests and callers that need to wait). */
  idle: () => Promise<void>;
};

export function createLanguageSaver(_ports: LanguageSaverPorts, _initial: Language): LanguageSaver {
  return { reset: () => {}, choose: () => {}, idle: () => Promise.resolve() };
}
