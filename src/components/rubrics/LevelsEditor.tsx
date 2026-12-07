"use client";

import type { DraftLevel } from "@/lib/rubrics/rubricDraft";
import { passingSummary } from "@/lib/rubrics/rubricFormCheck";
import { rubricHelp, rubricPlaceholder } from "@/lib/rubrics/rubricHelpText";
import { RequiredMark, RubricField } from "./RubricField";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

/**
 * Skala nilai 0 sampai 5 sebagai satu tabel (SCRUM-375 B2): skor, label, dan centang Lulus di baris
 * yang sama, satu catatan untuk seluruh tabel, dan ringkasan ambang lulus di bawahnya. Penanda lulus
 * tetap data, bukan aturan tetap (default lulus 4 dan 5 dari jawaban klien).
 */
const COPY = messages(
  both({
    caption: ["Skala nilai", "Score scale"],
    score: ["Skor", "Score"],
    label: ["Label skor", "Score label"],
    pass: ["Lulus", "Pass"],
    labelOf: ["Label skor {score}", "Label of score {score}"],
    passOf: ["Lulus skor {score}", "Pass score {score}"],
  }),
);

export function LevelsEditor({
  levels,
  errorFor,
  onChange,
}: Readonly<{
  levels: DraftLevel[];
  errorFor: (path: string) => string | null;
  onChange: (score: number, patch: Partial<Omit<DraftLevel, "score">>) => void;
}>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const hints = rubricPlaceholder(locale);
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-muted">{rubricHelp(locale).scale}</p>
      <div className="overflow-hidden rounded-control border border-line">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{copy.caption}</caption>
          <thead className="bg-surface text-left text-[13px] text-ink-soft">
            <tr>
              <th scope="col" className="w-14 px-3 py-2 font-medium">
                {copy.score}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                {copy.label}
                <RequiredMark />
              </th>
              <th scope="col" className="w-24 px-3 py-2 font-medium">
                {copy.pass}
              </th>
            </tr>
          </thead>
          <tbody>
            {levels.map((level, index) => (
              <tr key={level.score}>
                <td className="border-t border-line-soft px-3 py-2 align-top">
                  <span className="mt-1 inline-flex size-7 items-center justify-center rounded-tag bg-surface text-[13px] font-medium text-ink">
                    {level.score}
                  </span>
                </td>
                <td className="border-t border-line-soft px-3 py-2 align-top">
                  <RubricField
                    label={fill(copy.labelOf, { score: level.score })}
                    hideLabel
                    required
                    path={`levels[${index}].label`}
                    value={level.label}
                    placeholder={index === 0 ? hints.levelLabel : undefined}
                    onChange={(label) => onChange(level.score, { label })}
                    error={errorFor(`levels[${index}].label`)}
                  />
                </td>
                <td className="border-t border-line-soft px-3 py-2 align-top">
                  <label className="mt-1 flex h-9 cursor-pointer items-center gap-2 text-[13px] text-ink">
                    <input
                      type="checkbox"
                      checked={level.isPassing}
                      onChange={(event) => onChange(level.score, { isPassing: event.target.checked })}
                      aria-label={fill(copy.passOf, { score: level.score })}
                      className="size-4 accent-ink"
                    />
                    {level.isPassing && <span aria-hidden="true">{copy.pass}</span>}
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="rounded-control bg-surface px-3 py-2 text-[13px] text-ink-soft">{passingSummary(levels, locale)}</p>
    </div>
  );
}
