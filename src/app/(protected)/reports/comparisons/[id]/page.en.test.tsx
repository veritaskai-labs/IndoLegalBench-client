import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import { httpReportsGateway } from "@/lib/reports/reportsApi";
import { session } from "@/test/authMock";
import { firstReport } from "@/test/reportFixtures";

import ComparisonReportPage from "./page";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "r-1" }) }));
vi.mock("@/lib/reports/reportsApi", () => ({
  httpReportsGateway: { list: vi.fn(), detail: vi.fn(), pdf: vi.fn() },
}));
vi.mock("@/hooks/useAuth", async () => await import("@/test/authMock"));
vi.mock("@/lib/reports/publicationApi", () => ({
  httpPublicationGateway: { publish: vi.fn(), listPublished: vi.fn(), replaceCandidates: vi.fn() },
}));

const detail = vi.mocked(httpReportsGateway.detail);

// SCRUM-358 (PBI-26 AC2): the report page follows the account language.
beforeEach(() => {
  setLanguage("en");
  session.role = null;
  detail.mockReset();
});

describe("ComparisonReportPage in English", () => {
  it("names the breadcrumb and the loading text in English", () => {
    detail.mockReturnValue(new Promise(() => {}));

    render(<ComparisonReportPage />);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Reports" })).toHaveAttribute("href", "/reports");
    expect(within(breadcrumb).getByRole("link", { name: "Comparison reports" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading the report…");
  });

  it("shows the English status chip once the report is loaded", async () => {
    detail.mockResolvedValue(firstReport({ status: "saved" }));

    render(<ComparisonReportPage />);

    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });

  it("says a hidden report is not found, in English, without a retry button", async () => {
    detail.mockRejectedValue(new ApiError(404, "REPORT_NOT_FOUND"));

    render(<ComparisonReportPage />);

    expect(await screen.findByText("The report was not found, or you do not have access to open it.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });
});
