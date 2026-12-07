import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { makeFakeGateway, makeRubricSummary, makeRubricVersion } from "@/test/rubricFixtures";

import { GradingHistoryList } from "./GradingHistoryList";
import { RubricVersionForm } from "./RubricVersionForm";
import { RubricVersionList } from "./RubricVersionList";

beforeEach(() => setLanguage("en"));

// SCRUM-358 (PBI-26 AC2): the grading rubric screens follow the account language; names and prompts stay as written.
describe("rubric components in English", () => {
  it("names the version list columns, status and fields in English and keeps the approver name", () => {
    render(<RubricVersionList versions={[makeRubricSummary({ version_no: 2, is_active: true, approved_by_name: "Steven & Deanne" })]} />);

    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(["Version", "Effective from", "Created by", "Approved by", "Approval date", "Status", "Actions"]);
    expect(screen.getAllByText("Version 2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Steven & Deanne").length).toBeGreaterThan(0);
    expect(screen.getByRole("list", { name: "Rubric versions" })).toBeInTheDocument();
  });

  it("shows the empty list in English", () => {
    render(<RubricVersionList versions={[]} />);

    // The empty state is drawn twice: in the table for wide screens and in the cards for phones.
    expect(screen.getAllByText("No rubric version yet")).toHaveLength(2);
    expect(screen.getAllByText("A session cannot be graded until a version is active.")).toHaveLength(2);
  });

  it("names the grading history table and the empty history in English", () => {
    const { unmount } = render(<GradingHistoryList runs={[]} />);
    expect(screen.getByText("No grading results for this session yet.")).toBeInTheDocument();
    unmount();

    render(
      <GradingHistoryList
        runs={[
          {
            grading_run_id: "r-1",
            kind: "initial",
            status: "completed",
            rubric_version: "v1",
            triggered_at: "2026-11-18T03:00:00Z",
            is_latest: true,
            judge: null,
          } as never,
        ]}
      />,
    );
    const table = screen.getByRole("table", { name: "Grading history" });
    expect(within(table).getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Grading",
      "Rubric version",
      "LLM judge",
      "Status",
      "Graded",
      "Cost",
    ]);
    expect(within(table).getByText("Latest")).toBeInTheDocument();
    expect(within(table).getByText("Version 1")).toBeInTheDocument();
  });

  it("names the version form, its sections and its fields in English", async () => {
    const user = userEvent.setup();
    render(
      <RubricVersionForm gateway={makeFakeGateway()} nextVersionNo={2} onCreated={vi.fn()} onCancel={vi.fn()} />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Create new version" })).toBeInTheDocument();
    expect(screen.getByText("It will be saved as Version 2.")).toBeInTheDocument();
    for (const label of ["Effective from", "Approver name", "Approval date", "Quality judge prompt", "Format judge prompt"]) {
      expect(screen.getByLabelText(new RegExp(label))).toBeInTheDocument();
    }
    expect(screen.getByRole("heading", { name: "Version information" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Score scale" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add aspect" })).toBeInTheDocument();
    expect(screen.getByLabelText("Aspect 1 name")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save version" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("required fields are empty");
    expect(makeRubricVersion().version_no).toBe(1);
  });
});
