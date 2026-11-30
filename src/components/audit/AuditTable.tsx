"use client";

import { actorIdentity } from "@/lib/audit/actorLabel";
import { auditActionSentence, auditObjectNoun } from "@/lib/audit/auditSentence";
import { formatWib } from "@/lib/audit/formatWib";
import type { AuditEntry } from "@/types/audit";
import { both, type Locale } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

const HEADINGS = both({
  time: ["Waktu", "Time"],
  actor: ["Pelaku", "Actor"],
  action: ["Aksi", "Action"],
  object: ["Objek", "Object"],
});

type Props = {
  entries: AuditEntry[];
  onRowClick: (entry: AuditEntry) => void;
};

function ActorCell({ entry, locale }: Readonly<{ entry: AuditEntry; locale: Locale }>) {
  const { primary, secondary } = actorIdentity(entry, locale);
  return (
    <>
      <span className="break-all">{primary}</span>
      {secondary && <span className="block text-xs text-slate-500">{secondary}</span>}
    </>
  );
}

export function AuditTable({ entries, onRowClick }: Readonly<Props>) {
  const locale = useLocale();
  const headings = HEADINGS[locale];
  return (
    <table className="w-full min-w-[720px] table-fixed text-left text-sm">
      <thead className="bg-surface text-sm font-medium text-ink-soft">
        <tr>
          <th className="w-[22%] py-3 px-4">{headings.time}</th>
          <th className="w-[26%] py-3 px-4">{headings.actor}</th>
          <th className="py-3 px-4">{headings.action}</th>
          <th className="w-[18%] py-3 px-4">{headings.object}</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((item) => (
          <tr
            key={item.id}
            onClick={() => onRowClick(item)}
            className="cursor-pointer border-b border-slate-100 hover:bg-slate-50"
          >
            <td className="py-3 px-4 text-slate-600">{formatWib(item.occurred_at, locale)}</td>
            <td className="py-3 px-4 text-slate-900">
              <ActorCell entry={item} locale={locale} />
            </td>
            <td className="py-3 px-4 text-slate-700">{auditActionSentence(item, locale)}</td>
            <td className="py-3 px-4 break-words text-slate-700">
              {auditObjectNoun(item.entity_type, locale)}{" "}
              {item.entity_label ?? (
                <span className="font-mono text-xs break-all text-slate-500">{item.entity_id}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}