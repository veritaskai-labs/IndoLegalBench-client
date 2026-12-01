"use client";

import { useId } from "react";

import { Button } from "@/components/ui";
import type { DraftAspect, DraftLevel } from "@/lib/rubrics/rubricDraft";
import { aspectSectionId, graderPathLabel } from "@/lib/rubrics/rubricFormCheck";
import { rubricHelp, rubricPlaceholder } from "@/lib/rubrics/rubricHelpText";
import type { GraderPath } from "@/types/rubric";
import { FormCard } from "@/components/ui/FormCard";
import { describedBy, FIELD_CLASS, FieldHint, FieldLabel, RubricField } from "./RubricField";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";

/** Satu baris deskripsi (B3): skor dan namanya dari Skala nilai di kiri, isian di kanan. */
const COPY = messages(
  both({
    score: ["Skor {score}", "Score {score}"],
    descriptor: ["Deskripsi aspek {n} skor {score}", "Description of aspect {n} for score {score}"],
    aspect: ["Aspek {n}", "Aspect {n}"],
    remove: ["Hapus aspek {n}", "Delete aspect {n}"],
    name: ["Nama aspek {n}", "Aspect {n} name"],
    path: ["Jalur aspek {n}", "Aspect {n} path"],
    weight: ["Bobot aspek {n}", "Aspect {n} weight"],
    definition: ["Definisi aspek {n}", "Aspect {n} definition"],
    perScore: ["Deskripsi per skor", "Description per score"],
  }),
);

const GRADER_PATHS = ["deterministic", "llm"] as const;

function DescriptorRow({
  aspectNumber,
  level,
  value,
  placeholder,
  onChange,
}: Readonly<{ aspectNumber: number; level: DraftLevel; value: string; placeholder?: string; onChange: (text: string) => void }>) {
  const copy = useText(COPY);
  const id = useId();
  const nameId = `${id}-nama`;
  const hasName = level.label.trim() !== "";
  return (
    <div className="grid gap-2 sm:grid-cols-[140px_1fr] sm:gap-4">
      <div aria-hidden="true">
        <p className="text-sm font-medium text-ink">{fill(copy.score, { score: level.score })}</p>
        {hasName && <p className="text-xs leading-4 text-muted">{level.label}</p>}
      </div>
      {/* Nama skor dibaca sebagai deskripsi isian lewat elemen sr-only, karena kolom kiri aria-hidden. */}
      {hasName && (
        <span id={nameId} className="sr-only">
          {level.label}
        </span>
      )}
      <div>
        <label htmlFor={id} className="sr-only">{fill(copy.descriptor, { n: aspectNumber, score: level.score })}</label>
        <textarea
          id={id}
          rows={2}
          value={value}
          placeholder={placeholder}
          aria-describedby={hasName ? nameId : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD_CLASS} min-h-[56px] py-2`}
        />
      </div>
    </div>
  );
}

/**
 * Satu aspek rubrik sebagai bagian form (SCRUM-375 B): nama dan jalur berdampingan, bobot, definisi,
 * lalu deskripsi per skor dengan nama skornya di samping (B3) dan satu catatan untuk keenamnya.
 */
export function AspectEditor({
  aspect,
  index,
  levels,
  canRemove,
  errorFor,
  onChange,
  onDescriptor,
  onRemove,
}: Readonly<{
  aspect: DraftAspect;
  /** Posisi 0-based; label memakai nomor 1-based, path galat 0-based seperti server. */
  index: number;
  levels: DraftLevel[];
  canRemove: boolean;
  errorFor: (path: string) => string | null;
  onChange: (patch: Partial<Omit<DraftAspect, "id" | "descriptors">>) => void;
  onDescriptor: (score: number, text: string) => void;
  onRemove: () => void;
}>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const help = rubricHelp(locale);
  const hints = rubricPlaceholder(locale);
  const number = index + 1;
  const path = `aspects[${index}]`;
  const selectId = useId();
  const pathError = errorFor(`${path}.grader_path`);

  return (
    <FormCard
      id={aspectSectionId(index)}
      title={fill(copy.aspect, { n: number })}
      action={
        <Button variant="ghost" size="sm" onClick={onRemove} disabled={!canRemove}>
          {fill(copy.remove, { n: number })}
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <RubricField
          label={fill(copy.name, { n: number })}
          required
          path={`${path}.name`}
          hint={help.aspectName}
          placeholder={hints.aspectName}
          value={aspect.name}
          onChange={(name) => onChange({ name })}
          error={errorFor(`${path}.name`)}
        />
        <div>
          <FieldLabel htmlFor={selectId} required>
            {fill(copy.path, { n: number })}
          </FieldLabel>
          <FieldHint id={`${selectId}-hint`}>{help.aspectPath}</FieldHint>
          <select
            id={selectId}
            value={aspect.graderPath}
            data-path={`${path}.grader_path`}
            onChange={(event) => onChange({ graderPath: event.target.value as GraderPath })}
            aria-required="true"
            aria-invalid={pathError ? true : undefined}
            aria-describedby={describedBy(`${selectId}-hint`, pathError && `${selectId}-error`)}
            className={`${FIELD_CLASS} mt-1 h-11 sm:h-9`}
          >
            {GRADER_PATHS.map((value) => (
              <option key={value} value={value}>
                {graderPathLabel(value, locale)}
              </option>
            ))}
          </select>
          {pathError && (
            <p id={`${selectId}-error`} className="mt-1 text-xs leading-4 text-danger">
              {pathError}
            </p>
          )}
        </div>
        <RubricField
          label={fill(copy.weight, { n: number })}
          type="number"
          path={`${path}.weight`}
          hint={help.aspectWeight}
          placeholder={hints.aspectWeight}
          value={aspect.weight}
          onChange={(weight) => onChange({ weight })}
          error={errorFor(`${path}.weight`)}
        />
      </div>
      <RubricField
        label={fill(copy.definition, { n: number })}
        multiline
        required
        path={`${path}.definition`}
        hint={help.aspectDefinition}
        placeholder={hints.aspectDefinition}
        value={aspect.definition}
        onChange={(definition) => onChange({ definition })}
        error={errorFor(`${path}.definition`)}
      />
      <div className="space-y-3 pt-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">{copy.perScore}</h3>
          <p className="text-xs leading-4 text-muted">{help.descriptors}</p>
        </div>
        {levels.map((level, levelIndex) => (
          <DescriptorRow
            key={level.score}
            aspectNumber={number}
            level={level}
            value={aspect.descriptors[level.score] ?? ""}
            placeholder={levelIndex === 0 ? hints.descriptor : undefined}
            onChange={(text) => onDescriptor(level.score, text)}
          />
        ))}
      </div>
    </FormCard>
  );
}
