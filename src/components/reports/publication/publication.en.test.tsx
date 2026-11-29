import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import type { PublicationGateway } from "@/lib/reports/publicationApi";
import { session } from "@/test/authMock";
import { devTestReport, firstReport, publishedCandidates, savedCandidates } from "@/test/reportFixtures";

import { PublishedReportList } from "./PublishedReportList";
import { ReportPublishActions } from "./ReportPublishActions";

vi.mock("@/hooks/useAuth", async () => await import("@/test/authMock"));

// SCRUM-358 (PBI-26 AC2): publishing and the published list follow the account language.
beforeEach(() => {
  setLanguage("en");
  session.role = "admin";
});

function gateway(overrides: Partial<PublicationGateway> = {}): PublicationGateway {
  return {
    publish: vi.fn(),
    listPublished: vi.fn().mockResolvedValue([]),
    replaceCandidates: vi.fn().mockResolvedValue(publishedCandidates([])),
    ...overrides,
  };
}

describe("ReportPublishActions in English", () => {
  it("opens the publish dialog with English wording and the way to publish", async () => {
    const user = userEvent.setup();
    render(<ReportPublishActions report={firstReport({ id: "r-1", title: "Perbandingan A" })} gateway={gateway()} onChanged={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(screen.getByRole("heading", { name: "Publish report?" })).toBeInTheDocument();
    expect(screen.getByText(/will appear in the Published reports list/)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Publish as a new report" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Replace the version that is published" })).toBeInTheDocument();
  });

  it("explains in English why a replacement cannot be chosen yet", async () => {
    const user = userEvent.setup();
    render(<ReportPublishActions report={firstReport({ id: "r-1" })} gateway={gateway()} onChanged={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(await screen.findByText("No published report compares the same products yet.")).toBeInTheDocument();
  });

  it("says in English that a dev-score report cannot be published before the click", () => {
    render(<ReportPublishActions report={devTestReport()} gateway={gateway()} onChanged={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
    expect(
      screen.getByText("This report contains dev scores, so it cannot be published. Create a report with Test values to publish it."),
    ).toBeInTheDocument();
  });

  it("offers the replace dialog on a published report with English wording", async () => {
    const user = userEvent.setup();
    const replace = gateway({ replaceCandidates: vi.fn().mockResolvedValue(savedCandidates([])) });
    render(<ReportPublishActions report={firstReport({ status: "published" })} gateway={replace} onChanged={vi.fn()} />);

    expect(screen.getByRole("link", { name: "See the published reports" })).toHaveAttribute("href", "/reports/published");
    await user.click(screen.getByRole("button", { name: "Replace version" }));

    expect(screen.getByRole("heading", { name: "Replace the report version?" })).toBeInTheDocument();
  });

  it("marks a superseded report in English", () => {
    render(<ReportPublishActions report={firstReport({ status: "superseded" })} gateway={gateway()} onChanged={vi.fn()} />);

    expect(screen.getByRole("note")).toHaveTextContent("This report has been replaced by a newer version. This version stays saved.");
  });
});

describe("PublishedReportList in English", () => {
  it("names the heading, the columns and the empty state in English", async () => {
    render(<PublishedReportList gateway={gateway()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Published reports" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading the published reports…");
    expect(await screen.findByText("No published reports yet")).toBeInTheDocument();
  });

  it("lists a version as Version N with an English date", async () => {
    const item = {
      id: "pub-2",
      report_id: "r-2",
      version_no: 2,
      title: "Perbandingan November",
      published_at: "2026-11-18T03:00:00Z",
      published_by: "admin-1",
      product_labels: ["AiYU", "Produk B"],
    };
    render(<PublishedReportList gateway={gateway({ listPublished: vi.fn().mockResolvedValue([item]) })} />);

    expect(await screen.findByRole("columnheader", { name: "Published" })).toBeInTheDocument();
    expect(screen.getByText("Version 2")).toBeInTheDocument();
    expect(screen.getByText("Nov 18, 2026")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open report Perbandingan November" })).toHaveAttribute("href", "/reports/comparisons/r-2");
  });
});
