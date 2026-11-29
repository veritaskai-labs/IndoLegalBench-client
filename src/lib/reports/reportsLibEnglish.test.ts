import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { firstReport, reportResult, reportSession } from "@/test/reportFixtures";

import { codeLabel, labelModeText, previewLabels } from "./labelPreview";
import { reportGuideEntries } from "./reportGuide";
import { reportHighlights } from "./reportHighlights";
import { productColumn, pdfErrorMessage, reportErrorMessage, reportListErrorMessage, reportStatusLabel, scoreScopeLabel } from "./reportRules";
import { reportSections } from "./reportSections";

// SCRUM-358 (PBI-26 AC2, AC4): the report wording follows the account language; legal terms stay Indonesian.
beforeEach(() => setLanguage("en"));

describe("report rules in English", () => {
  it("names the report statuses and the score scopes", () => {
    expect(reportStatusLabel("saved")).toBe("Saved");
    expect(reportStatusLabel("published")).toBe("Published");
    expect(reportStatusLabel("superseded")).toBe("Superseded");
    expect(scoreScopeLabel("dev_test")).toBe("Dev + Test");
  });

  it("separates a hidden report from a temporary failure", () => {
    expect(reportErrorMessage(new ApiError(404, "X"))).toBe("The report was not found, or you do not have access to open it.");
    expect(reportErrorMessage(new Error("net"))).toBe("Could not load the report. Try again.");
    expect(pdfErrorMessage(new Error("net"))).toBe("The PDF could not be loaded. Try again.");
    expect(reportListErrorMessage()).toBe("Could not load the report list. Try again.");
  });

  it("says no products in English when a report has none", () => {
    expect(productColumn([]).full).toBe("No products");
  });
});

describe("report guide in English", () => {
  it("explains every term and keeps the Indonesian legal word Pasal", () => {
    const guide = reportGuideEntries();

    expect(guide.map((entry) => entry.term)).toEqual([
      "Rank",
      "Deterministic score",
      "LLM judge score",
      "Cases graded",
      "Failure rate",
      "Markers",
      "Dev and test scores",
    ]);
    expect(guide[1].text).toContain("Pasal");
  });
});

describe("report highlights in English", () => {
  it("writes the leader sentence in English", () => {
    const rows = reportSections([
      reportSession({ product_label: "AiYU", results: [reportResult({ id: "a", det_score: "0.90", llm_score: "0.50" })] }),
      reportSession({ product_label: "DeepSeek", results: [reportResult({ id: "b", rank: 2, det_score: "0.70", llm_score: "0.50" })] }),
    ])[0].rows;

    const [deterministic, llm] = reportHighlights(rows);

    expect(deterministic.sentence).toBe("AiYU is highest at 0.90. Next DeepSeek 0.70.");
    expect(llm.sentence).toBe("AiYU and DeepSeek tied at 0.50.");
  });
});

describe("label preview in English", () => {
  it("explains both label modes in English", () => {
    expect(labelModeText("real_name").label).toBe("Real name");
    expect(labelModeText("code").label).toBe("Code (anonymous)");
    expect(labelModeText("code").help).toContain("Product A, Product B");
    expect(previewLabels("code", ["AiYU"])[0].label).toBe(codeLabel(0));
    expect(firstReport().title).not.toBe("");
  });
});
