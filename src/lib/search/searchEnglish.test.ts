import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";

import { searchGroupHeading, toGroups } from "./searchResults";

// SCRUM-358 (PBI-26 AC2): the search group names and the session kind follow the account language.
beforeEach(() => setLanguage("en"));

describe("search results in English", () => {
  it("names the groups and the session kind in English and keeps the hit labels as written", () => {
    const groups = toGroups(
      {
        suites: [{ id: "s-1", label: "Suite Pidana Dasar", archived: false }],
        cases: [{ id: "c-1", label: "Pencurian ringan", archived: false, case_code: "PID-001" }],
        sessions: [{ id: "r-1", label: "Sesi Oktober", archived: false, session_type: "manual", destination: "manual_detail" }],
      } as never,
      "admin",
    );

    expect(groups.map((group) => group.heading)).toEqual(["Suites", "Cases", "Measurement sessions"]);
    expect(groups[2].rows[0]).toMatchObject({ label: "Sesi Oktober", meta: "Manual" });
    expect(groups[1].rows[0]).toMatchObject({ label: "Pencurian ringan", meta: "PID-001" });
  });

  it("names a group by its key in the language asked for", () => {
    expect(searchGroupHeading("sessions", "id")).toBe("Sesi pengukuran");
    expect(searchGroupHeading("sessions", "en")).toBe("Measurement sessions");
  });
});
