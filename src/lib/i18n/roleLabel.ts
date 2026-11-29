import { ROLE_LABEL, type Role } from "@/types";

/** Stub for the red commit: the Indonesian names only. The English names come with the green commit. */
export function roleLabel(role: Role): string {
  return ROLE_LABEL[role];
}
