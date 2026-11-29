import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { CaseCountCards } from "./CaseCountCards";
import { InfoTip } from "./InfoTip";
import { ReviewQueue } from "./ReviewQueue";

const COUNTS = { draft: 3, in_review: 2, needs_revision: 0, approved: 5 };

// SCRUM-386 (PBI-26 AC2): the dashboard cards read the status names in the language on screen.
describe("dashboard cards in English", () => {
  beforeEach(() => setLanguage("en"));

  it("names every case status in English, in the order a case moves through", () => {
    // Arrange / Act
    render(<CaseCountCards counts={COUNTS} total={10} waiting={2} />);

    // Assert
    const cards = screen.getAllByRole("listitem").slice(0, 4).map((card) => card.textContent);
    expect(cards[0]).toContain("Draft");
    expect(cards[1]).toContain("In review");
    expect(cards[2]).toContain("Needs revision");
    expect(cards[3]).toContain("Approved");
    expect(screen.queryByText("Disetujui")).not.toBeInTheDocument();
  });

  it("writes the totals and the footnote in English and keeps the quoted status name in step", () => {
    // Arrange / Act
    render(<CaseCountCards counts={COUNTS} total={10} waiting={2} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Case summary" })).toBeInTheDocument();
    expect(screen.getByText("Total 10 cases")).toBeInTheDocument();
    expect(screen.getByText("total cases")).toBeInTheDocument();
    expect(screen.getByText("of 10 cases")).toBeInTheDocument();
    expect(screen.getByText(/^\* Waiting for review can be larger than "In review"/)).toBeInTheDocument();
  });

  it("uses the singular form for one case", () => {
    // Arrange / Act
    render(<CaseCountCards counts={{ draft: 1, in_review: 0, needs_revision: 0, approved: 0 }} total={1} waiting={1} />);

    // Assert
    expect(screen.getByText("Total 1 case")).toBeInTheDocument();
    expect(screen.getByText("of 1 case")).toBeInTheDocument();
  });

  it("uses the empty note and title the caller passes without translating them", () => {
    // Arrange / Act
    render(<CaseCountCards counts={{ draft: 0, in_review: 0, needs_revision: 0, approved: 0 }} total={0} title="Kasus Anda" emptyNote="Catatan kosong" />);

    // Assert
    expect(screen.getByRole("heading", { name: "Kasus Anda" })).toBeInTheDocument();
    expect(screen.getByText("Catatan kosong")).toBeInTheDocument();
  });

  it("names the info button in English", () => {
    // Arrange / Act
    render(<InfoTip tone="accent" text="Anything" />);

    // Assert
    expect(screen.getByRole("button", { name: "Explanation" })).toBeInTheDocument();
  });

  it("says in English that nothing waits for the reviewer", () => {
    // Arrange / Act
    render(<ReviewQueue reviews={[]} />);

    // Assert
    const section = screen.getByRole("heading", { name: "Review queue" }).closest("section");
    expect(within(section as HTMLElement).getByText("No cases are waiting for your review.")).toBeInTheDocument();
  });
});
