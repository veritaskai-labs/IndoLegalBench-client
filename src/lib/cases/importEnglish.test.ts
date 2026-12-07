import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";

import { importErrorMessage, isFileRejected } from "./importErrors";
import { guideColumns, jsonFormatReason, jsonListColumns } from "./importGuide";
import { precheckFile } from "./importRules";
import { emptyFilterMessage, filterLabel, importFilters, statusLabel } from "./importSummary";

// SCRUM-358 (PBI-26 AC2, AC4): the CSV import wording follows the account language; example data and legal terms stay.
beforeEach(() => setLanguage("en"));

describe("import rules and errors in English", () => {
  it("checks the file before upload with English sentences", () => {
    expect(precheckFile(null)).toBe("Choose a CSV file to import.");
    expect(precheckFile(new File(["x"], "kasus.txt"))).toBe(
      "The file must be a .csv. From Google Sheets: File > Download > Comma Separated Values (.csv).",
    );
    expect(precheckFile(new File([], "kasus.csv"))).toBe("The file is empty. Export it again from Google Sheets.");
    expect(precheckFile(new File(["x"], "kasus.csv"))).toBeNull();
  });

  it("explains a whole file rejection in English unless the server sent its own sentence", () => {
    expect(importErrorMessage(new ApiError(422, "IMPORT_FILE_NOT_UTF8"))).toBe(
      "The file must be UTF-8 encoded. Export it again from Google Sheets.",
    );
    expect(importErrorMessage(new ApiError(422, "IMPORT_TOO_MANY_ROWS"))).toBe(
      "The file has more than 500 case rows. Split it into several files.",
    );
    expect(importErrorMessage(new ApiError(422, "IMPORT_HEADER_MISMATCH", "Header dari server."))).toBe("Header dari server.");
    expect(isFileRejected(new ApiError(422, "IMPORT_FILE_EMPTY"))).toBe(true);
  });

  it("explains the other failures in English", () => {
    expect(importErrorMessage(new ApiError(403, "FORBIDDEN"))).toBe("Only Contributors and Admins may import cases.");
    expect(importErrorMessage(new ApiError(413, "X"))).toBe("The file is too large. Split it into several files.");
    expect(importErrorMessage(new ApiError(500, "X"))).toBe("The import failed because of a server error. Try again.");
    expect(importErrorMessage(new TypeError("fetch"))).toContain("Cannot reach the server.");
    expect(importErrorMessage(new Error("x"))).toBe("Something went wrong. Try again.");
  });
});

describe("import guide and summary in English", () => {
  it("explains the template columns in English and keeps the example data as written", () => {
    const columns = guideColumns();
    const legal = columns.find((column) => column.name === "legal_refs");

    expect(columns[0].meaning).toBe("The title of the case.");
    expect(legal?.meaning).toContain("JSON list");
    expect(legal?.example).toBe('["Pasal 1 Undang-Undang Contoh", "Contoh rujukan kedua"]');
    expect(jsonListColumns().map((column) => column.name)).toEqual(["legal_refs", "must_contain", "must_not_contain"]);
    expect(jsonFormatReason()).toContain("read as a JSON list");
  });

  it("names the row statuses, the filters and the empty messages in English", () => {
    expect(statusLabel("created")).toBe("Created");
    expect(statusLabel("failed")).toBe("Failed");
    expect(statusLabel("skipped")).toBe("Skipped");
    expect(importFilters().map((filter) => filterLabel(filter))).toEqual(["All", "Failed", "Skipped", "Created"]);
    expect(emptyFilterMessage("failed")).toBe("No rows failed.");
    expect(emptyFilterMessage("created")).toBe("No case was created.");
  });
});
