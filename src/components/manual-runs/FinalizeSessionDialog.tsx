"use client";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CHROME } from "@/lib/i18n/chrome";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { both, messages } from "@/lib/i18n/locale";
import { finalizeManualSession, manualErrorMessage } from "@/lib/runs/manualRunsApi";
import type { ManualFinalizeResponse } from "@/types/measurement";

const COPY = messages(both({
  title: ["Tandai Selesai Pengukuran Manual", "Mark the manual measurement finished"],
  confirm: ["Tandai Selesai", "Mark finished"],
  busy: ["Menandai selesai…", "Marking finished…"],
  fallback: ["Gagal menandai sesi selesai. Coba lagi.", "Could not mark the session finished. Try again."],
  before: ["Anda akan menandai sesi ", "You are about to mark session "],
  after: [" sebagai selesai.", " as finished."],
  warning: ["Perhatian:", "Note:"],
  finalBefore: ["Sesi yang sudah ditandai selesai bersifat final dan ", "A session marked finished is final and "],
  finalEmphasis: ["tidak dapat dibuka kembali", "cannot be reopened"],
  finalAfter: [" untuk pengisian atau perbaikan jawaban.", " to fill in or correct answers."],
}));

export function FinalizeSessionDialog({
  sessionId,
  sessionLabel,
  onFinalized,
  onClose,
}: Readonly<{
  sessionId: string;
  sessionLabel: string;
  onFinalized: (response: ManualFinalizeResponse) => void;
  onClose: (afterError: boolean) => void;
}>) {
  const copy = useText(COPY);
  const chrome = useText(CHROME);
  const locale = useLocale();
  return (
    <ConfirmDialog<ManualFinalizeResponse>
      title={copy.title}
      confirmLabel={copy.confirm}
      busyLabel={copy.busy}
      dismissLabel={chrome.cancel}
      onConfirm={() => finalizeManualSession(sessionId)}
      errorMessage={(err) => manualErrorMessage(err, copy.fallback, locale)}
      onDone={onFinalized}
      onClose={onClose}
    >
      <div className="space-y-3 text-sm text-slate-600">
        <p>
          {copy.before}
          <strong className="text-slate-900 font-medium">“{sessionLabel}”</strong>
          {copy.after}
        </p>
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
          <strong>{copy.warning}</strong> {copy.finalBefore}
          <strong>{copy.finalEmphasis}</strong>
          {copy.finalAfter}
        </p>
      </div>
    </ConfirmDialog>
  );
}
