import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { jsonListColumns } from "@/lib/cases/importGuide";
import type { ImportSummary } from "@/types/caseImport";

import { CopyExampleButton } from "./CopyExampleButton";
import { ImportGuide } from "./ImportGuide";
import { ImportSummaryView } from "./ImportSummaryView";
import { ImportUploadForm } from "./ImportUploadForm";
import { JsonFieldsCallout } from "./JsonFieldsCallout";
import { TemplateDownloadButton } from "./TemplateDownloadButton";

vi.mock("@/lib/browserDownload", () => ({ saveBlob: vi.fn() }));

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

beforeEach(() => setLanguage("en"));

const SUMMARY: ImportSummary = {
  batch_id: "b-1",
  file_name: "kasus-lama.csv",
  imported_by: "u-1",
  imported_at: "2026-11-23T14:00:00Z",
  suite_id: "s-1",
  suite_name: "Impor CSV 23 Nov 2026",
  total_rows: 3,
  success_count: 1,
  failed_count: 1,
  skipped_count: 1,
  rows: [
    { row_no: 1, status: "created", case_id: "c-1", case_code: "IMPOR-001", reason: null },
    { row_no: 2, status: "failed", case_id: null, case_code: null, reason: "Kolom legal_refs bukan list JSON." },
    { row_no: 3, status: "skipped", case_id: null, case_code: null, reason: "Sudah ada." },
  ],
} as ImportSummary;

// SCRUM-358 (PBI-26 AC2, AC4): the import screens follow the account language; example data stays Indonesian.
describe("import components in English", () => {
  it("shows the guide in English and keeps the Indonesian example with its legal terms", () => {
    render(<ImportGuide />);

    expect(screen.getByText("Guide to preparing the CSV in Google Sheets")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "CSV template columns" });
    expect(within(table).getAllByRole("columnheader").map((header) => header.textContent)).toEqual(["Column", "Meaning", "Example"]);
    expect(within(table).getByText('["Pasal 1 Undang-Undang Contoh", "Contoh rujukan kedua"]')).toBeInTheDocument();
    expect(within(table).getByText("Contoh judul kasus")).toBeInTheDocument();
    expect(within(table).getByText("(empty)")).toBeInTheDocument();
  });

  it("names the JSON callout, its badge and the copy button in English", async () => {
    stubClipboard(vi.fn().mockResolvedValue(undefined));
    render(<JsonFieldsCallout columns={jsonListColumns()} />);

    expect(screen.getByRole("heading", { name: "Columns that must be a JSON list" })).toBeInTheDocument();
    expect(screen.getAllByText("JSON format").length).toBe(3);
    await userEvent.click(screen.getByRole("button", { name: "Copy the example of legal_refs" }));
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("says in English when copying failed", async () => {
    stubClipboard(vi.fn().mockRejectedValue(new Error("no")));
    render(<CopyExampleButton fieldName="title" text="x" />);

    await userEvent.click(screen.getByRole("button", { name: "Copy the example of title" }));

    expect(await screen.findByText("Copying failed. Select the example and copy it by hand.")).toBeInTheDocument();
  });

  it("names the upload form and its checks in English", async () => {
    const user = userEvent.setup();
    render(<ImportUploadForm gateway={{ upload: vi.fn(), downloadTemplate: vi.fn(), readSummary: vi.fn() } as never} onImported={vi.fn()} />);

    expect(screen.getByText("CSV file")).toBeInTheDocument();
    expect(screen.getByText("No file chosen yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Import" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose a CSV file to import.");
  });

  it("names the template button in English", () => {
    render(<TemplateDownloadButton gateway={{ downloadTemplate: vi.fn() } as never} />);

    expect(screen.getByRole("button", { name: "Download CSV template" })).toBeInTheDocument();
  });

  it("shows the import summary in English with the server reason as written", () => {
    render(<ImportSummaryView summary={SUMMARY} />);

    expect(screen.getByRole("heading", { name: "Import summary" })).toBeInTheDocument();
    for (const label of ["Read", "Created", "Failed", "Skipped"]) expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    expect(screen.getByRole("table", { name: "Result per row" })).toBeInTheDocument();
    expect(screen.getByText("Kolom legal_refs bukan list JSON.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Filter rows" })).toBeInTheDocument();
  });
});
