import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import { markUnsavedWork } from "@/hooks/unsavedWork";
import { getLanguage, setLanguage } from "@/i18n/languageStore";
import { LanguageSwitch } from "./LanguageSwitch";

function renderSwitch(save = vi.fn().mockResolvedValue(undefined)) {
  render(
    <I18nProvider save={save}>
      <LanguageSwitch />
    </I18nProvider>,
  );
  return save;
}

beforeEach(() => {
  setLanguage("en");
  localStorage.clear();
});

describe("LanguageSwitch (PBI-26 AC1)", () => {
  // Positive: exactly two choices, each named in its own language so a reader of either language finds theirs.
  it("offers English and Indonesian, each in its own language", () => {
    // Act
    renderSwitch();

    // Assert
    const group = screen.getByRole("group", { name: "Language" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["EN", "ID"]);
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("lang", "en");
    expect(screen.getByRole("button", { name: "Bahasa Indonesia" })).toHaveAttribute("lang", "id");
  });

  // Positive: the active language is announced as pressed, the other is not.
  it("marks the language in use as pressed", () => {
    // Act
    renderSwitch();

    // Assert
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Bahasa Indonesia" })).toHaveAttribute("aria-pressed", "false");
  });

  // Positive: AC7, a click switches and saves; the group label follows the new language.
  it("switches and saves on click", async () => {
    // Arrange
    const save = renderSwitch();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Assert
    expect(getLanguage()).toBe("id");
    expect(save).toHaveBeenCalledWith("id");
    expect(screen.getByRole("group", { name: "Bahasa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bahasa Indonesia" })).toHaveAttribute("aria-pressed", "true");
  });

  // Edge: the button of the language already in use sends nothing.
  it("sends nothing for the pressed language", async () => {
    // Arrange
    const save = renderSwitch();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "English" }));

    // Assert
    expect(save).not.toHaveBeenCalled();
  });
});

// Adra's review point on #141: a switch remounts the page, which would throw away a half-written case or manual
// answer. With unsaved work on screen the switch asks first.
describe("LanguageSwitch with unsaved work", () => {
  let release: () => void = () => {};
  beforeEach(() => {
    release = markUnsavedWork();
  });
  afterEach(() => release());

  // Positive: the question names the consequence, and nothing switches yet.
  it("asks before switching", async () => {
    // Arrange
    const save = renderSwitch();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Assert
    const dialog = screen.getByRole("dialog", { name: "Switch language?" });
    expect(dialog).toHaveTextContent("You have unsaved changes on this page. Switching language will discard them.");
    expect(getLanguage()).toBe("en");
    expect(save).not.toHaveBeenCalled();
  });

  // Negative: keep editing means nothing changes.
  it("keeps the page when the user keeps editing", async () => {
    // Arrange
    const save = renderSwitch();
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getLanguage()).toBe("en");
    expect(save).not.toHaveBeenCalled();
  });

  // Positive: the user accepts losing the changes.
  it("switches when the user confirms", async () => {
    // Arrange
    const save = renderSwitch();
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Switch" }));

    // Assert
    expect(getLanguage()).toBe("id");
    expect(save).toHaveBeenCalledWith("id");
  });

  // Edge: the pressed language changes nothing, so there is nothing to ask about.
  it("does not ask for the language already in use", async () => {
    // Arrange
    renderSwitch();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "English" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
