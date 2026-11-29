import type { Locale } from "@/lib/i18n/locale";
import type { AuditEntry } from "@/types/audit";

export type BackLink = { href: string; label: string };

/** SCRUM-395 red stub. */
export function discussionPath(assignmentId: string, _from?: string): string {
  return `/reviews/${encodeURIComponent(assignmentId)}/discussion`;
}

/** SCRUM-395 red stub. */
export function auditDiscussionHref(entry: AuditEntry): string | null {
  return entry.action === "review.comment_replied" && entry.entity_type === "review" ? discussionPath(entry.entity_id) : null;
}

/** SCRUM-395 red stub. */
export function discussionBackLink(_from: string | null, _caseId: string, locale: Locale = "id"): BackLink {
  return { href: "/dashboard", label: locale === "en" ? "Back to dashboard" : "Kembali ke dashboard" };
}
