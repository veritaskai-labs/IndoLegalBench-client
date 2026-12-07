"use client";

import { useState, type ReactNode } from "react";

import { SessionTable } from "@/components/runs/SessionTable";
import { EmptyState, ErrorState, IconButton } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useSessions } from "@/hooks/useSessions";
import { fill } from "@/lib/i18n/locale";
import type { IconName } from "@/lib/icons";
import type { Me } from "@/types";
import type { SessionListItem } from "@/types/measurement";

type SessionMe = Pick<Me, "id" | "role">;

export type SessionListCopy = {
  emptyTitle: string;
  emptyDescription: string;
  action: string;
  actionLabel: string;
  done: string;
};

export function SessionListPanel({
  me,
  archived,
  copy,
  icon,
  canAct,
  renderDialog,
}: Readonly<{
  me: SessionMe | null;
  archived: boolean;
  copy: SessionListCopy;
  icon: IconName;
  canAct: (session: SessionListItem, me: SessionMe) => boolean;
  renderDialog: (session: SessionListItem, onDone: () => void, onClose: (afterError: boolean) => void) => ReactNode;
}>) {
  const sessions = useSessions(archived);
  const { showToast } = useToast();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [target, setTarget] = useState<SessionListItem | null>(null);

  const rows = sessions.status === "ready" ? sessions.data.filter((item) => !hidden.has(item.id)) : [];
  const isEmpty = sessions.status === "ready" && rows.length === 0;

  return (
    <div className="space-y-6">
      {sessions.status === "error" && <ErrorState variant="card" message={sessions.message} onRetry={sessions.reload} />}

      {isEmpty && (
        <div className="rounded-lg border border-slate-200 bg-white">
          <EmptyState title={copy.emptyTitle} description={copy.emptyDescription} />
        </div>
      )}

      {(sessions.status === "loading" || rows.length > 0) && (
        <SessionTable
          sessions={rows}
          loading={sessions.status === "loading"}
          renderAction={(item) =>
            me && canAct(item, me) ? (
              <IconButton icon={icon} label={fill(copy.actionLabel, { label: item.label })} tooltip={copy.action} onClick={() => setTarget(item)} />
            ) : null
          }
        />
      )}

      {target &&
        renderDialog(
          target,
          () => {
            setHidden((ids) => new Set(ids).add(target.id));
            showToast(fill(copy.done, { label: target.label }));
            setTarget(null);
          },
          (afterError) => {
            setTarget(null);
            if (afterError) sessions.reload();
          },
        )}
    </div>
  );
}
