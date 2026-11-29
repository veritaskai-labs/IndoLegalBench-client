import { describe, expect, it } from "vitest";
import { sourceFiles, violations } from "@/test/sourceFiles";

// Not a page title of the signed-in app, or a heading that must stay a different size.
const EXEMPT: Record<string, string> = {
  "src/app/page.tsx": "landing page, redesigned in SCRUM-394",
  "src/app/login/LoginView.tsx": "login page, redesigned in SCRUM-394",
  "src/app/auth/done/AuthDoneHandler.tsx": "sign-in callback screen, not an app page",
  "src/app/forbidden/ForbiddenView.tsx": "standalone error screen",
  "src/components/PlaceholderPage.tsx": "placeholder for routes that are not built yet",
  "src/components/runs/MarkdownAnswer.tsx": "renders a heading that came from a model answer, not a page title",
  "src/components/ui/PageTitle.tsx": "the shared title itself",
  "src/app/(protected)/admin/reviews/page.tsx": "text-3xl on a phone so the title fits next to its action",
  "src/components/rubrics/RubricVersionForm.tsx": "text-3xl on a phone so the title fits next to its action",
};

const isTitleTag = (line: string) => /<h1(\s|>|$)/.test(line) && !/^\s*(\{\/\*|\/\/|\*)/.test(line);
const files = sourceFiles("src");
const rawTitles = violations(
  files.filter((file) => !(file.path in EXEMPT)),
  isTitleTag,
);

describe("judul halaman seragam di semua tab (PBI-25 AC10)", () => {
  it("setiap judul halaman memakai PageTitle, bukan <h1> dengan kelas sendiri", () => {
    expect(rawTitles).toEqual([]);
  });

  it("pengecualian hanya untuk file yang memang punya <h1>", () => {
    const withH1 = new Set(
      violations(files, isTitleTag).map((hit) => hit.slice(0, hit.lastIndexOf(":"))),
    );
    const stale = Object.keys(EXEMPT).filter((path) => path !== "src/components/ui/PageTitle.tsx" && !withH1.has(path));

    expect(stale).toEqual([]);
  });
});
