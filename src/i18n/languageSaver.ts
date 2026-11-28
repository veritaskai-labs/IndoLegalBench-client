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

/**
 * Optimistic language switch that keeps screen and account the same (PBI-26 AC7).
 *
 * Only one request is in flight. Later clicks change `wanted` and bump `version`; when the open request ends,
 * the loop sends `wanted` if it still differs from what the account holds. So the server never gets two
 * choices out of order. A failure rolls back only when no newer click came after it, and it rolls back to
 * `saved` (what the account holds), not to the previous click.
 */
export function createLanguageSaver(ports: LanguageSaverPorts, initial: Language): LanguageSaver {
  let saved = initial;
  let wanted = initial;
  let version = 0;
  let running: Promise<void> | null = null;

  async function run(): Promise<void> {
    while (wanted !== saved) {
      const target = wanted;
      const sentAt = version;
      try {
        await ports.save(target);
        saved = target;
      } catch {
        if (sentAt === version) {
          wanted = saved;
          ports.apply(saved);
          ports.onFailure();
        }
      }
    }
  }

  function start(): void {
    running ??= run().finally(() => {
      running = null;
    });
  }

  return {
    reset(language) {
      // A choice is being saved: its answer decides what the account holds, so a late /me must not undo it.
      if (running) return;
      saved = language;
      if (wanted === language) return;
      wanted = language;
      ports.apply(language);
    },
    choose(language) {
      if (language === wanted) return;
      wanted = language;
      version += 1;
      ports.apply(language);
      start();
    },
    idle: () => running ?? Promise.resolve(),
  };
}
