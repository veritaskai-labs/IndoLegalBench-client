import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";

import { canRetryDrilldown, drilldownErrorMessage, notGradedLabel, reportTrail } from "./drilldownRules";
import {
  devScoresMessage,
  productLabelsText,
  publishedListErrorMessage,
  publishErrorMessage,
  replaceCandidateLabel,
  replaceCandidatesErrorMessage,
  versionLabel,
} from "./publicationRules";

// SCRUM-358 (PBI-26 AC2): the drill-down and publication wording follows the account language.
beforeEach(() => setLanguage("en"));

describe("drill-down wording in English", () => {
  it("names the breadcrumb steps in English and keeps the report title as written", () => {
    // Arrange + Act
    const steps = reportTrail("r-1", "Perbandingan November");

    // Assert
    expect(steps.map((step) => step.label)).toEqual(["Reports", "Comparison reports", "Perbandingan November"]);
  });

  it("falls back to a distinct English name while the report title is not loaded", () => {
    expect(reportTrail("r-1", null)[2].label).toBe("Report details");
  });

  it("tells a hidden or missing report apart from a temporary failure", () => {
    expect(drilldownErrorMessage(new ApiError(404, "REPORT_NOT_FOUND"))).toBe(
      "The data behind this number was not found, or you do not have access to open it.",
    );
    expect(drilldownErrorMessage(new Error("network"))).toBe("Could not load the drill-down data. Try again.");
  });

  it("asks a closed case to be requested by email, in English", () => {
    const message = drilldownErrorMessage(new ApiError(403, "CASE_CONTENT_FORBIDDEN"));

    expect(message).toBe(
      "The content of a closed case cannot be opened with your role. To get the case content, email indolegalbench@veritask.ai.",
    );
  });

  it("keeps the server sentence for a closed case untouched", () => {
    const failure = new ApiError(403, "CASE_CONTENT_FORBIDDEN", "Isi kasus ini tertutup.");

    expect(drilldownErrorMessage(failure)).toBe("Isi kasus ini tertutup.");
  });

  it("offers Try again only for the English temporary failure message", () => {
    expect(canRetryDrilldown(drilldownErrorMessage(new Error("network")))).toBe(true);
    expect(canRetryDrilldown(drilldownErrorMessage(new ApiError(404, "REPORT_NOT_FOUND")))).toBe(false);
  });

  it("marks a technical failure as not graded, never as zero", () => {
    expect(notGradedLabel()).toBe("Not graded");
  });
});

describe("publication wording in English", () => {
  it("explains why a dev-score report cannot be published", () => {
    expect(devScoresMessage()).toBe(
      "This report contains dev scores, so it cannot be published. Create a report with Test values to publish it.",
    );
  });

  it.each([
    ["REPORT_NOT_PUBLISHABLE", 409, "This report is already published, or the selected version has been replaced. Close the dialog and reload the page."],
    ["PUBLICATION_NOT_FOUND", 404, "The selected published version no longer exists. Close the dialog and choose again."],
    [
      "REPORT_PRODUCTS_MISMATCH",
      409,
      "The replacement report must compare the same products as the version it replaces. Close the dialog and choose again.",
    ],
  ])("translates the server rejection %s", (code, status, message) => {
    expect(publishErrorMessage(new ApiError(status, code))).toBe(message);
  });

  it("translates the plain statuses and the unknown failure", () => {
    expect(publishErrorMessage(new ApiError(404, "X"))).toBe("Report not found.");
    expect(publishErrorMessage(new ApiError(403, "X"))).toBe("Only Admins can publish reports.");
    expect(publishErrorMessage(new Error("boom"))).toBe("The report could not be published. Try again.");
  });

  it("labels versions, products and the two list errors in English", () => {
    expect(versionLabel(2)).toBe("Version 2");
    expect(productLabelsText(["AiYU", "Produk B"])).toBe("AiYU, Produk B");
    expect(productLabelsText([])).toBe("No products");
    expect(publishedListErrorMessage()).toBe("Could not load the published reports. Try again.");
    expect(replaceCandidatesErrorMessage()).toBe("Could not load the reports with the same products. Try again.");
  });

  it("writes a replacement candidate with created or published and an English date", () => {
    const saved = replaceCandidateLabel({
      title: "Perbandingan A",
      version_no: null,
      product_labels: ["AiYU"],
      date: "2026-11-18T03:00:00Z",
    });
    const published = replaceCandidateLabel({
      title: "Perbandingan A",
      version_no: 2,
      product_labels: ["AiYU"],
      date: "2026-11-18T03:00:00Z",
    });

    expect(saved).toBe("Perbandingan A · AiYU · created Nov 18, 2026");
    expect(published).toBe("Perbandingan A (Version 2) · AiYU · published Nov 18, 2026");
  });
});
