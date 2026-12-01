import { both, fill, messages, type Locale } from "@/lib/i18n/locale";
import type { EligibleSession } from "@/types/reports";

import type { CreateOutcome } from "./createOutcome";
import { reasonText } from "./reasonText";
import { generalToShow, type ValidationView } from "./validationView";

const COPY = messages(
  both({
    missingRow: ["Sesi ini sudah tidak tersedia.", "This session is no longer available."],
    dropped: [
      "{n} sesi terpilih tidak ikut karena filter: {names}.",
      "{n} chosen sessions are left out because of the filter: {names}.",
    ],
  }),
);

export interface CheckLine {
  level: "error" | "warning";
  text: string;
}

/** The part of the builder the Pemeriksaan panel reads. */
export interface CheckInput {
  picked: readonly EligibleSession[];
  dropped: readonly EligibleSession[];
  view: ValidationView;
  outcome: CreateOutcome | null;
}

/** How a session is named everywhere in the builder: its product, then its label. */
export const sessionName = (session: EligibleSession): string => `${session.product_name} · ${session.label}`;

/**
 * One line per message, naming every session that has it (SCRUM-401, the Pemeriksaan panel of the Figma frame):
 * "Sesi ini berjenis Uji Coba: Produk A · Sesi A1; Produk B · Sesi B1." Lines keep the order in which their message
 * first appears.
 */
export function sessionLines(perSession: ReadonlyArray<readonly [name: string, messages: readonly string[]]>): string[] {
  const named = new Map<string, string[]>();
  for (const [name, messages] of perSession) {
    for (const message of new Set(messages)) named.set(message, [...(named.get(message) ?? []), name]);
  }
  return [...named].map(([message, names]) => `${message.replace(/\.$/, "")}: ${names.join("; ")}.`);
}

/** Reasons the last Create gave for one picked session (409 ineligible, 404 missing). */
export function createProblems(outcome: CreateOutcome | null, sessionId: string, locale: Locale): string[] {
  if (outcome?.kind === "not_comparable") return (outcome.ineligible[sessionId] ?? []).map((code) => reasonText(code, locale));
  if (outcome?.kind === "sessions_missing" && outcome.sessionIds.includes(sessionId)) return [COPY[locale].missingRow];
  return [];
}

/** What the live check says about this session now, then what the last Create said. */
export function sessionProblems(input: CheckInput, sessionId: string, locale: Locale): string[] {
  const live = (input.view.bySession.get(sessionId) ?? []).map((violation) => violation.message);
  return [...live, ...createProblems(input.outcome, sessionId, locale)];
}

const sessionWarnings = (view: ValidationView, sessionId: string): string[] =>
  (view.sessionWarnings.get(sessionId) ?? []).map((warning) => warning.message);

/** Errors first, then warnings; a message several sessions share is one line naming them all (Figma SCRUM-401). */
export function checkLines(input: CheckInput, locale: Locale): CheckLine[] {
  const rows = [...input.picked, ...input.dropped];
  const errors = [
    ...generalToShow(input.view.general, rows.length).map((violation) => violation.message),
    ...sessionLines(rows.map((session) => [sessionName(session), sessionProblems(input, session.session_id, locale)])),
  ];
  const warnings = [
    ...input.view.warnings.map((warning) => warning.message),
    ...sessionLines(rows.map((session) => [sessionName(session), sessionWarnings(input.view, session.session_id)])),
    ...(input.dropped.length > 0
      ? [fill(COPY[locale].dropped, { n: input.dropped.length, names: input.dropped.map(sessionName).join(", ") })]
      : []),
  ];
  return [
    ...[...new Set(errors)].map((text) => ({ level: "error" as const, text })),
    ...[...new Set(warnings)].map((text) => ({ level: "warning" as const, text })),
  ];
}
