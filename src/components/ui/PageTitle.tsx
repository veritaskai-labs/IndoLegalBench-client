import type { ReactNode } from "react";

/**
 * The title of a page, one look for every tab and sub-page (SCRUM-388, PBI-25 AC10): the serif size of Suite & Kasus.
 * overflow-wrap:anywhere lets a long name such as a session label or case title wrap instead of widening the page.
 */
export function PageTitle({ children, className = "" }: Readonly<{ children: ReactNode; className?: string }>) {
  return <h1 className={`font-serif text-4xl leading-10 text-ink [overflow-wrap:anywhere] ${className}`.trim()}>{children}</h1>;
}
