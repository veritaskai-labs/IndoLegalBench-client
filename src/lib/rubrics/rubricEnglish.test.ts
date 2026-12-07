import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { makeRubricSummary } from "@/test/rubricFixtures";

import { olderRunNote, toRunRow, versionText } from "./gradingRun";
import { regradeUnavailableText } from "./regradeRules";
import { createErrorMessage, loadErrorMessage } from "./rubricErrors";
import { createEmptyDraft } from "./rubricDraft";
import {
  formSections,
  graderPathLabel,
  passingSummary,
  problemSummary,
  requiredProblems,
  saveSummaryRows,
} from "./rubricFormCheck";
import { rubricHelp, rubricPlaceholder } from "./rubricHelpText";
import { toVersionRow, versionRangeText } from "./rubricVersion";

// SCRUM-358 (PBI-26 AC2): the grading rubric wording follows the account language.
beforeEach(() => setLanguage("en"));

describe("rubric rules in English", () => {
  it("names a version row and its status", () => {
    const row = toVersionRow(makeRubricSummary({ version_no: 3, is_active: false }));

    expect(row.title).toBe("Version 3");
    expect(row.statusLabel).toBe("Inactive");
    expect(toVersionRow(makeRubricSummary({ is_active: true })).statusLabel).toBe("Active");
    expect(versionRangeText({ from: 1, to: 5, total: 12 })).toBe("Showing 1–5 of 12 versions · newest on top");
  });

  it("translates the create errors, keeping the reason from the server as written", () => {
    expect(createErrorMessage(new ApiError(403, "FORBIDDEN"))).toBe("Your role may no longer create rubric versions. Reload the page.");
    expect(createErrorMessage(new ApiError(422, "X"))).toBe("The rubric form is not valid yet. Check the marked fields again.");
    expect(createErrorMessage(new ApiError(422, "X", "Alasan dari server."))).toBe("Alasan dari server.");
    expect(createErrorMessage(new Error("x"))).toBe("The rubric version could not be saved. Try again.");
    expect(loadErrorMessage()).toBe("The list of rubric versions could not be loaded. Check the connection, then try again. The rubric data is unchanged.");
  });

  it("explains each field in English", () => {
    expect(rubricHelp().effectiveDate).toBe("The date this rubric version starts to be used for grading.");
    expect(rubricPlaceholder().aspectName).toBe("Example: Conclusion");
  });

  it("explains why a re-grade is not available, in English", () => {
    expect(regradeUnavailableText("no_rubric")).toBe("There is no rubric version yet. Create a rubric version first on the Rubric page.");
    expect(regradeUnavailableText("never_graded")).toBe("This session has never been graded. Use the Grade button first.");
  });

  it("names the run rows and the older results note in English", () => {
    expect(versionText("v2")).toBe("Version 2");
    expect(versionText("legacy")).toBe("legacy");
    expect(olderRunNote("2026-11-18T03:00:00Z")).toBe("Showing the grading of Nov 18, 2026, 10:00 WIB, not the latest one.");
    const row = toRunRow({
      grading_run_id: "r-1",
      kind: "regrade",
      status: "completed",
      rubric_version: "v1",
      triggered_at: "2026-11-18T03:00:00Z",
      is_latest: true,
      judge: null,
    } as never);
    expect(row.kindLabel).toBe("Re-grade");
    expect(row.statusLabel).toBe("Completed");
    expect(row.judgeLabel).toBe("Judge not recorded");
  });
});

describe("rubric form checks in English", () => {
  it("lists what is missing, by section, in English", () => {
    const draft = createEmptyDraft();
    const problems = requiredProblems(draft);
    const sections = formSections(draft, problems);

    expect(problems[0].message).toBe("Fill in the effective date.");
    expect(sections.map((section) => section.title)).toEqual(["Version information", "Judge prompts", "Score scale", "Aspect 1"]);
    expect(problemSummary(sections)).toMatch(/required fields are empty in Version information, Judge prompts, Score scale and Aspect 1\. The version has not been saved\.$/);
  });

  it("writes the pass summary and the save summary in English", () => {
    const draft = createEmptyDraft();

    expect(passingSummary(draft.levels)).toMatch(/^Pass: .*\. Fail: .*\.$/);
    expect(saveSummaryRows(draft).map((row) => row.label)).toEqual(["Effective from", "Approver", "Passing scores", "Aspects"]);
    expect(graderPathLabel("llm")).toBe("LLM judge");
    expect(graderPathLabel("deterministic")).toBe("Deterministic");
  });
});
