import Link from "next/link";
import { useId, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { GlobalSearchState } from "@/hooks/useGlobalSearch";
import { SEARCH_MAX_CHARS, SEARCH_MIN_CHARS } from "@/lib/search/searchQuery";
import { SEARCH_GROUP_CAP, resultCount, searchGroupHeading, type SearchGroup } from "@/lib/search/searchResults";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";

const COPY = messages(
  both({
    tooShort: ["Ketik minimal {n} karakter.", "Type at least {n} characters."],
    tooLong: ["Kata kunci paling banyak {n} karakter.", "The search term can be at most {n} characters."],
    loading: ["Mencari…", "Searching…"],
    invalid: ["Kata kunci tidak valid. Gunakan huruf atau angka.", "The search term is not valid. Use letters or numbers."],
    failed: ["Pencarian gagal.", "The search failed."],
    retry: ["Coba lagi", "Try again"],
    none: ["Tidak ada hasil untuk “{q}”.", "No results for “{q}”."],
    count: ["{n} hasil", "{n} results"],
    archived: ["Arsip", "Archived"],
    capped: [
      "Menampilkan {n} hasil pertama. Perjelas kata kunci untuk mempersempit.",
      "Showing the first {n} results. Make the search term more specific to narrow it down.",
    ],
  }),
);

type Props = {
  state: GlobalSearchState;
  onRetry: () => void;
  /** Dipanggil saat pengguna memilih hasil, sebelum pindah halaman. */
  onChoose: () => void;
  /** Tombol panah dan Escape di sebuah hasil (diatur oleh kotak cari). */
  onLinkKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
};

type GroupProps = Pick<Props, "onChoose" | "onLinkKeyDown"> & { group: SearchGroup };

const NOTE = "px-4 py-3 text-sm text-muted";

/** Isi panel hasil pencarian global (SCRUM-352). Hanya menampilkan; logikanya di lib/search dan hook. */
export function SearchResults({ state, onRetry, onChoose, onLinkKeyDown }: Readonly<Props>) {
  const copy = useText(COPY);
  switch (state.status) {
    case "idle":
      return null;
    case "tooShort":
      return <p className={NOTE}>{fill(copy.tooShort, { n: SEARCH_MIN_CHARS })}</p>;
    case "tooLong":
      return <p className={NOTE}>{fill(copy.tooLong, { n: SEARCH_MAX_CHARS })}</p>;
    case "loading":
      return <output className={`block ${NOTE}`}>{copy.loading}</output>;
    case "invalid":
      return <p className={NOTE}>{copy.invalid}</p>;
    case "failed":
      return (
        <div role="alert" className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-ink">
          <span>{copy.failed}</span>
          <Button variant="ghost" size="sm" onClick={onRetry}>
            {copy.retry}
          </Button>
        </div>
      );
    case "done":
      return state.groups.length === 0 ? (
        <p className={NOTE}>{fill(copy.none, { q: state.q })}</p>
      ) : (
        <>
          <output className="sr-only">{fill(copy.count, { n: resultCount(state.groups) })}</output>
          {state.groups.map((group) => (
            <ResultGroup key={group.key} group={group} onChoose={onChoose} onLinkKeyDown={onLinkKeyDown} />
          ))}
        </>
      );
  }
}

function ResultGroup({ group, onChoose, onLinkKeyDown }: Readonly<GroupProps>) {
  const headingId = useId();
  const locale = useLocale();
  const copy = COPY[locale];
  return (
    <section aria-labelledby={headingId} className="border-b border-line-soft py-2 last:border-b-0">
      <h2 id={headingId} className="px-4 py-1 text-xs font-semibold uppercase tracking-wide text-muted">
        {searchGroupHeading(group.key, locale)} ({group.rows.length})
      </h2>
      <ul>
        {group.rows.map((row) => (
          <li key={row.id}>
            <Link
              href={row.href}
              onClick={onChoose}
              onKeyDown={onLinkKeyDown}
              className="flex items-center gap-2 px-4 py-2 text-sm text-ink hover:bg-surface focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{row.label}</span>
                {row.meta !== null && <span className="block truncate text-xs text-muted">{row.meta}</span>}
              </span>
              {row.archived && <Badge>{copy.archived}</Badge>}
            </Link>
          </li>
        ))}
      </ul>
      {group.capped && (
        <p className="px-4 py-1 text-xs text-muted">
          {fill(copy.capped, { n: SEARCH_GROUP_CAP })}
        </p>
      )}
    </section>
  );
}
