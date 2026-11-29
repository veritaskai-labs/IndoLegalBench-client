import { describe, expect, it } from "vitest";

import { sessionColumns } from "./sessionColumns";

// SCRUM-393 (usability test 29 Nov): the session table shows what makes two sessions comparable. Dev case counts are
// internal, so only Admin and Developer AI get the total and dev columns (server #180 leaves the numbers out too).
describe("sessionColumns (SCRUM-393)", () => {
  const shared = ["session", "product", "judge", "rubric", "suites"] as const;

  it("Positif: Admin sees every column, in the order of the ticket", () => {
    expect(sessionColumns("admin")).toEqual([...shared, "total", "dev", "test"]);
  });

  it("Positif: Developer AI sees the dev and total columns too", () => {
    expect(sessionColumns("developer_ai")).toEqual([...shared, "total", "dev", "test"]);
  });

  it("Negatif: Viewer only sees the test count", () => {
    expect(sessionColumns("viewer")).toEqual([...shared, "test"]);
  });

  it("Negatif: Contributor only sees the test count", () => {
    expect(sessionColumns("contributor")).toEqual([...shared, "test"]);
  });

  it("Edge: an unknown role (still loading) gets the smallest set, never the dev columns", () => {
    expect(sessionColumns(null)).toEqual([...shared, "test"]);
  });
});
