import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { navForRole } from "@/lib/nav";

import { roleLabel } from "./roleLabel";

// SCRUM-358 (PBI-26 AC2): the menu and the role names follow the account language.
beforeEach(() => setLanguage("en"));

describe("menu in English", () => {
  it("names every group and item an admin sees in English", () => {
    const groups = navForRole("admin");

    expect(groups.map((group) => group.heading)).toEqual(["", "Preparation", "Measurement", "Settings"]);
    expect(groups.flatMap((group) => group.items.map((item) => item.label))).toEqual([
      "Home",
      "Suites and cases",
      "Case review",
      "Grading rubric",
      "AI products",
      "Automatic measurement",
      "Manual measurement",
      "Reports",
      "Users",
      "Activity history",
    ]);
  });

  it("keeps the same menu in Indonesian when asked for it", () => {
    const labels = navForRole("admin", "id").flatMap((group) => group.items.map((item) => item.label));

    expect(labels).toContain("Beranda");
    expect(labels).toContain("Riwayat aktivitas");
  });
});

describe("role names", () => {
  it.each([
    ["contributor", "Contributor", "Kontributor"],
    ["admin", "Admin", "Admin"],
    ["viewer", "Viewer", "Pembaca"],
    ["developer_ai", "Developer AI", "Developer AI"],
  ] as const)("names %s in both languages", (role, english, indonesian) => {
    expect(roleLabel(role)).toBe(english);
    expect(roleLabel(role, "id")).toBe(indonesian);
  });
});
