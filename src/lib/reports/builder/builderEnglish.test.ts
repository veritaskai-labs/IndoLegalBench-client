import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { reportValidation } from "@/test/reportFixtures";

import { reasonText } from "./reasonText";
import { productFilterLabel } from "./sessionSearch";
import { scopeOptions } from "./validationView";

// SCRUM-358 (PBI-26 AC2): the report builder wording follows the account language.
beforeEach(() => setLanguage("en"));

describe("reasonText in English", () => {
  it.each([
    ["NEED_AT_LEAST_TWO_PRODUCTS", "Choose sessions from at least two products to compare."],
    ["SESSION_NOT_FINISHED", "This session is not finished yet, so it cannot be the basis of a report."],
    ["SESSION_NOT_GRADED", "This session has not been graded, so it has no score to report yet."],
  ])("explains %s in English", (code, sentence) => {
    expect(reasonText(code)).toBe(sentence);
  });

  it("falls back to an English sentence for a code it does not know", () => {
    expect(reasonText("SOMETHING_NEW")).toBe("This session cannot be used in a report yet. Contact an Admin if the reason is unclear.");
  });
});

describe("productFilterLabel in English", () => {
  it.each([
    [0, "Products: all"],
    [1, "Products: 1 selected"],
    [12, "Products: 12 selected"],
  ])("writes %i chosen products", (chosen, label) => {
    expect(productFilterLabel(chosen)).toBe(label);
  });
});

describe("scopeOptions in English", () => {
  it("explains in English why a score type cannot be chosen", () => {
    const options = scopeOptions(["test", "dev"], reportValidation({ available_scopes: ["dev"] }));

    expect(options[0].reason).toBe("Not available: the chosen sessions share no test cases.");
    expect(options[1].reason).toBeNull();
  });

  it("asks to choose sessions first when nothing is offered yet", () => {
    const options = scopeOptions(["test"], reportValidation({ available_scopes: [], violations: [] }));

    expect(options[0].reason).toBe("Choose sessions first, then this choice is checked.");
  });
});
