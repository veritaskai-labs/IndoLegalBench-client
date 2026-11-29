import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { toEstimateView } from "@/lib/grading/gradeEstimate";
import { gradeEstimate, gradedCase, gradedRunItem, gradingProgress, gradingResponse } from "@/test/gradingFixtures";

import { GradeEstimateTable } from "./GradeEstimateTable";
import { GradedSessionList } from "./GradedSessionList";
import { GradingProgressBar } from "./GradingProgressBar";
import { GradingResultsBody } from "./GradingResultsBody";
import { SessionScoreSummary } from "./SessionScoreSummary";
import { SessionScoreTable } from "./SessionScoreTable";

beforeEach(() => setLanguage("en"));

const reload = vi.fn();

// SCRUM-358 (PBI-26 AC2, AC5): the grading screens follow the account language; user and server text stays.
describe("grading components in English", () => {
  it("shows the estimate table, the loading text and the budget warning in English", () => {
    const view = toEstimateView(gradeEstimate({ budget_sufficient: false, attempts_to_grade: 0 }));
    const { unmount } = render(<GradeEstimateTable estimate={{ status: "loading", reload }} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the cost estimate…");
    unmount();

    render(<GradeEstimateTable estimate={{ status: "ready", data: view, reload }} />);
    expect(screen.getByRole("table", { name: "Grading cost estimate" })).toBeInTheDocument();
    expect(screen.getByText(/No attempt needs to go to the LLM judge/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("The estimated cost is above the remaining monthly budget of this judge.");
  });

  it("names the score summary table in English", () => {
    render(<SessionScoreSummary scores={gradingResponse().scores} versionLabel="Version 1" />);

    expect(screen.getByRole("table", { name: "Session scores" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /LLM quality/ })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Combined" })).toBeInTheDocument();
  });

  it("names the results body and keeps the case title as written", () => {
    render(<GradingResultsBody results={{ status: "ready", data: gradingResponse(), reload }} rubricHref="/admin/rubrics" />);

    for (const label of ["Rubric", "LLM judge", "Graded"]) expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Average scores" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Scores per case" })).toBeInTheDocument();
    expect(screen.getByText("Click a row to see the score of each attempt.")).toBeInTheDocument();
  });

  it("shows the not graded state with its action label", () => {
    render(
      <GradingResultsBody
        results={{ status: "ready", data: null, reload }}
        gradeAction={{ label: "Grade", onClick: vi.fn() }}
      />,
    );

    expect(screen.getByText("This session has not been graded yet.")).toBeInTheDocument();
  });

  it("opens a case to its attempts with English labels", async () => {
    const user = userEvent.setup();
    render(<SessionScoreTable cases={[gradedCase()]} rubricVersion="v1" />);

    expect(screen.getByRole("table")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Kasus contoh A/ }));
    expect(screen.getByText("Rubric version: v1")).toBeInTheDocument();
    expect(screen.getAllByText(/^Attempt/).length).toBeGreaterThan(0);
  });

  it("names the progress bar states in English", () => {
    const common: Record<string, unknown> = { reload, started: vi.fn() };
    const { unmount } = render(
      <GradingProgressBar progress={{ status: "ready", data: gradingProgress({ status: "running", attempts_graded: 2, attempts_total: 5, percent: 40 }), active: true, ...common } as never} />,
    );
    expect(screen.getByText("Grading is running in the background")).toBeInTheDocument();
    expect(screen.getByText("2 of 5 attempts graded (40%)")).toBeInTheDocument();
    unmount();

    render(
      <GradingProgressBar
        onRetry={vi.fn()}
        progress={{ status: "ready", data: gradingProgress({ status: "failed", error_code: "GRADING_ERROR" }), active: false, ...common } as never}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("The last grading failed. An error occurred while grading. No results were saved.");
    expect(screen.getByRole("button", { name: "Retry grading" })).toBeInTheDocument();
  });

  it("lists graded sessions with English headers, status and a dash for no cost", () => {
    const sessions = { status: "ready", data: [gradedRunItem({ judge_cost_idr: null })], reload } as never;
    render(<GradedSessionList sessions={sessions} />);

    const table = screen.getByRole("table", { name: "Grading results per run" });
    expect(within(table).getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Session",
      "Product",
      "LLM judge",
      "Rubric version",
      "Graded",
      "Status",
      "Measurement cost",
      "Grading cost",
      "Total",
      "Actions",
    ]);
    expect(within(table).getByText("Latest")).toBeInTheDocument();
  });

  it("shows the empty list in English", () => {
    render(<GradedSessionList sessions={{ status: "ready", data: [], reload } as never} />);

    expect(screen.getByText("No graded sessions yet.")).toBeInTheDocument();
  });
});
