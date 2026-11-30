import type { Role } from "@/types";

/** One column of the session table on the create report form (SCRUM-393). */
export type SessionColumn = "session" | "product" | "judge" | "rubric" | "suites" | "total" | "dev" | "test";

/** What two sessions must share to be compared, then the case counts. Same order as the ticket. */
const SHARED: readonly SessionColumn[] = ["session", "product", "judge", "rubric", "suites"];
/** Dev cases are internal: only these roles see their count and the total that includes them (server #180). */
const SEES_DEV: readonly Role[] = ["admin", "developer_ai"];

/**
 * The columns this role gets. Decided by role, not by whether the row carries the numbers, so the header does not
 * depend on the data; an unknown role (still loading) gets the smallest set.
 */
export function sessionColumns(role: Role | null): SessionColumn[] {
  const counts: SessionColumn[] = role !== null && SEES_DEV.includes(role) ? ["total", "dev", "test"] : ["test"];
  return [...SHARED, ...counts];
}
