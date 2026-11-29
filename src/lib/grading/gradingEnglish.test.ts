import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { gradeEstimate, gradedAttempt, gradedCase, gradedRunItem } from "@/test/gradingFixtures";

import { toEstimateView } from "./gradeEstimate";
import {
  estimateErrorMessage,
  gradeErrorMessage,
  gradingFailureMessage,
  judgeLabel,
  progressErrorMessage,
  reportRunStatusLabel,
  resultJudgeText,
  retryGradingDialog,
  runsErrorMessage,
  sessionsErrorMessage,
} from "./gradingRules";
import { attemptSourceLabel, reasonLabel, scoreGroupLabel, scoreHelp, scorePathLabel, toAttemptRow, toCaseRow } from "./gradingView";

// SCRUM-358 (PBI-26 AC2, AC4): the grading wording follows the account language; legal words stay Indonesian.
beforeEach(() => setLanguage("en"));

describe("grading view labels in English", () => {
  it("names the score groups, paths and attempt sources", () => {
    expect([scoreGroupLabel("dev"), scoreGroupLabel("test"), scoreGroupLabel("combined")]).toEqual(["Dev", "Test", "Combined"]);
    expect([scorePathLabel("deterministic"), scorePathLabel("quality"), scorePathLabel("format")]).toEqual([
      "Deterministic",
      "LLM quality",
      "LLM format",
    ]);
    expect([attemptSourceLabel("automatic"), attemptSourceLabel("manual")]).toEqual(["Automatic", "Manual"]);
  });

  it("explains each score path and keeps the legal word Pasal in English", () => {
    expect(scoreHelp("deterministic", "v1")).toContain("Pasal");
    expect(scoreHelp("quality", "Version 1")).toBe(
      "LLM judge score for answer quality, from the quality judge prompt in rubric Version 1. The value is 0.00 to 1.00: the share of case criteria that are met.",
    );
  });

  it("names the reasons in English and keeps an unknown code as it is", () => {
    expect(reasonLabel("regulation_not_cited")).toBe("Regulation not cited");
    expect(reasonLabel("article_not_cited")).toBe("Pasal not cited");
    expect(reasonLabel("unknown_code")).toBe("unknown_code");
  });

  it("builds English attempt and masked case rows without touching the case title", () => {
    const attempt = toAttemptRow(gradedAttempt({ repetition_no: 2, is_technical_disruption: true }));
    const masked = toCaseRow(gradedCase({ masked: true }));
    const open = toCaseRow(gradedCase());

    expect(attempt.label).toBe("Attempt 2");
    expect(attempt.note).toBe("Not graded: technical disruption");
    expect(masked.title).toBe("Test case hidden");
    expect(open.title).toBe("Kasus contoh A");
  });
});

describe("grading estimate in English", () => {
  it("names the estimate rows and marks the active version", () => {
    const view = toEstimateView(gradeEstimate(), { activeVersion: true });

    expect(view.rows.map((row) => row.label)).toEqual([
      "Rubric version",
      "Number of attempts",
      "Estimated cost",
      "Remaining monthly judge budget",
    ]);
    expect(view.rows[0].value).toContain("active");
  });
});

describe("grading messages in English", () => {
  it("translates the grade, estimate and list errors, and falls back for unknown codes", () => {
    expect(gradeErrorMessage(new ApiError(409, "SESSION_ARCHIVED"))).toBe("An archived session cannot be graded.");
    expect(gradeErrorMessage(new Error("x"))).toBe("Grading failed. Try again.");
    expect(estimateErrorMessage(new ApiError(422, "JUDGE_NOT_CONFIGURED"))).toBe(
      "This session has no LLM judge and none has been chosen.",
    );
    expect(estimateErrorMessage(new Error("x"))).toBe("The cost estimate could not be loaded. Try again.");
    expect(sessionsErrorMessage(new Error("x"))).toBe("Could not load the list of graded sessions. Try again.");
    expect(runsErrorMessage(new ApiError(403, "FORBIDDEN"))).toBe("The grading history can only be seen by an Admin. Reload the page.");
    expect(progressErrorMessage(new Error("x"))).toBe("Could not load the grading progress. Try again.");
  });

  it("explains a failed grading and always says nothing was saved", () => {
    expect(gradingFailureMessage("judge_budget_exhausted")).toBe(
      "The monthly budget of the LLM judge product is used up. Add budget on the AI Products page or choose another judge. No results were saved.",
    );
    expect(gradingFailureMessage(null)).toBe("No results were saved.");
  });

  it("names the retry dialog, the unknown judge, the missing judge and the run status in English", () => {
    expect(retryGradingDialog()).toEqual({ title: "Try grading this session again?", confirmLabel: "Retry grading" });
    expect(judgeLabel({ name: null, model_version: null } as never)).toBe("Unknown judge");
    expect(resultJudgeText(null)).toBe("not recorded");
    expect(reportRunStatusLabel(gradedRunItem({ status: "failed" }))).toBe("Grading failed");
    expect(reportRunStatusLabel(gradedRunItem({ is_latest: true }))).toBe("Latest");
    expect(reportRunStatusLabel(gradedRunItem({ is_latest: false }))).toBe("Previous");
  });
});
