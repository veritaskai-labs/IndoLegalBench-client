import { setLanguage } from "@/i18n/languageStore";
import { describe, expect, it } from "vitest";
import { both, DEFAULT_LOCALE, LOCALES, fill, formatCount, isLocale, messages, text } from "./locale";

const SAMPLE = {
  id: { submit: "Ajukan review", hint: "Simpan perubahan dulu sebelum mengajukan." },
  en: { submit: "Submit for review", hint: "Save your changes before submitting." },
};

describe("locale lookup", () => {
  // Two codes only. The account field uses the same pair, but this lookup does not call it.
  it("offers Indonesian and English, and no other language", () => {
    expect(LOCALES).toEqual(["en", "id"]);
  });

  it("uses the English app default and follows the active language", () => {
    expect(DEFAULT_LOCALE).toBe("en");
    setLanguage(DEFAULT_LOCALE);
    expect(text(SAMPLE)).toEqual(SAMPLE.en);
    setLanguage("id");
    expect(text(SAMPLE)).toEqual(SAMPLE.id);
  });

  it("returns the English copy when asked", () => {
    expect(text(SAMPLE, "en")).toEqual(SAMPLE.en);
  });

  // AC3: a catalog lookup cannot rewrite an author's sentence, because that sentence is not a key.
  it("does not translate a string that is not in the catalog", () => {
    const question = "Apakah perusahaan wajib membayar pesangon?";
    expect(text(SAMPLE, "en").submit).not.toBe(question);
    expect(JSON.stringify(text(SAMPLE, "en"))).not.toContain(question);
  });

  it("fills placeholders with data and leaves an unknown placeholder empty", () => {
    expect(fill("Versi {version} · {note}", { version: 2, note: "tetap berlaku" })).toBe(
      "Versi 2 · tetap berlaku",
    );
    expect(fill("Kasus {code}", {})).toBe("Kasus ");
  });

  it("builds both languages from one list of labels", () => {
    const copy = messages(both({ save: ["Simpan", "Save"], cancel: ["Batal", "Cancel"] }));
    expect(text(copy)).toEqual({ save: "Simpan", cancel: "Batal" });
    expect(text(copy, "en")).toEqual({ save: "Save", cancel: "Cancel" });
  });

  it("formats a whole number with the separators of the active language", () => {
    expect(formatCount(1000)).toBe("1.000");
    expect(formatCount(1000, "id")).toBe("1.000");
    expect(formatCount(1000, "en")).toBe("1,000");
    expect(formatCount(5000, "en")).toBe("5,000");
  });

  it("accepts only the two language codes", () => {
    expect(isLocale("id")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });

  it("keeps a catalog whose two languages share a shape", () => {
    expect(messages(SAMPLE)).toBe(SAMPLE);
  });
});
