import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { trendPoint, trendRead } from "@/test/trendFixtures";

import { monthLabel } from "./trendChart";
import { breakLabel, markerLabel, trendMetricLabel, trendRangeLabel, warningLabel } from "./trendLabels";
import { pointNotes, trendErrorMessage, trendPdfErrorMessage, trendWarnings } from "./trendRules";

// SCRUM-358 (PBI-26 AC2, AC5): the trend wording and its month names follow the account language.
beforeEach(() => setLanguage("en"));

describe("trend labels in English", () => {
  it("names the metrics and the ranges", () => {
    expect(trendMetricLabel("total")).toBe("Total score");
    expect(trendMetricLabel("deterministic")).toBe("Deterministic");
    expect(trendMetricLabel("llm")).toBe("LLM judge");
    expect(trendRangeLabel("3m")).toBe("3 months");
    expect(trendRangeLabel("all")).toBe("All");
  });

  it("explains why a trend line breaks, and falls back for an unknown code", () => {
    expect(breakLabel("RUBRIC_VERSION")).toBe("Different grading rubric version");
    expect(breakLabel("JUDGE_MODEL")).toBe("Different judge model");
    expect(breakLabel("NEW_CODE")).toBe("Different comparison data");
  });

  it("names the markers and the warnings", () => {
    expect(markerLabel("REPETITIONS_DIFFER")).toBe("Different number of attempts");
    expect(markerLabel("NEW_CODE")).toBe("Extra marker");
    expect(warningLabel("NO_SHARED_CASES")).toBe("The sessions share no cases, so no trend line is drawn.");
    expect(warningLabel("OTHER")).toBe("There is a warning on this trend data.");
  });

  it("explains why a dev trend line is left out", () => {
    expect(warningLabel("RUBRIC_VERSION_BREAK")).toBe("Different grading rubric version, so no line is drawn to the changed month.");
    expect(warningLabel("JUDGE_MODEL_BREAK")).toBe("Different judge model, so no line is drawn to the changed month.");
    expect(warningLabel("SUITE_VERSION_BREAK")).toBe("Different suite or case version, so no line is drawn to the changed month.");
  });

  it("collects the notes of a point and the distinct warnings in English", () => {
    const point = trendPoint({ breaks: ["JUDGE_MODEL"], markers: ["TRIAL_SESSION"] });

    expect(pointNotes(point)).toEqual(["Different judge model", "Trial session"]);
    expect(trendWarnings(trendRead({ warnings: ["NO_SHARED_CASES", "NO_SHARED_CASES"] }))).toEqual([
      "The sessions share no cases, so no trend line is drawn.",
    ]);
  });
});

describe("trend errors in English", () => {
  it("separates the known failures from a temporary one", () => {
    expect(trendErrorMessage(new ApiError(403, "TREND_SCOPE_FORBIDDEN"))).toBe("Your role may only see the trend of test scores.");
    expect(trendErrorMessage(new ApiError(404, "X"))).toBe("Product not found.");
    expect(trendErrorMessage(new Error("net"))).toBe("The trend could not be loaded. Try again.");
    expect(trendPdfErrorMessage(new Error("net"))).toBe("The trend PDF could not be loaded. Try again.");
  });
});

describe("trend month names follow the language", () => {
  it("writes the same month in English and in Indonesian", () => {
    expect(monthLabel("2026-08-01")).toBe("Aug 2026");
    expect(monthLabel("2026-08-01", "id")).toBe("Agu 2026");
  });
});
