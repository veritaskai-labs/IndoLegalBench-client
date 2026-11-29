import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { forgetDrilldownMemory } from "@/hooks/useReportDrilldown";
import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import type { DrilldownGateway } from "@/lib/reports/drilldownApi";
import type { ReportsGateway } from "@/lib/reports/reportsApi";
import { caseDetail, caseScore, resultCases } from "@/test/reportFixtures";

import { AttemptEvidence } from "./AttemptEvidence";
import { CaseNavigation } from "./CaseNavigation";
import { ResultCaseDetail } from "./ResultCaseDetail";
import { ResultCaseList } from "./ResultCaseList";

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ status: "authenticated", user: { role: "admin" } }) }));

// SCRUM-358 (PBI-26 AC2, AC4): the drill-down screens follow the account language.
beforeEach(() => setLanguage("en"));
afterEach(forgetDrilldownMemory);

function gateway(overrides: Partial<DrilldownGateway> = {}): DrilldownGateway {
  return {
    cases: vi.fn().mockResolvedValue(resultCases()),
    caseDetail: vi.fn().mockResolvedValue(caseDetail()),
    evidence: vi.fn().mockResolvedValue([]),
    evidenceFile: vi.fn(),
    ...overrides,
  };
}

const NEVER = vi.fn().mockReturnValue(new Promise(() => {}));
const reports: ReportsGateway = {
  detail: NEVER,
  list: vi.fn(),
  pdf: vi.fn(),
  eligibleSessions: vi.fn(),
  create: vi.fn(),
  validate: vi.fn(),
};

describe("ResultCaseList in English", () => {
  it("names the trail, the heading, the columns and the row action in English", async () => {
    // Arrange + Act
    render(<ResultCaseList reportId="r-1" resultId="res-1" gateway={gateway()} reportsGateway={reports} />);

    // Assert
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(trail).getByRole("link", { name: "Reports" })).toHaveAttribute("href", "/reports");
    expect(within(trail).getByRole("link", { name: "Report details" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading cases…");
    expect(await screen.findByRole("heading", { level: 1, name: "Cases behind the number AiYU" })).toBeInTheDocument();
    expect(screen.getByText("Test cases · Manual · Rubric v3 · 2 cases")).toBeInTheDocument();
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(expect.arrayContaining(["Case code", "Version", "Case type", "Deterministic score", "LLM judge score", "Case content"]));
    expect(screen.getByRole("link", { name: /Open answer ILB-001/ })).toBeInTheDocument();
  });

  it("says Closed and explains how to ask for a closed case, in English", async () => {
    const closed = resultCases({ cases: [caseScore({ content_visible: false })] });
    render(
      <ResultCaseList
        reportId="r-1"
        resultId="res-1"
        gateway={gateway({ cases: vi.fn().mockResolvedValue(closed) })}
        reportsGateway={reports}
      />,
    );

    expect(await screen.findByText("Closed")).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(
      "The content of a closed case cannot be opened with your role. To get the case content, email indolegalbench@veritask.ai.",
    );
  });

  it("shows the empty state and the retry error in English", async () => {
    const empty = resultCases({ cases: [] });
    const { unmount } = render(
      <ResultCaseList
        reportId="r-1"
        resultId="res-1"
        gateway={gateway({ cases: vi.fn().mockResolvedValue(empty) })}
        reportsGateway={reports}
      />,
    );
    expect(await screen.findByText("No cases behind this number")).toBeInTheDocument();
    expect(screen.getByText("This number is not built from any base case.")).toBeInTheDocument();
    unmount();
    forgetDrilldownMemory();

    render(
      <ResultCaseList
        reportId="r-1"
        resultId="res-1"
        gateway={gateway({ cases: vi.fn().mockRejectedValue(new Error("down")) })}
        reportsGateway={reports}
      />,
    );
    expect(await screen.findByText("Could not load the drill-down data. Try again.")).toBeInTheDocument();
  });
});

describe("ResultCaseDetail in English", () => {
  it("names the way back, the case sections and the attempt in English", async () => {
    render(<ResultCaseDetail reportId="r-1" resultId="res-1" caseId="c-1" gateway={gateway()} reportsGateway={reports} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading case…");
    expect(await screen.findByRole("link", { name: /Back to the case list/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Case content" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^Attempt 1/ })).toBeInTheDocument();
    expect(screen.getByText("Rubric v3", { exact: false })).toBeInTheDocument();
  });

  it("says a hidden number is not found, in English", async () => {
    const failing = gateway({ caseDetail: vi.fn().mockRejectedValue(new ApiError(404, "NOT_FOUND")) });
    render(<ResultCaseDetail reportId="r-1" resultId="res-1" caseId="c-1" gateway={failing} reportsGateway={reports} />);

    expect(
      await screen.findByText("The data behind this number was not found, or you do not have access to open it."),
    ).toBeInTheDocument();
  });
});

describe("CaseNavigation in English", () => {
  it("names the position and both steps in English", async () => {
    const cases = resultCases({
      cases: [caseScore({ case_id: "c-1", case_code: "ILB-001" }), caseScore({ case_id: "c-2", case_code: "ILB-002" })],
    });
    render(
      <CaseNavigation reportId="r-1" resultId="res-1" caseId="c-1" sort={null} gateway={gateway({ cases: vi.fn().mockResolvedValue(cases) })} />,
    );

    expect(await screen.findByRole("navigation", { name: "Other cases in this number" })).toBeInTheDocument();
    expect(screen.getByText("Case 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Next case ILB-002/ })).toBeInTheDocument();
    expect(screen.getByText("Previous case", { exact: false })).toBeInTheDocument();
  });

  it("offers Try again in English when the list fails temporarily", async () => {
    render(
      <CaseNavigation reportId="r-1" resultId="res-1" caseId="c-1" sort={null} gateway={gateway({ cases: vi.fn().mockRejectedValue(new Error("x")) })} />,
    );

    await act(async () => {});
    expect(screen.getByText(/Previous and next cases could not be loaded\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("AttemptEvidence in English", () => {
  it("names the section, the empty state and the download in English", async () => {
    const files = gateway({
      evidence: vi.fn().mockResolvedValue([
        { id: "e-1", kind: "file", file_name: "bukti.pdf", mime_type: "application/pdf", size_bytes: 1536, url: null },
      ]),
    });
    const { unmount } = render(<AttemptEvidence reportId="r-1" resultId="res-1" caseId="c-1" attemptNo={2} gateway={files} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading evidence…");
    expect(await screen.findByRole("button", { name: "Download bukti.pdf" })).toHaveTextContent("Download");
    expect(screen.getByRole("region", { name: "Evidence for attempt 2" })).toBeInTheDocument();
    unmount();

    render(<AttemptEvidence reportId="r-1" resultId="res-1" caseId="c-1" attemptNo={2} gateway={gateway()} />);
    expect(await screen.findByText("No evidence.")).toBeInTheDocument();
  });
});
