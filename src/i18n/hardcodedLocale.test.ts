/**
 * PBI-26 AC5 (SCRUM-359 QA): dates and numbers follow the chosen language. A formatter that names a locale
 * ("id-ID", or toLocaleString() with the browser's) must pick it from the current language, or it shows
 * Indonesian numbers to an English account.
 */
import { describe, expect, it } from "vitest";
import { filesWith, sourceFiles, violations } from "@/test/sourceFiles";

const LOCALE_TAG = /["'](?:id|en)-[A-Z]{2}["']|\.toLocale(?:Date|Time)?String\(\s*\)/;
const READS_LANGUAGE = /\b(?:getLanguage|useLanguage|useI18n|useText|Language|ReportLanguage|Locale)\b/;

// Still Indonesian in every language. Delete the entry once its fix lands; the last test fails until you do.
const KNOWN: Record<string, string> = {
  "src/components/reviews/CommentDiscussion.tsx": "SCRUM-357 (#141)",
  "src/lib/runs/callDetail.ts": "SCRUM-357 (#141)",
  "src/lib/runs/sessionErrors.ts": "SCRUM-357 (#141)",
  "src/lib/runs/sessionProgress.ts": "SCRUM-357 (#141)",
  "src/lib/reports/trend/trendChart.ts": "SCRUM-358, monthLabel on the trend chart axis",
};

// shortcut: per file, so a file that reads the language once can still hardcode a tag elsewhere; upgrade to a
// per-call check if that ever slips through review.
const found = violations(
  sourceFiles("src").filter((file) => !READS_LANGUAGE.test(file.lines.join("\n"))),
  (line) => LOCALE_TAG.test(line),
);

describe("locale tags follow the chosen language (PBI-26 AC5)", () => {
  it("every file that names a locale reads the current language", () => {
    expect(found.filter((hit) => !Object.keys(KNOWN).some((file) => hit.startsWith(`${file}:`)))).toEqual([]);
  });

  it("the known list is still accurate", () => {
    expect(filesWith(found)).toEqual(new Set(Object.keys(KNOWN)));
  });
});
