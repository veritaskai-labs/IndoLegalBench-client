"use client";

import { ArchiveSessionDialog } from "@/components/runs/ArchiveSessionDialog";
import { SessionListPanel } from "@/components/runs/SessionListPanel";
import { useText } from "@/lib/i18n/LocaleProvider";
import { both, messages } from "@/lib/i18n/locale";
import { canArchive } from "@/lib/runs/sessionRules";
import type { Me } from "@/types";

const COPY = messages(both({
  emptyTitle: ["Belum ada sesi pengukuran", "No measurement sessions yet"],
  emptyDescription: ["Sesi yang dibuat dari halaman Buat pengukuran muncul di sini.", "Sessions created from the New measurement page appear here."],
  action: ["Arsipkan", "Archive"],
  actionLabel: ["Arsipkan {label}", "Archive {label}"],
  done: ["Sesi “{label}” diarsipkan", "Session “{label}” archived"],
}));

/**
 * Tab Sesi di halaman Eksekusi (PBI-11 AC10, SCRUM-212): sesi yang belum diarsipkan dan Arsipkan.
 * Panel dipasang baru tiap tab dibuka, jadi sesi yang baru dikembalikan dari tab Arsip sudah ada.
 */
export function ActiveSessionsPanel({ me }: Readonly<{ me: Pick<Me, "id" | "role"> | null }>) {
  return (
    <SessionListPanel
      me={me}
      archived={false}
      copy={useText(COPY)}
      icon="arsipkan"
      canAct={canArchive}
      renderDialog={(session, onDone, onClose) => <ArchiveSessionDialog session={session} onArchived={onDone} onClose={onClose} />}
    />
  );
}
