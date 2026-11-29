import type { Role } from "@/types";

/**
 * Whether this role only reads reviewer feedback. The discussion is between the case author and the reviewer who
 * wrote the comment (PBI-6, server reviews/discussion.py); an Admin may read every thread but never reply. The screen
 * uses this to choose its wording; the server still answers can_reply and 403.
 */
export function readsFeedbackOnly(role: Role | null): boolean {
  return role === "admin";
}

/** The reviewer's own thread first, the other threads in the order the server sent them. Does not change `ids`. */
export function orderThreads(ids: readonly string[], ownId: string): string[] {
  return [...ids.filter((id) => id === ownId), ...ids.filter((id) => id !== ownId)];
}

/**
 * Whether an empty thread invites the first reply. Only when the server says this viewer may reply and the page has
 * not made the thread read-only, so a reader is never asked to start a conversation they cannot join.
 */
export function invitesFirstReply(canReply: boolean, readOnlyNotice: string | null): boolean {
  return canReply && readOnlyNotice === null;
}
