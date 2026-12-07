"use client";

import Link from "next/link";
import { formatWib } from "@/lib/datetime/formatWib";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { orderThreads } from "@/lib/reviews/discussionRules";
import type { AwaitingRevisionReview, VerdictDecision } from "@/types/review";
import { DiscussionLauncher } from "./DiscussionLauncher";

const COPY = messages(both({
  emptyComments: ["Belum ada komentar", "No comments yet"],
  yourComment: ["Komentar Anda", "Your comment"],
  otherComment: ["Komentar peninjau lain", "Other reviewer's comment"],
  listLabel: ["Menunggu revisi penulis", "Awaiting author revision"],
  round: ["Putaran {round}", "Round {round}"],
  youApproved: ["Anda setuju", "You approved"],
  youRequestedRevision: ["Anda meminta revisi", "You requested revision"],
}));

const DECISION_TONE: Record<VerdictDecision, BadgeTone> = { approve: "green", revise: "amber" };

/** Satu tombol per thread: milik reviewer ini sendiri lebih dulu, lalu milik peninjau lain di round yang sama. */
function Threads({ review }: Readonly<{ review: AwaitingRevisionReview }>) {
  const copy = useText(COPY);
  if (review.thread_assignment_ids.length === 0) {
    return <p className="text-xs text-muted">{copy.emptyComments}</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {orderThreads(review.thread_assignment_ids, review.assignment_id).map((threadId) => (
        <DiscussionLauncher
          key={threadId}
          assignmentId={threadId}
          label={threadId === review.assignment_id ? copy.yourComment : copy.otherComment}
        />
      ))}
    </div>
  );
}

/** Kasus yang sudah dinilai reviewer dan menunggu revisi Author. Urutan dari server dipertahankan. */
export function AwaitingRevisionList({ reviews }: Readonly<{ reviews: AwaitingRevisionReview[] }>) {
  const copy = useText(COPY);
  return (
    <ul
      aria-label={copy.listLabel}
      className="divide-y divide-line-soft rounded-lg border border-line bg-paper"
    >
      {reviews.map((review) => (
        <li key={review.assignment_id} className="space-y-2 px-4 py-3">
          <span className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-muted">{review.case_code}</span>
            <span className="flex items-center gap-2 text-muted">
              <span>{fill(copy.round, { round: review.round_no })}</span>
              {review.decided_at !== null && <span>{formatWib(review.decided_at)}</span>}
            </span>
          </span>
          <Link
            href={`/cases/${encodeURIComponent(review.case_id)}`}
            className="block text-sm font-medium text-ink hover:underline"
          >
            {review.title}
          </Link>
          <span className="block">
            <Badge tone={DECISION_TONE[review.my_decision]}>
              {review.my_decision === "approve" ? copy.youApproved : copy.youRequestedRevision}
            </Badge>
          </span>
          <Threads review={review} />
        </li>
      ))}
    </ul>
  );
}
