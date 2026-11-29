import type { Role } from "@/types";

/** SCRUM-395 red stub. */
export function readsFeedbackOnly(_role: Role | null): boolean {
  return false;
}

/** SCRUM-395 red stub. */
export function orderThreads(ids: readonly string[], _ownId: string): string[] {
  return [...ids];
}

/** SCRUM-395 red stub. */
export function invitesFirstReply(_canReply: boolean, _readOnlyNotice: string | null): boolean {
  return true;
}
