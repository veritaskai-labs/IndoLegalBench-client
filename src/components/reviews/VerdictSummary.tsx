"use client";

import { formatWib } from "@/lib/datetime/formatWib";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { verdictFormLabel } from "@/lib/reviews/reviewLabels";
import type { VerdictView } from "@/types/review";

const COPY = messages(both({
  noComment: ["Tanpa komentar", "No comment"],
}));

/** Satu penilaian yang sudah dikirim: keputusan, waktu (WIB), dan komentar. Dipakai untuk penilaian sendiri dan peninjau lain.
 * commentInDrawer: teks komentar dibuka lewat tombol diskusi, tidak ditulis di sini. */
export function VerdictSummary({
  verdict,
  commentInDrawer = false,
}: Readonly<{ verdict: VerdictView; commentInDrawer?: boolean }>) {
  const copy = useText(COPY);
  const locale = useLocale();
  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <p className="text-sm font-medium text-ink">{verdictFormLabel(verdict.decision, locale)}</p>
        {verdict.submitted_at !== null && (
          <p className="text-xs text-muted">{formatWib(verdict.submitted_at)}</p>
        )}
      </div>

      {verdict.comment === null && <p className="text-sm text-muted">{copy.noComment}</p>}
      {verdict.comment !== null && !commentInDrawer && (
        <p className="whitespace-pre-wrap text-sm text-ink-soft">{verdict.comment}</p>
      )}
    </div>
  );
}
