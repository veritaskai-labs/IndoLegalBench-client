import { describe, expect, it } from "vitest";
import { sourceFiles, violations } from "@/test/sourceFiles";

// SCRUM-390 (usability test 29 Nov): products, measurements and the review queue use the design system blue and black;
// purple (Tailwind indigo, violet, purple) is not part of it. This fails when purple comes back in these areas.
const PURPLE = /(?<![\w-])(?:[a-z-]+:)*[a-z]+(?:-[a-z]+)?-(?:indigo|violet|purple)-\d{2,3}\b/;

const AREAS = [
  "src/app/(protected)/admin/providers",
  "src/app/(protected)/runs",
  "src/app/(protected)/manual-runs",
  "src/app/(protected)/reviews",
  "src/components/providers",
  "src/components/runs",
  "src/components/manual-runs",
  "src/components/measurements",
  "src/components/reviews",
];

const files = [
  ...AREAS.flatMap((dir) => sourceFiles(dir)),
  ...sourceFiles("src/components/ui").filter((file) => file.path.endsWith("/ProviderCard.tsx")),
];

describe("produk, pengukuran, dan antrean tinjauan tanpa warna ungu (SCRUM-390)", () => {
  it("memeriksa semua area yang dimaksud", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("tidak memakai kelas indigo, violet, atau purple", () => {
    expect(violations(files, (line) => PURPLE.test(line))).toEqual([]);
  });

  it("mengenali kelas ungu dengan atau tanpa varian", () => {
    expect(PURPLE.test('className="bg-indigo-600"')).toBe(true);
    expect(PURPLE.test("hover:text-violet-800")).toBe(true);
    expect(PURPLE.test("focus:ring-purple-500")).toBe(true);
    expect(PURPLE.test("border-t-indigo-600")).toBe(true);
    expect(PURPLE.test("bg-accent-wash text-accent-ink")).toBe(false);
  });
});
