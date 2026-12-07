"use client";

import { useState } from "react";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/ui";
import { useAuditLog } from "@/hooks/useAuditLog";
import { describeCaseHistoryError } from "@/lib/audit/caseHistoryError";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { both, messages } from "@/lib/i18n/locale";
import type { AuditEntry } from "@/types/audit";
import { AuditDetailPanel } from "./AuditDetailPanel";
import { AuditPager } from "./AuditPager";
import { AuditTable } from "./AuditTable";

type Props = {
  caseId: string;
};

const COPY = messages(both({
  emptyTitle: ["Belum ada riwayat", "No history yet"],
  emptyDescription: ["Belum ada perubahan tercatat untuk kasus ini.", "No changes are recorded for this case yet."],
  retention: ["Catatan disimpan 90 hari, lalu dihapus otomatis.", "Records are kept for 90 days, then deleted automatically."],
}));

export function CaseAuditHistory({ caseId }: Readonly<Props>) {
  const locale = useLocale();
  const copy = useText(COPY);
  const [today] = useState(() => new Date());
  const { state, page, setPage, reload } = useAuditLog(today, { case_id: caseId });
  const [selected, setSelected] = useState<AuditEntry | null>(null);

  if (state.status === "loading") {
    return <LoadingSkeleton variant="lines" rows={3} />;
  }

  if (state.status === "error") {
    const { message, canRetry } = describeCaseHistoryError(state.status_code, locale);
    return (
      <ErrorState variant="card" message={message} onRetry={canRetry ? reload : undefined} />
    );
  }

  if (state.entries.length === 0) {
    return (
      <EmptyState
        title={copy.emptyTitle}
        description={copy.emptyDescription}
      />
    );
  }

  const lastPage = Math.ceil(state.total / state.size);

  return (
    <>
      <p className="mb-3 text-xs text-slate-500">
        {copy.retention}
      </p>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <AuditTable entries={state.entries} onRowClick={setSelected} />
      </div>
      {lastPage > 1 && (
        <div className="mt-3">
          <AuditPager page={page} lastPage={lastPage} onPageChange={setPage} />
        </div>
      )}
      {selected && <AuditDetailPanel entry={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
