import { describe, expect, it } from "vitest";
import { LANGUAGES } from "../language";
import { setLanguage } from "../languageStore";
import type { MessageTree } from "../translate";
import { MESSAGES, t } from "./index";

/** Every leaf as [dotted key, text]. */
function leaves(tree: MessageTree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[`${prefix}${key}`, value]] : leaves(value, `${prefix}${key}.`),
  );
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe("dictionaries", () => {
  const english = new Map(leaves(MESSAGES.en));

  // Types already force the same keys; this also covers a dictionary built at runtime later (e.g. loaded JSON).
  it.each(LANGUAGES)("%s has exactly the English keys", (language) => {
    // Act
    const keys = leaves(MESSAGES[language]).map(([key]) => key);

    // Assert
    expect(keys.sort()).toEqual([...english.keys()].sort());
  });

  // Edge: a translator who drops or renames {n} makes the number vanish in one language only, and types
  // cannot see inside a string. Same placeholders per key in every language.
  it.each(LANGUAGES)("%s uses the same placeholders as English for every key", (language) => {
    // Act
    const mismatches = leaves(MESSAGES[language]).filter(
      ([key, text]) => placeholders(text).join() !== placeholders(english.get(key) ?? "").join(),
    );

    // Assert
    expect(mismatches).toEqual([]);
  });

  // Negative: an empty text shows nothing on screen, which is worse than the English fallback.
  it.each(LANGUAGES)("%s has no empty text", (language) => {
    // Act
    const empty = leaves(MESSAGES[language]).filter(([, text]) => text.trim() === "");

    // Assert
    expect(empty).toEqual([]);
  });
});

describe("t", () => {
  // Positive: t() reads the current language from the store, so formatters outside React can use it.
  it.each([
    ["en", "5 minutes ago"],
    ["id", "5 menit yang lalu"],
  ] as const)("speaks %s", (language, expected) => {
    // Arrange
    setLanguage(language);

    // Act / Assert
    expect(t("time.minutesAgo", { n: 5 })).toBe(expected);
  });
});
