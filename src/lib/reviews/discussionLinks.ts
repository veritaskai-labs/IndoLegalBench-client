import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { AuditEntry } from "@/types/audit";

export type BackLink = { href: string; label: string };

const COPY = messages(both({
  queue: ["Kembali ke antrean tinjauan", "Back to the review queue"],
  case: ["Kembali ke kasus", "Back to the case"],
  audit: ["Kembali ke riwayat aktivitas", "Back to the activity log"],
  dashboard: ["Kembali ke dashboard", "Back to the dashboard"],
}));

type Origin = "queue" | "audit" | "dashboard" | "case";

/** Internal pages a discussion may be opened from, with the label of the way back. */
const ORIGINS: ReadonlyArray<readonly [string, Origin]> = [
  ["/reviews", "queue"],
  ["/cases", "case"],
  ["/admin/audit", "audit"],
  ["/dashboard", "dashboard"],
];

/** A same-site path only: one leading slash, no backslash, no whitespace or control characters, no scheme. */
const INTERNAL_PATH = /^\/(?![/\\])[^\s\\]*$/;

/** The page a link opens: the discussion of this assignment, with where the reader came from when known. */
export function discussionPath(assignmentId: string, from?: string): string {
  const path = `/reviews/${encodeURIComponent(assignmentId)}/discussion`;
  return from === undefined ? path : `${path}?from=${encodeURIComponent(from)}`;
}

/**
 * The discussion link of an activity log row (SCRUM-395). A reply always belongs to a comment. A verdict that asked for
 * revision always carries one (server COMMENT_REQUIRED). An approval may have none and the audit row does not store
 * the comment (trackers.py), and a row whose `after` was hidden from this reader says nothing, so those do not link.
 */
export function auditDiscussionHref(entry: AuditEntry): string | null {
  if (entry.entity_type !== "review") return null;
  const linked =
    entry.action === "review.comment_replied" ||
    (entry.action === "review.verdict_submitted" && entry.after?.decision === "revise");
  return linked ? discussionPath(entry.entity_id, "/admin/audit") : null;
}

/** The known page `from` points into, or null when it is not a safe internal path under one of them. */
function originOf(from: string | null): Readonly<{ href: string; origin: Origin }> | null {
  if (from === null || !INTERNAL_PATH.test(from)) return null;
  const match = ORIGINS.find(
    ([prefix]) => from === prefix || (from.startsWith(prefix) && /^[/?#]/.test(from.slice(prefix.length))),
  );
  return match === undefined ? null : { href: from, origin: match[1] };
}

/**
 * Where the discussion page goes back to (SCRUM-395). `from` comes from the address bar, so only an internal path under
 * a known page is used (no open redirect, OWASP A01 / CWE-601); anything else, or no `from` at all (a notification, a
 * pasted link), goes back to the case, which the author, the reviewers and an Admin can all open.
 */
export function discussionBackLink(from: string | null, caseId: string, locale: Locale = getLanguage()): BackLink {
  const copy = text(COPY, locale);
  const known = originOf(from);
  return known === null
    ? { href: `/cases/${encodeURIComponent(caseId)}`, label: copy.case }
    : { href: known.href, label: copy[known.origin] };
}
