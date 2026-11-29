import Link from "next/link";

import { formatWib } from "@/lib/datetime/formatWib";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import type { PendingReview } from "@/types/dashboard";

const COPY = messages(both({
  title: ["Antrean review", "Review queue"],
  empty: ["Tidak ada kasus yang menunggu review Anda.", "No cases are waiting for your review."],
  waiting: ["Ronde {round} · menunggu sejak {since}", "Round {round} · waiting since {since}"],
}));

/** AC6: antrean review milik user, yang paling lama menunggu di urutan atas. */
export function ReviewQueue({ reviews }: Readonly<{ reviews: PendingReview[] }>) {
  const copy = useText(COPY);
  // Server sudah mengurutkan, tapi tampilan tidak boleh bergantung pada itu.
  const ordered = [...reviews].sort((a, b) =>
    a.waiting_since.localeCompare(b.waiting_since),
  );

  return (
    <section aria-labelledby="antrean-review" className="mt-8">
      <h2
        id="antrean-review"
        className="text-sm font-semibold uppercase tracking-wide text-slate-500"
      >
        {copy.title}
      </h2>

      {ordered.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
          {copy.empty}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
          {ordered.map((review) => (
            <li key={review.assignment_id}>
              <Link
                href={`/reviews/${encodeURIComponent(review.assignment_id)}`}
                className="flex flex-col gap-1 p-4 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium text-slate-900">
                    {review.case_code}
                  </span>
                  <span className="text-slate-700">{review.title}</span>
                </span>
                <span className="text-sm text-slate-500">
                  {fill(copy.waiting, { round: review.round_no, since: formatWib(review.waiting_since) })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}