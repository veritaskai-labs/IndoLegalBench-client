import { getLanguage } from "@/i18n/languageStore";
import { type Locale } from "@/lib/i18n/locale";
import type { AuditActor } from "@/lib/audit/auditApi";
import type { AuditEntry } from "@/types/audit";

export type ActorIdentity = {
  /** Email when known, since it is unique and the name is not. */
  primary: string;
  /** The name, shown smaller under the email. Null when it adds nothing. */
  secondary: string | null;
};

type ActorFields = Pick<AuditEntry, "actor_user_id" | "actor_name"> &
  Partial<Pick<AuditEntry, "actor_email">>;

const SYSTEM = { id: "Sistem", en: "System" } as const;
const INACTIVE = { id: "nonaktif", en: "inactive" } as const;

/** Trimmed text, or null when it is missing or only spaces. */
function nonBlank(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed === undefined || trimmed === "" ? null : trimmed;
}

/** One place decides how an audit actor reads, for the table and the log detail. */
export function actorIdentity(entry: ActorFields, locale: Locale = getLanguage()): ActorIdentity {
  const email = nonBlank(entry.actor_email);
  const name = nonBlank(entry.actor_name);
  if (email) {
    return { primary: email, secondary: name && name !== email ? name : null };
  }
  return { primary: name ?? SYSTEM[locale], secondary: null };
}

/** Option text in the actor filter: the email tells apart users who share a name. */
export function actorOptionLabel(
  actor: Pick<AuditActor, "name" | "email" | "is_active">,
  locale: Locale = getLanguage(),
): string {
  const label = `${actor.name} (${actor.email})`;
  return actor.is_active ? label : `${label} (${INACTIVE[locale]})`;
}
