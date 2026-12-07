"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { actorOptionLabel } from "@/lib/audit/actorLabel";
import type { AuditActor } from "@/lib/audit/auditApi";
import { ENTITY_TYPES, entityLabel } from "@/lib/audit/entityLabels";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import type { AuditEntityType, AuditFilter } from "@/types/audit";

const COPY = messages(both({
  from: ["Dari tanggal", "From date"],
  to: ["Sampai tanggal", "To date"],
  entity: ["Jenis data", "Data type"],
  allTypes: ["Semua jenis", "All types"],
  actor: ["Pelaku", "Actor"],
  allUsers: ["Semua pengguna", "All users"],
  caseCode: ["Kode kasus", "Case code"],
  caseCodeExample: ["mis. UAT-PHK-001", "e.g. UAT-PHK-001"],
}));

type Props = {
  value: AuditFilter;
  actors: AuditActor[];
  /** Batas dari aturan 90 hari (AC7). */
  minDate: string;
  maxDate: string;
  onChange: (next: AuditFilter) => void;
};

const FIELD =
  "rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink " +
  "focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";
// pr-9 leaves room for the icon, which sits as far from the right edge as the text is from the left (SCRUM-391).
const SELECT = `${FIELD} w-full appearance-none pr-9`;

// The browser's own picker button stays, invisible, over the design's calendar icon, so a click there still
// opens the picker. shortcut: Firefox draws its own button that cannot be hidden, upgrade with a custom picker.
const DATE_FIELD =
  `${FIELD} relative w-full pr-9 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-y-0 [&::-webkit-calendar-picker-indicator]:right-0 ` +
  "[&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-9 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0";
const FIELD_ICON = "pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink";

export function AuditFilterBar({ value, actors, minDate, maxDate, onChange }: Readonly<Props>) {
  const copy = useText(COPY);
  const locale = useLocale();
  // Kode kasus baru dicari saat Enter atau keluar dari kolom, bukan per ketikan.
  const [caseCode, setCaseCode] = useState(value.case_code ?? "");

  function patch(next: Partial<AuditFilter>) {
    onChange({ ...value, ...next });
  }

  function commitCaseCode() {
    const next = caseCode.trim() || undefined;
    if (next !== value.case_code) patch({ case_code: next });
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="audit-from" className="text-xs font-medium text-slate-600">
          {copy.from}
        </label>
        <span className="relative block">
          <input
            id="audit-from"
            type="date"
            className={DATE_FIELD}
            value={value.from}
            min={minDate}
            max={maxDate}
            onChange={(e) => patch({ from: e.target.value })}
          />
          <Icon name="kalender" className={FIELD_ICON} />
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="audit-to" className="text-xs font-medium text-slate-600">
          {copy.to}
        </label>
        <span className="relative block">
          <input
            id="audit-to"
            type="date"
            className={DATE_FIELD}
            value={value.to}
            min={minDate}
            max={maxDate}
            onChange={(e) => patch({ to: e.target.value })}
          />
          <Icon name="kalender" className={FIELD_ICON} />
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="audit-entity" className="text-xs font-medium text-slate-600">
          {copy.entity}
        </label>
        <span className="relative block">
          <select
            id="audit-entity"
            className={SELECT}
            value={value.entity_type ?? ""}
            onChange={(e) =>
              patch({ entity_type: (e.target.value || undefined) as AuditEntityType | undefined })
            }
          >
            <option value="">{copy.allTypes}</option>
            {ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {entityLabel(type, locale)}
              </option>
            ))}
          </select>
          <Icon name="bawah" className={FIELD_ICON} />
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="audit-actor" className="text-xs font-medium text-slate-600">
          {copy.actor}
        </label>
        <span className="relative block">
          <select
            id="audit-actor"
            className={SELECT}
            value={value.actor_id ?? ""}
            onChange={(e) => patch({ actor_id: e.target.value || undefined })}
          >
            <option value="">{copy.allUsers}</option>
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actorOptionLabel(actor, locale)}
              </option>
            ))}
          </select>
          <Icon name="bawah" className={FIELD_ICON} />
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="audit-case-code" className="text-xs font-medium text-slate-600">
          {copy.caseCode}
        </label>
        <input
          id="audit-case-code"
          type="search"
          className={FIELD}
          placeholder={copy.caseCodeExample}
          maxLength={64}
          value={caseCode}
          onChange={(e) => setCaseCode(e.target.value)}
          onBlur={commitCaseCode}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitCaseCode();
          }}
        />
      </div>
    </div>
  );
}