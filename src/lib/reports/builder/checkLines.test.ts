import { describe, expect, it } from "vitest";

import { eligibleSession } from "@/test/reportFixtures";

import { sessionLines, sessionName } from "./checkLines";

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
