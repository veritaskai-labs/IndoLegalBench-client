"use client";

import { SessionListPanel } from "@/components/runs/SessionListPanel";
import { UnarchiveSessionDialog } from "@/components/runs/UnarchiveSessionDialog";
import { useText } from "@/lib/i18n/LocaleProvider";
import { both, messages } from "@/lib/i18n/locale";
import { canUnarchive } from "@/lib/runs/sessionRules";
import type { Me } from "@/types";

const COPY = messages(both({
  emptyTitle: ["Belum ada sesi terarsip", "No archived sessions yet"],
  emptyDescription: ["Sesi yang diarsipkan dari tab Sesi muncul di sini dan bisa dikembalikan.", "Sessions archived from the Sessions tab appear here and can be restored."],
  action: ["Kembalikan", "Restore"],
  actionLabel: ["Kembalikan {label}", "Restore {label}"],
  done: ["Sesi “{label}” dikembalikan", "Session “{label}” restored"],
}));

/**
 * Tab Arsip di halaman Eksekusi (PBI-11 AC10): sesi terarsip dengan kolom yang sama, dan Kembalikan
 * per sesi. Panel ini dipasang baru tiap tab dibuka, jadi sesi yang baru diarsipkan langsung ada,
 * dan daftar utama dimuat ulang sendiri saat tab Sesi dibuka lagi, tanpa memuat ulang halaman.
 */
export function ArchivedSessionsPanel({ me }: Readonly<{ me: Pick<Me, "id" | "role"> | null }>) {
  return (
    <SessionListPanel
      me={me}
      archived
      copy={useText(COPY)}
      icon="aktifkan"
      canAct={canUnarchive}
      renderDialog={(session, onDone, onClose) => <UnarchiveSessionDialog session={session} onUnarchived={onDone} onClose={onClose} />}
    />
  );
}
