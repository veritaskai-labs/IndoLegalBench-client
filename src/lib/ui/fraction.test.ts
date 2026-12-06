import { describe, expect, it } from "vitest";
import { parseFraction } from "./fraction";

describe("parseFraction", () => {
  it.each([
    ["1/4 kasus", [1, 4]],
    ["3 / 10", [3, 10]],
    ["12/20 lolos", [12, 20]],
    ["Skor:3\t/\t5", [3, 5]],
  ])("reads %j", (text, expected) => {
    expect(parseFraction(text)).toEqual(expected);
  });

  it("reads a decimal with a dot or a comma on either side", () => {
    expect(parseFraction("1,5/2.5")).toEqual([1.5, 2.5]);
  });

  it("keeps only the last decimal part before the slash", () => {
    expect(parseFraction("1.22.34/5")).toEqual([22.34, 5]);
  });

  it("ignores a separator after the denominator that no digit follows", () => {
    expect(parseFraction("4/8, sisanya")).toEqual([4, 8]);
  });

  it("skips a slash without numbers on both sides and reads the next one", () => {
    expect(parseFraction("dan/atau 2/3")).toEqual([2, 3]);
  });

  it.each(["120 kasus", "65%", "a / b", "/4", "3/", "4./8", ""])("returns null for %j", (text) => {
    expect(parseFraction(text)).toBeNull();
  });

  it("stays fast on a long run of digits without a slash", () => {
    const started = performance.now();
    expect(parseFraction("9".repeat(100_000))).toBeNull();
    expect(performance.now() - started).toBeLessThan(200);
  });
});
