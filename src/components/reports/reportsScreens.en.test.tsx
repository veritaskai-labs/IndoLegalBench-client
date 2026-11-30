import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import type { ReportsGateway } from "@/lib/reports/reportsApi";
import { session } from "@/test/authMock";
import { firstReport } from "@/test/reportFixtures";

import { ProductLabelPreview } from "./comparison/ProductLabelPreview";
import { ProductListCell } from "./comparison/ProductListCell";
import { ProductMappingPanel } from "./comparison/ProductMappingPanel";
import { ReportDocument } from "./comparison/ReportDocument";
import { ReportPdfActions } from "./comparison/ReportPdfActions";
import { SavedReportList } from "./comparison/SavedReportList";
import { ValidationMessage } from "./comparison/ValidationMessage";
import { InfoTip } from "./comparison/InfoTip";
import { ReportsOverview } from "./ReportsOverview";

vi.mock("@/hooks/useAuth", async () => await import("@/test/authMock"));
vi.mock("@/hooks/useGradedSessions", () => ({ useGradedSessions: () => ({ status: "loading" }) }));

// SCRUM-358 (PBI-26 AC2, AC5): the report screens follow the account language.
beforeEach(() => {
  setLanguage("en");
  session.role = "admin";
});

function gateway(overrides: Partial<ReportsGateway> = {}): ReportsGateway {
  return {
    list: vi.fn().mockResolvedValue([]),
    detail: vi.fn(),
    pdf: vi.fn().mockResolvedValue(new Blob(["%PDF"])),
    eligibleSessions: vi.fn(),
    create: vi.fn(),
    validate: vi.fn(),
    ...overrides,
  };
}

describe("ReportsOverview in English", () => {
  it("names the heading, the sections and the links in English", () => {
    render(<ReportsOverview />);

    expect(screen.getByRole("heading", { level: 1, name: "Reports" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open comparison reports" })).toHaveAttribute("href", "/reports/comparisons");
    expect(screen.getByRole("link", { name: "Open published reports" })).toHaveAttribute("href", "/reports/published");
    expect(screen.getByRole("link", { name: "Open the quality trend" })).toHaveAttribute("href", "/reports/trend");
    expect(screen.getByRole("heading", { name: "Product quality trend" })).toBeInTheDocument();
  });
});

describe("ReportDocument in English", () => {
  it("shows the document in the account language with the English guide and table controls", async () => {
    const user = userEvent.setup();
    render(<ReportDocument report={firstReport()} scoreHref={(id) => `/x/${id}`} />);

    expect(screen.getByRole("article")).toHaveAttribute("lang", "en");
    expect(screen.getByText("How to read this report")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader", { name: /Rank/ }).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole("button", { name: "Show all columns" })[0]);
    expect(screen.getAllByRole("button", { name: "Fewer columns" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /View cases/ }).length).toBeGreaterThan(0);
  });
});

describe("SavedReportList in English", () => {
  it("names the heading, columns, create link and empty state in English", async () => {
    render(<SavedReportList gateway={gateway()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Comparison reports" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create report" })).toHaveAttribute("href", "/reports/comparisons/new");
    expect(screen.getByRole("status")).toHaveTextContent("Loading the report list…");
    expect(await screen.findByText("No saved reports yet")).toBeInTheDocument();
  });

  it("shows status, scope and the created date in English", async () => {
    const list = vi.fn().mockResolvedValue([
      { id: "r-1", title: "Perbandingan A", score_scope: "test", has_dev_scores: false, status: "published", created_by: "u", created_at: "2026-11-18T03:00:00Z", products: ["AiYU"] },
    ]);
    render(<SavedReportList gateway={gateway({ list })} />);

    const row = (await screen.findByRole("rowheader", { name: "Perbandingan A" })).closest("tr") as HTMLElement;
    expect(within(row).getByText("Published")).toBeInTheDocument();
    expect(within(row).getByText("Nov 18, 2026")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Case type" })).toBeInTheDocument();
    // SCRUM-396: the title is plain text and the report opens from an eye icon in the Actions column.
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Open report Perbandingan A" })).toHaveAttribute("href", "/reports/comparisons/r-1");
  });
});

describe("ReportPdfActions in English", () => {
  it("names the PDF buttons and the unsupported hint in English", () => {
    const { unmount } = render(<ReportPdfActions reportId="r-1" gateway={gateway()} canPreview />);
    expect(screen.getByRole("button", { name: "Preview PDF" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeInTheDocument();
    unmount();

    render(<ReportPdfActions reportId="r-1" gateway={gateway()} canPreview={false} />);
    expect(screen.getByText("PDF preview is not supported on this device.")).toBeInTheDocument();
  });
});

describe("small report parts in English", () => {
  it("names the product mapping panel, the label preview, the product list and the tips in English", () => {
    const { container } = render(
      <>
        <ProductMappingPanel mapping={[{ label: "Product A", real_name: null }]} />
        <ProductLabelPreview mode="code" productNames={[]} />
        <ProductListCell labels={["A", "B", "C", "D"]} />
        <ValidationMessage level="warning">x</ValidationMessage>
        <InfoTip label="Rank" text="t" />
      </>,
    );

    expect(screen.getByRole("heading", { name: "Product code mapping" })).toBeInTheDocument();
    expect(screen.getByText("Product not available")).toBeInTheDocument();
    expect(screen.getByText("Choose sessions to see the label preview.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+2 more products" })).toBeInTheDocument();
    expect(screen.getByText("Warning:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Explanation of Rank" })).toBeInTheDocument();
    expect(container).not.toHaveTextContent("Pemetaan");
  });
});
