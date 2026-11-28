"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { hasUnsavedWork } from "@/hooks/unsavedWork";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES, type Language } from "@/i18n/language";

/** Each language in its own name, not translated: a reader of either language must find theirs. */
const OWN_NAME: Readonly<Record<Language, string>> = { en: "English", id: "Bahasa Indonesia" };

/**
 * EN | ID in the top bar (PBI-26 AC1). Compact, because the bar already fills a 375 px phone. A switch remounts
 * the pages, so with unsaved work on screen it asks first instead of throwing the work away.
 */
export function LanguageSwitch() {
  const { language, changeLanguage, t } = useI18n();
  const [pending, setPending] = useState<Language | null>(null);

  function pick(option: Language) {
    if (option === language) return;
    if (hasUnsavedWork()) setPending(option);
    else changeLanguage(option);
  }

  return (
    <>
      {/* A native fieldset carries the group role itself (Sonar S6819); the label stays an aria-label because a
          legend would add visible text to a bar that has no room for it. */}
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
              onClick={() => pick(option)}
              className={`h-full rounded-[calc(var(--radius-control)-2px)] px-2 transition-colors ${
                active ? "bg-ink text-paper" : "text-ink-soft hover:bg-surface hover:text-ink"
              }`}
            >
              {option.toUpperCase()}
            </button>
          );
        })}
      </fieldset>
      {pending !== null && (
        <ConfirmDialog
          title={t("language.unsavedTitle")}
          confirmLabel={t("language.unsavedConfirm")}
          busyLabel={t("language.unsavedConfirm")}
          dismissLabel={t("language.keepEditing")}
          destructive
          onConfirm={async () => changeLanguage(pending)}
          // Never shown: the switch itself cannot fail here. A failed save comes later, as the toast.
          errorMessage={String}
          onDone={() => setPending(null)}
          onClose={() => setPending(null)}
        >
          <p>{t("language.unsavedBody")}</p>
        </ConfirmDialog>
      )}
    </>
  );
}
