import { describe, expect, it } from "vitest";

import { eligibleSession, reportValidation } from "@/test/reportFixtures";
import type { ReportViolation, ReportWarning } from "@/types/reports";

import { checkLines, createProblems, sessionLines, sessionName, sessionProblems, type CheckInput } from "./checkLines";
import type { CreateOutcome } from "./createOutcome";
import { validationView } from "./validationView";

// SCRUM-401: the Pemeriksaan panel shows one line per message and names every session that has it, as the Figma
// frame does ("Sesi ini berjenis Uji Coba: tes pbi 17; Justisio Test.").
describe("sessionLines", () => {
  it("Positif: names every session that shares a message on one line", () => {
    expect(
      sessionLines([
        ["Produk A · Sesi A1", ["Sesi ini berjenis Uji Coba."]],
        ["Produk B · Sesi B1", ["Sesi ini berjenis Uji Coba."]],
      ]),
    ).toEqual(["Sesi ini berjenis Uji Coba: Produk A · Sesi A1; Produk B · Sesi B1."]);
  });

  it("Positif: keeps the order in which the messages first appear", () => {
    expect(
      sessionLines([
        ["A", ["Sesi ini dibatalkan.", "Sesi ini belum dinilai."]],
        ["B", ["Sesi ini belum dinilai."]],
      ]),
    ).toEqual(["Sesi ini dibatalkan: A.", "Sesi ini belum dinilai: A; B."]);
  });

  it("Negatif: gives no line when no session has a message", () => {
    expect(sessionLines([["A", []], ["B", []]])).toEqual([]);
    expect(sessionLines([])).toEqual([]);
  });

  it("Edge: a session that gets the same message twice is named once", () => {
    expect(sessionLines([["A", ["Sesi ini sudah tidak tersedia.", "Sesi ini sudah tidak tersedia."]]])).toEqual([
      "Sesi ini sudah tidak tersedia: A.",
    ]);
  });

  it("Edge: a message without a closing full stop still reads as one sentence", () => {
    expect(sessionLines([["A", ["Session is a trial"]]])).toEqual(["Session is a trial: A."]);
  });
});

describe("sessionName", () => {
  it("joins the product and the session label", () => {
    expect(sessionName(eligibleSession({ product_name: "Produk A", label: "Sesi A1" }))).toBe("Produk A · Sesi A1");
  });
});

const a1 = eligibleSession({ session_id: "a-1", label: "Sesi A1", product_name: "Produk A" });
const b1 = eligibleSession({ session_id: "b-1", label: "Sesi B1", product_id: "p-b", product_name: "Produk B" });
const twoProducts: ReportViolation = {
  kind: "selection",
  code: "NEED_AT_LEAST_TWO_PRODUCTS",
  message: "Pilih sesi dari minimal dua produk untuk dibandingkan.",
};
const cancelled = (sessionId: string): ReportViolation => ({
  kind: "session",
  code: "SESSION_CANCELLED",
  message: "Sesi ini dibatalkan.",
  session_id: sessionId,
});
const trial = (sessionId: string): ReportWarning => ({
  code: "TRIAL_SESSION",
  message: "Sesi ini berjenis Uji Coba.",
  session_id: sessionId,
});
const repetitions: ReportWarning = { code: "REPETITIONS_DIFFER", message: "Jumlah percobaan berbeda." };
const missing: CreateOutcome = { kind: "sessions_missing", sessionIds: ["a-1"] };

function input(overrides: Partial<CheckInput> & { violations?: ReportViolation[]; warnings?: ReportWarning[] } = {}) {
  const { violations = [], warnings = [], ...rest } = overrides;
  return {
    picked: [a1, b1],
    dropped: [],
    view: validationView(reportValidation({ valid: violations.length === 0, violations, warnings })),
    outcome: null,
    ...rest,
  };
}

// SCRUM-401 review: the panel only shows these lines; what goes in them is tested here, without the form.
describe("createProblems", () => {
  it("Positif: reads the 409 reasons of one session in plain words", () => {
    const outcome: CreateOutcome = {
      kind: "not_comparable",
      selectionErrors: [],
      rejections: [],
      ineligible: { "a-1": ["SESSION_NOT_FINISHED"] },
    };
    expect(createProblems(outcome, "a-1", "id")).toEqual(["Sesi ini belum selesai, jadi belum bisa menjadi dasar laporan."]);
    expect(createProblems(outcome, "b-1", "id")).toEqual([]);
  });

  it("Negatif: names only the sessions a 404 says are gone", () => {
    expect(createProblems(missing, "a-1", "id")).toEqual(["Sesi ini sudah tidak tersedia."]);
    expect(createProblems(missing, "b-1", "id")).toEqual([]);
  });

  it("Edge: no Create yet, or one that says nothing about sessions, gives no reason", () => {
    expect(createProblems(null, "a-1", "id")).toEqual([]);
    expect(createProblems({ kind: "failed", message: null }, "a-1", "id")).toEqual([]);
  });
});

describe("sessionProblems", () => {
  it("Positif: puts the live check first, then what the last Create said", () => {
    expect(sessionProblems(input({ violations: [cancelled("a-1")], outcome: missing }), "a-1", "id")).toEqual([
      "Sesi ini dibatalkan.",
      "Sesi ini sudah tidak tersedia.",
    ]);
  });
});

describe("checkLines", () => {
  it("Positif: an untroubled choice gives no line", () => {
    expect(checkLines(input(), "id")).toEqual([]);
  });

  it("Positif: lists errors before warnings and names the sessions in each line", () => {
    const lines = checkLines(
      input({ violations: [cancelled("a-1")], warnings: [trial("a-1"), trial("b-1"), repetitions], outcome: missing }),
      "id",
    );
    expect(lines).toEqual([
      { level: "error", text: "Sesi ini dibatalkan: Produk A · Sesi A1." },
      { level: "error", text: "Sesi ini sudah tidak tersedia: Produk A · Sesi A1." },
      { level: "warning", text: "Jumlah percobaan berbeda." },
      { level: "warning", text: "Sesi ini berjenis Uji Coba: Produk A · Sesi A1; Produk B · Sesi B1." },
    ]);
  });

  it("Negatif: says which sessions the filter left out, still naming their problems", () => {
    const lines = checkLines(input({ picked: [a1], dropped: [b1], violations: [cancelled("b-1")] }), "id");
    expect(lines).toEqual([
      { level: "error", text: "Sesi ini dibatalkan: Produk B · Sesi B1." },
      { level: "warning", text: "1 sesi terpilih tidak ikut karena filter: Produk B · Sesi B1." },
    ]);
  });

  it("Edge: does not ask for two products before anything is picked", () => {
    expect(checkLines(input({ picked: [], violations: [twoProducts] }), "id")).toEqual([]);
    expect(checkLines(input({ picked: [a1], violations: [twoProducts] }), "id")).toEqual([
      { level: "error", text: twoProducts.message },
    ]);
  });

  it("Edge: a general message the server repeats shows once", () => {
    expect(checkLines(input({ warnings: [repetitions, repetitions] }), "id")).toEqual([
      { level: "warning", text: "Jumlah percobaan berbeda." },
    ]);
  });

  it("writes its own lines in English for an English account", () => {
    expect(checkLines(input({ picked: [a1], dropped: [b1], outcome: missing }), "en")).toEqual([
      { level: "error", text: "This session is no longer available: Produk A · Sesi A1." },
      { level: "warning", text: "1 chosen sessions are left out because of the filter: Produk B · Sesi B1." },
    ]);
  });
});
