"use client";

import { DiscussionLauncher } from "./DiscussionLauncher";
import { revisionRequestsFirst } from "@/lib/reviews/verdictRules";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import type { CaseStatus } from "@/types/case";
import type { CaseReview } from "@/types/review";
import { feedbackPresentation } from "@/lib/reviews/feedbackPresentation";
import { VerdictSummary } from "./VerdictSummary";

const COPY = messages(both({
  region: ["Catatan peninjau", "Reviewer notes"],
  title: ["Catatan peninjau", "Reviewer notes"],
  round: ["Putaran {round}", "Round {round}"],
  none: ["Belum ada peninjau yang ditugaskan.", "No reviewer has been assigned yet."],
  unavailable: ["Penilaian belum tersedia.", "Verdict not available yet."],
  discuss: ["Ada yang perlu diperjelas? Diskusikan catatan ini dengan peninjau.", "Need something clarified? Discuss this note with the reviewer."],
  sidePanel: ["Komentar dan thread dibuka di panel samping.", "Comments and the thread open in the side panel."],
}));

/**
 * Catatan peninjau dengan percakapan di panel tanpa meninggalkan editor.
 * Penilaian yang dikirim server ditampilkan apa adanya; yang null ditulis belum tersedia, bukan dikarang.
 */
export function ReviewerFeedback({
  review,
  caseStatus = null,
  readOnly = false,
}: Readonly<{ review: CaseReview; caseStatus?: CaseStatus | null; /** Admin: reads the note, never invited to reply. */ readOnly?: boolean }>) {
  const copy = useText(COPY);
  const locale = useLocale();
  const reviewers = revisionRequestsFirst(review.reviewers);
  const view = feedbackPresentation(caseStatus, locale, { readOnly });

  return (
    <section aria-label={copy.region} className="space-y-3 rounded-lg border border-line bg-warning-wash p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-ink">{copy.title}</h2>
        <span className="text-xs text-muted">{fill(copy.round, { round: review.round_no })}</span>
      </div>

      {reviewers.length === 0 ? (
        <p className="text-sm text-muted">{copy.none}</p>
      ) : (
        <ul className="space-y-3">
          {reviewers.map((slot) => (
            <li key={slot.assignment_id} className="space-y-2 rounded-md border border-line bg-paper p-4">
              <p className="text-sm text-muted">{slot.reviewer.name}</p>
              {slot.verdict === null ? (
                <p className="text-sm text-muted">{copy.unavailable}</p>
              ) : (
                <VerdictSummary verdict={slot.verdict} commentInDrawer={view.commentInDrawer} />
              )}
              {slot.verdict?.comment && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-3">
                  <p className="max-w-md text-xs leading-relaxed text-muted">
                    {view.invitesReply ? copy.discuss : copy.sidePanel}
                  </p>
                  <DiscussionLauncher assignmentId={slot.assignment_id} label={view.launcherLabel} readOnlyNotice={view.readOnlyNotice} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
