import { describe, expect, it } from "vitest";

import {
  breakLabel,
  markerLabel,
  TREND_METRICS,
  TREND_RANGES,
  trendMetricLabel,
  trendRangeLabel,
  trendScopeLabel,
  warningLabel,
} from "./trendLabels";

describe("filter labels", () => {
  // Positive
  it("names every metric the contract offers, with the total first (AC3)", () => {
    // Arrange / Act
    const labels = Object.fromEntries(TREND_METRICS.map((metric) => [metric, trendMetricLabel(metric)]));

    // Assert
    expect(labels).toEqual({ total: "Skor total", deterministic: "Deterministik", llm: "Penilai LLM" });
  });

  // Positive
  it("names every range the contract offers (AC2)", () => {
    expect(Object.fromEntries(TREND_RANGES.map((range) => [range, trendRangeLabel(range)]))).toEqual({ "3m": "3 bulan", "6m": "6 bulan", "12m": "12 bulan", all: "Semua" });
  });

  // Positive
  it("names the case types as All, Test only and Dev only (AC12)", () => {
    expect({ test: trendScopeLabel("test"), dev: trendScopeLabel("dev"), dev_test: trendScopeLabel("dev_test") }).toEqual({
      test: "Test only",
      dev: "Dev only",
      dev_test: "All",
    });
  });
});

describe("breakLabel", () => {
  // Positive
  it.each([
    ["RUBRIC_VERSION", "Versi rubrik penilaian berbeda"],
    ["JUDGE_MODEL", "Model penilai berbeda"],
    ["SUITE_VERSION", "Versi suite atau kasus berbeda"],
    ["MODEL_VERSION_DIFFERS", "Versi model produk berbeda"],
  ])("explains %s in plain Indonesian (AC5)", (code, text) => {
    expect(breakLabel(code)).toBe(text);
  });

  // Edge case
  it("falls back to a generic reason for a code the page does not know yet, without printing the code", () => {
    // Arrange
    const code = "SOMETHING_NEW";

    // Act
    const text = breakLabel(code);

    // Assert
    expect(text).toBe("Data pembanding berbeda");
    expect(text).not.toContain(code);
  });
});

describe("markerLabel", () => {
  // Positive
  it.each([
    ["REPETITIONS_DIFFER", "Jumlah percobaan berbeda"],
    ["TRIAL_SESSION", "Sesi percobaan"],
    ["MANUAL_ANSWER_RANGE_OVER_LIMIT", "Rentang jawaban manual melewati batas"],
  ])("explains %s in plain Indonesian (AC5)", (code, text) => {
    expect(markerLabel(code)).toBe(text);
  });

  // Edge case
  it("falls back to a generic marker for an unknown code", () => {
    expect(markerLabel("SOMETHING_NEW")).toBe("Penanda tambahan");
  });
});

describe("warningLabel", () => {
  // Positive
  it("tells the reader that no line is drawn without shared cases (AC11)", () => {
    expect(warningLabel("NO_SHARED_CASES")).toBe(
      "Tidak ada kasus yang sama antar sesi, jadi garis tren tidak digambar.",
    );
  });

  // Positive
  it.each([
    ["RUBRIC_VERSION_BREAK", "Versi rubrik penilaian berbeda, jadi garis ke bulan yang berubah tidak digambar."],
    ["JUDGE_MODEL_BREAK", "Model penilai berbeda, jadi garis ke bulan yang berubah tidak digambar."],
    ["SUITE_VERSION_BREAK", "Versi suite atau kasus berbeda, jadi garis ke bulan yang berubah tidak digambar."],
  ])("explains why %s leaves the line out in plain Indonesian (AC13)", (code, text) => {
    expect(warningLabel(code)).toBe(text);
  });

  // Edge case
  it("falls back to a generic warning for an unknown code", () => {
    expect(warningLabel("SOMETHING_NEW")).toBe("Ada peringatan pada data tren ini.");
  });
});
