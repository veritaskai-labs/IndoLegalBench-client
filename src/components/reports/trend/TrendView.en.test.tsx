import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import type { TrendGateway } from "@/lib/reports/trend/trendApi";
import { eligibleSession } from "@/test/reportFixtures";
import { trendPoint, trendRead } from "@/test/trendFixtures";

import { TrendView } from "./TrendView";

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("@/lib/browserDownload", () => ({ saveBlob: vi.fn() }));

const get = vi.fn();
const pdf = vi.fn();
const eligibleSessions = vi.fn();

function renderView() {
  return render(<TrendView trendGateway={{ get, pdf } as unknown as TrendGateway} reportsGateway={{ eligibleSessions }} />);
}

beforeEach(() => {
  setLanguage("en");
  get.mockReset().mockResolvedValue(trendRead());
  pdf.mockReset().mockResolvedValue(new Blob(["%PDF"]));
  eligibleSessions.mockReset().mockResolvedValue([eligibleSession({ product_id: "p-a", product_name: "AiYU" })]);
  useAuthMock.mockReset().mockReturnValue({
    status: "authenticated",
    user: { id: "u-1", name: "Uji", email: "u@veritask.test", role: "admin" },
  });
});

// SCRUM-358 (PBI-26 AC2, AC5): the trend screen follows the account language.
describe("TrendView in English", () => {
  it("names the breadcrumb steps in English", async () => {
    renderView();

    const breadcrumb = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Reports" })).toHaveAttribute("href", "/reports");
    expect(within(breadcrumb).getByText("Product quality trend")).toHaveAttribute("aria-current", "page");
  });

  it("names the heading, the filters and the options in English", async () => {
    renderView();

    expect(await screen.findByRole("heading", { level: 1, name: "Product quality trend" })).toBeInTheDocument();
    for (const label of ["Product", "Metric", "Time range", "Case type"]) {
      expect(await screen.findByLabelText(label)).toBeInTheDocument();
    }
    const metric = screen.getByLabelText("Metric");
    expect(within(metric).getByRole("option", { name: "Total score" })).toBeInTheDocument();
    expect(within(screen.getByLabelText("Time range")).getByRole("option", { name: "3 months" })).toBeInTheDocument();
  });

  it("names the table, the chart legend and the PDF button in English with English month names", async () => {
    get.mockResolvedValue(
      trendRead({
        points: [
          trendPoint({ month: "2026-08-01", label: "Sesi Agustus", value: "0.80" }),
          trendPoint({ month: "2026-09-01", label: "Sesi September", value: "0.85", breaks: ["JUDGE_MODEL"] }),
        ],
      }),
    );
    renderView();

    const table = await screen.findByRole("table", { name: "Total score AiYU per month" });
    expect(within(table).getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
      "Month",
      "Sessions",
      "Score",
      "Shared cases",
      "Notes",
    ]);
    expect(within(table).getByText("Aug 2026")).toBeInTheDocument();
    expect(within(table).getByText("Different judge model")).toBeInTheDocument();
    expect(screen.getByText("Solid line")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeInTheDocument();
  });

  it("explains a single month and an empty trend in English", async () => {
    get.mockResolvedValueOnce(trendRead({ points: [trendPoint({ month: "2026-08-01" })] }));
    const { unmount } = renderView();
    expect(await screen.findByRole("note")).toHaveTextContent("A trend needs data from at least two months. The data of Aug 2026 is already in the table below.");
    unmount();

    get.mockResolvedValueOnce(trendRead({ points: [] }));
    renderView();
    expect(await screen.findByText("No trend yet")).toBeInTheDocument();
  });

  it("shows the English loading text and the empty product state", async () => {
    eligibleSessions.mockResolvedValue([]);
    renderView();

    expect(await screen.findByText("No product has been measured yet")).toBeInTheDocument();
  });
});
