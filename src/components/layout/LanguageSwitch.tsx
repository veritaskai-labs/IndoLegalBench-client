"use client";

import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES, type Language } from "@/i18n/language";

/** Each language in its own name, not translated: a reader of either language must find theirs. */
const OWN_NAME: Readonly<Record<Language, string>> = { en: "English", id: "Bahasa Indonesia" };

/** EN | ID in the top bar (PBI-26 AC1). Compact, because the bar already fills a 375 px phone. */
export function LanguageSwitch() {
  const { language, changeLanguage, t } = useI18n();

  return (
    // A native fieldset carries the group role itself (Sonar S6819); the label stays an aria-label because a
    // legend would add visible text to a bar that has no room for it.
    <fieldset
      aria-label={t("language.label")}
      className="m-0 inline-flex h-8 min-w-0 shrink-0 items-center rounded-control border border-line-soft p-0.5 text-xs font-semibold"
    >
      {LANGUAGES.map((option) => {
        const active = option === language;
        return (
          <button
            key={option}
            type="button"
            lang={option}
            aria-label={OWN_NAME[option]}
            title={OWN_NAME[option]}
            aria-pressed={active}
            onClick={() => changeLanguage(option)}
            className={`h-full rounded-[calc(var(--radius-control)-2px)] px-2 transition-colors ${
              active ? "bg-ink text-paper" : "text-ink-soft hover:bg-surface hover:text-ink"
            }`}
          >
            {option.toUpperCase()}
          </button>
        );
      })}
    </fieldset>
  );
}
