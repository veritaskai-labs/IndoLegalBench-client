import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { listAuditActors, listAuditLogs } from "@/lib/audit/auditApi";
import AuditPageComponent from "./page";

vi.mock("@/lib/audit/auditApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audit/auditApi")>();
  return { ...actual, listAuditLogs: vi.fn(), listAuditActors: vi.fn() };
});
const list = vi.mocked(listAuditLogs);
const listActors = vi.mocked(listAuditActors);

beforeEach(() => {
  setLanguage("en");
  list.mockReset();
  listActors.mockReset();
  listActors.mockResolvedValue([]);
});

// SCRUM-386 (PBI-26 AC2): the audit log page follows the language.
describe("audit log page in English", () => {
  it("titles the page, explains the 90 day rule and names both downloads in English", async () => {
    // Arrange
    list.mockResolvedValue({ items: [], total: 0, page: 1, size: 20 });

    // Act
    render(<AuditPageComponent />);

    // Assert
    expect(await screen.findByRole("heading", { level: 1, name: "Activity history" })).toBeInTheDocument();
    expect(screen.getByText(/^Records are kept for 90 days, then deleted automatically/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download CSV" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download PDF" })).toBeInTheDocument();
  });

  it("says in English that no record matches the filter", async () => {
    // Arrange
    list.mockResolvedValue({ items: [], total: 0, page: 1, size: 20 });

    // Act
    render(<AuditPageComponent />);

    // Assert
    expect(await screen.findByText("No audit records")).toBeInTheDocument();
    expect(screen.getByText("No records match this filter yet.")).toBeInTheDocument();
  });

  it("shows the English load failure with an English retry button", async () => {
    // Arrange
    list.mockRejectedValue(new Error("boom"));

    // Act
    render(<AuditPageComponent />);

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the audit records.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
