import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import type { CaseDirectoryRow } from "@/lib/cases/caseDirectory";
import { CasePreviewDrawer } from "./CasePreviewDrawer";

vi.mock("@/hooks/useCaseDetail", () => ({
  useCaseDetail: () => ({
    status: "ready",
    saved: {
      case_code: "KAS-01",
      version: 2,
      status: "draft",
      split_tag: "dev",
      was_dev: false,
      identity: { title: "Sengketa sewa", question: "Apa akibatnya?", category: null },
      legal_refs: [],
      answer_criteria: {},
      suite_id: "suite-1",
    },
  }),
}));

const row: CaseDirectoryRow = {
  id: "case-1",
  case_code: "KAS-01",
  title: "Sengketa sewa",
  split_tag: "dev",
  origin: "manual",
  masked: false,
  status: "draft",
  completeness_pct: 40,
  updated_at: "2026-11-20T00:00:00Z",
  suite_id: "suite-1",
  suite_name: "Perdata",
  suite_archived: false,
};

describe("CasePreviewDrawer", () => {
  it("names the preview in English and keeps the case title", () => {
    render(
      <LocaleProvider locale="en">
        <CasePreviewDrawer row={row} onClose={vi.fn()} />
      </LocaleProvider>,
    );
    expect(screen.getByRole("heading", { name: "Case preview" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sengketa sewa" })).toBeInTheDocument();
    expect(screen.getByText("Perdata")).toBeInTheDocument();
  });

  // Positive (SCRUM-389): Duplicate is the black primary button, and it runs the duplicate action.
  it("shows Duplikat as the black primary button and runs onDuplicate", async () => {
    // Arrange
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    render(<CasePreviewDrawer row={row} onClose={vi.fn()} onDuplicate={onDuplicate} />);
    const duplicate = screen.getByRole("button", { name: "Duplikat" });

    // Act
    await user.click(duplicate);

    // Assert
    expect(duplicate.className).toContain("bg-ink");
    expect(duplicate.className).not.toContain("indigo");
    expect(onDuplicate).toHaveBeenCalledTimes(1);
  });

  // Negative: a role that may not duplicate gets no Duplikat button at all.
  it("has no Duplikat button when the caller gives no onDuplicate", () => {
    // Act
    render(<CasePreviewDrawer row={row} onClose={vi.fn()} />);

    // Assert
    expect(screen.queryByRole("button", { name: "Duplikat" })).not.toBeInTheDocument();
  });

  // Positive: both close controls leave the preview.
  it("closes from the header button and from the footer button", async () => {
    // Arrange
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CasePreviewDrawer row={row} onClose={onClose} />);

    // Act
    await user.click(screen.getByRole("button", { name: "Tutup pratinjau" }));
    await user.click(screen.getByRole("button", { name: "Tutup" }));

    // Assert
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
