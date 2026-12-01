import type { EligibleSession } from "@/types/reports";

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
