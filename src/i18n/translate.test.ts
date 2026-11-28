import { describe, expect, it } from "vitest";
import { translate, type MessageTree } from "./translate";

const MESSAGES: MessageTree = {
  nav: { cases: "Cases" },
  time: { minutesAgo: "{n} minutes ago", between: "{from} to {to}" },
  odd: "Value: {constructor}",
  plain: "Plain text",
};

describe("translate", () => {
  // Positive: a nested key gives its text.
  it("reads a nested key", () => {
    // Act
    const text = translate(MESSAGES, "nav.cases");

    // Assert
    expect(text).toBe("Cases");
  });

  it("reads a top-level key", () => {
    // Act / Assert
    expect(translate(MESSAGES, "plain")).toBe("Plain text");
  });

  // Positive: numbers and strings fill their placeholders.
  it("fills placeholders", () => {
    // Act
    const text = translate(MESSAGES, "time.between", { from: "Mon", to: 5 });

    // Assert
    expect(text).toBe("Mon to 5");
  });

  // Edge: a missing value keeps its placeholder visible, so a forgotten variable shows up in review
  // instead of silently printing "undefined minutes ago".
  it("keeps a placeholder when its value is missing", () => {
    // Act / Assert
    expect(translate(MESSAGES, "time.minutesAgo")).toBe("{n} minutes ago");
  });

  // Edge: vars are given but one name is missing (a typo in the variable name). Only that placeholder stays.
  it("fills what it can and keeps the placeholder whose value is missing", () => {
    // Act / Assert
    expect(translate(MESSAGES, "time.between", { from: "Mon" })).toBe("Mon to {to}");
  });

  // Edge: 0 is a real value, not a missing one (a falsy check would keep "{n}").
  it("fills a placeholder with zero", () => {
    // Act / Assert
    expect(translate(MESSAGES, "time.minutesAgo", { n: 0 })).toBe("0 minutes ago");
  });

  // Negative: keys are typed at compile time, but a key built at runtime can still be wrong.
  // Showing the key instead of throwing keeps the page usable and makes the gap easy to spot.
  it.each(["nav.missing", "nav", "plain.deeper", "", "toString", "nav.constructor"])("shows the key itself for %j", (key) => {
    // Act / Assert
    expect(translate(MESSAGES, key)).toBe(key);
  });

  // Security (OWASP A03): values are inserted as plain text, never parsed as markup or as another placeholder.
  it("inserts values literally", () => {
    // Act
    const text = translate(MESSAGES, "time.between", { from: "<b>{to}</b>", to: "$&" });

    // Assert
    expect(text).toBe("<b>{to}</b> to $&");
  });
});

describe("translate placeholders named like built-in object keys", () => {
  // Edge: every object has "constructor". Reading it from vars without an own-property check would print the
  // source of the Object function into the page.
  it("keeps {constructor} when vars do not define it", () => {
    // Act / Assert
    expect(translate(MESSAGES, "odd", {})).toBe("Value: {constructor}");
  });
});
