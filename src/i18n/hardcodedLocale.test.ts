// PBI-26 AC5: a formatter that names a locale must pick it from the current language.
import { describe, expect, it } from "vitest";
import { sourceFiles, violations } from "@/test/sourceFiles";

const LOCALE_TAG = /["'](?:id|en)-[A-Z]{2}["']|\.toLocale(?:Date|Time)?String\(\s*\)/;
const READS_LANGUAGE = /\b(?:getLanguage|useLanguage|useI18n|useText|Language|ReportLanguage|Locale)\b/;

// shortcut: checked per file, not per call; upgrade if a mixed file slips through review.
const found = violations(
  sourceFiles("src").filter((file) => !READS_LANGUAGE.test(file.lines.join("\n"))),
  (line) => LOCALE_TAG.test(line),
);

describe("locale tags follow the chosen language (PBI-26 AC5)", () => {
  it("every file that names a locale reads the current language", () => {
    expect(found).toEqual([]);
  });
});
