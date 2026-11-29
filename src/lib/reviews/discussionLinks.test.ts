import { describe, expect, it } from "vitest";
import type { AuditEntry } from "@/types/audit";
import { auditDiscussionHref, discussionBackLink, discussionPath } from "./discussionLinks";

function entry(overrides: Partial<AuditEntry>): AuditEntry {
  return {
    id: "e1",
    occurred_at: "2026-11-29T10:00:00Z",
    actor_id: null,
    actor_name: null,
    actor_email: null,
    actor_role: null,
    action: "review.verdict_submitted",
    entity_type: "review",
    entity_id: "a1",
    entity_label: null,
    case_id: null,
    before: null,
    after: { decision: "revise" },
    reason: null,
    ...overrides,
  } as AuditEntry;
}

describe("discussionPath (SCRUM-395)", () => {
  it("Positif: names where the reader came from", () => {
    expect(discussionPath("a1", "/admin/audit")).toBe("/reviews/a1/discussion?from=%2Fadmin%2Faudit");
  });

  it("Edge: encodes the id and leaves out from when there is none", () => {
    expect(discussionPath("a/b")).toBe("/reviews/a%2Fb/discussion");
  });
});

describe("auditDiscussionHref (SCRUM-395)", () => {
  it("Positif: a verdict that asked for revision always has a comment (COMMENT_REQUIRED), so it links", () => {
    expect(auditDiscussionHref(entry({}))).toBe("/reviews/a1/discussion?from=%2Fadmin%2Faudit");
  });

  it("Positif: a reply still links, as before", () => {
    expect(auditDiscussionHref(entry({ action: "review.comment_replied", after: { reply_id: "r1" } }))).toBe(
      "/reviews/a1/discussion?from=%2Fadmin%2Faudit",
    );
  });

  it("Negatif: an approval may have no comment and the audit row does not say, so it does not link", () => {
    expect(auditDiscussionHref(entry({ after: { decision: "approve" } }))).toBeNull();
  });

  it.each([
    { label: "after hidden (blind)", overrides: { after: null } },
    { label: "after without decision", overrides: { after: {} } },
    { label: "carried approval", overrides: { action: "review.approval_carried", after: { decision: "approve" } } },
    { label: "case entity", overrides: { entity_type: "case" as const } },
    { label: "other action", overrides: { action: "review.reviewer_assigned" } },
  ])("Edge: does not invent a discussion for $label", ({ overrides }) => {
    expect(auditDiscussionHref(entry(overrides))).toBeNull();
  });
});

describe("discussionBackLink (SCRUM-395)", () => {
  it.each([
    ["/reviews", "/reviews", "Kembali ke antrean tinjauan"],
    ["/reviews?tab=awaiting", "/reviews?tab=awaiting", "Kembali ke antrean tinjauan"],
    ["/cases/c9", "/cases/c9", "Kembali ke kasus"],
    ["/admin/audit", "/admin/audit", "Kembali ke riwayat aktivitas"],
    ["/dashboard", "/dashboard", "Kembali ke dashboard"],
  ])("Positif: goes back to %s", (from, href, label) => {
    expect(discussionBackLink(from, "c1")).toEqual({ href, label });
  });

  it("Positif: without a known origin (notification, direct link) it goes back to the case", () => {
    expect(discussionBackLink(null, "c/1")).toEqual({ href: "/cases/c%2F1", label: "Kembali ke kasus" });
  });

  it.each([
    "//evil.example",
    "https://evil.example/reviews",
    "/\\evil.example",
    "javascript:alert(1)",
    "/reviewsX",
    "/admin/members",
    "reviews",
    "",
    "/reviews\n",
  ])("Negatif: refuses %j and goes back to the case instead (no open redirect)", (from) => {
    expect(discussionBackLink(from, "c1")).toEqual({ href: "/cases/c1", label: "Kembali ke kasus" });
  });

  it("names the way back in English", () => {
    expect(discussionBackLink("/reviews", "c1", "en")).toEqual({ href: "/reviews", label: "Back to the review queue" });
    expect(discussionBackLink(null, "c1", "en")).toEqual({ href: "/cases/c1", label: "Back to the case" });
  });
});
