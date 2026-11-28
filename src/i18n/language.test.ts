import { describe, expect, it } from "vitest";
import { DEFAULT_LANGUAGE, LANGUAGES, isLanguage } from "./language";

describe("languages", () => {
  // Positive: PBI-26 AC1, exactly two languages and no others.
  it("offers only English and Indonesian", () => {
    // Act
    const languages = [...LANGUAGES].sort();

    // Assert
    expect(languages).toEqual(["en", "id"]);
  });

  // Positive: AC1 says the default is English.
  it("defaults to English", () => {
    // Assert
    expect(DEFAULT_LANGUAGE).toBe("en");
  });
});

describe("isLanguage", () => {
  it.each(["en", "id"])("accepts %s", (value) => {
    // Act / Assert
    expect(isLanguage(value)).toBe(true);
  });

  // Negative + edge: values read from localStorage can be anything an older build or a person wrote there.
  // "toString" and "__proto__" exist on every object, so an `in` check would let them through.
  // The server answers 422 for these, so letting one through would make every switch fail.
  it.each([["fr"], ["EN"], ["Id"], [""], [" en"], ["toString"], ["__proto__"], [null], [undefined], [1], [{}]])("rejects %j", (value) => {
    // Act / Assert
    expect(isLanguage(value)).toBe(false);
  });
});
