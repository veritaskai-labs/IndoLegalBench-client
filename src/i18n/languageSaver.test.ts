import { describe, expect, it, vi } from "vitest";
import type { Language } from "./language";
import { createLanguageSaver } from "./languageSaver";

/** A save whose answer the test decides, so the order of answers can be chosen. */
function controlledSave() {
  const calls: { language: Language; resolve: () => void; reject: () => void }[] = [];
  const save = vi.fn(
    (language: Language) =>
      new Promise<void>((resolve, reject) => {
        calls.push({ language, resolve, reject: () => reject(new Error("save failed")) });
      }),
  );
  return { save, calls };
}

/** Let pending promise callbacks run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(initial: Language = "en") {
  const { save, calls } = controlledSave();
  const shown: Language[] = [];
  const onFailure = vi.fn();
  const saver = createLanguageSaver({ save, apply: (language) => shown.push(language), onFailure }, initial);
  return { saver, save, calls, shown, onFailure };
}

describe("language saver", () => {
  // Positive: AC7, the choice shows at once and is stored on the account.
  it("shows the choice at once and saves it", async () => {
    // Arrange
    const { saver, calls, shown, onFailure } = setup();

    // Act
    saver.choose("id");
    calls[0].resolve();
    await saver.idle();

    // Assert
    expect(shown).toEqual(["id"]);
    expect(calls.map((call) => call.language)).toEqual(["id"]);
    expect(onFailure).not.toHaveBeenCalled();
  });

  // Edge: picking the language that is already saved sends nothing and changes nothing on screen.
  it("does nothing for the language the account already has", async () => {
    // Arrange
    const { saver, save, shown } = setup("en");

    // Act
    saver.choose("en");
    await saver.idle();

    // Assert
    expect(save).not.toHaveBeenCalled();
    expect(shown).toEqual([]);
  });

  // Negative: the save fails, so the screen goes back to what the account holds, and the user is told.
  it("goes back to the saved language and reports when the save fails", async () => {
    // Arrange
    const { saver, calls, shown, onFailure } = setup("en");

    // Act
    saver.choose("id");
    calls[0].reject();
    await saver.idle();

    // Assert
    expect(shown).toEqual(["id", "en"]);
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  // Edge: two quick clicks. Only one request is in flight; the second choice waits and is sent after,
  // so the server cannot receive them out of order.
  it("sends one request at a time and then the latest choice", async () => {
    // Arrange
    const { saver, calls } = setup("en");

    // Act
    saver.choose("id");
    saver.choose("en");
    saver.choose("id");
    await settle();
    const whileFirstIsOpen = calls.length;
    calls[0].resolve();
    await settle();

    // Assert: the first request was "id" and the latest choice is also "id", which the account now has.
    expect(whileFirstIsOpen).toBe(1);
    expect(calls.map((call) => call.language)).toEqual(["id"]);
  });

  // Edge: click ID, then back to EN while ID is saving. EN must be sent after ID lands, or the account
  // keeps ID while the screen shows EN.
  it("sends the newer choice after the older one is stored", async () => {
    // Arrange
    const { saver, calls, shown } = setup("en");

    // Act
    saver.choose("id");
    saver.choose("en");
    calls[0].resolve();
    await settle();
    calls[1].resolve();
    await saver.idle();

    // Assert
    expect(calls.map((call) => call.language)).toEqual(["id", "en"]);
    expect(shown).toEqual(["id", "en"]);
  });

  // Edge: the older request fails while a newer choice waits. The newer one is still tried; nothing reverts
  // yet, because the user has already moved on.
  it("still tries the newer choice when an older request fails", async () => {
    // Arrange
    const { saver, calls, shown, onFailure } = setup("en");
    saver.choose("id");
    saver.choose("en");
    saver.choose("id");

    // Act
    calls[0].reject();
    await settle();
    calls[1].resolve();
    await saver.idle();

    // Assert
    expect(calls.map((call) => call.language)).toEqual(["id", "id"]);
    expect(onFailure).not.toHaveBeenCalled();
    expect(shown.at(-1)).toBe("id");
  });

  // Edge: after a failure the saver falls back to the last language the ACCOUNT holds, not the previous click,
  // so screen and account always end up the same.
  it("falls back to the last stored language, not the previous click", async () => {
    // Arrange: ID is stored, then EN fails.
    const { saver, calls, shown, onFailure } = setup("en");
    saver.choose("id");
    calls[0].resolve();
    await saver.idle();

    // Act
    saver.choose("en");
    calls[1].reject();
    await saver.idle();

    // Assert
    expect(shown).toEqual(["id", "en", "id"]);
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  // Edge: /me answers after the user already clicked (slow first load). reset() must not undo the click
  // while it is being saved.
  it("does not let a late account language undo a choice being saved", async () => {
    // Arrange
    const { saver, calls, shown } = setup("en");
    saver.choose("id");

    // Act
    saver.reset("en");
    calls[0].resolve();
    await saver.idle();

    // Assert
    expect(shown).toEqual(["id"]);
  });

  // Edge: the most common load. /me says the same language the page already shows (from localStorage), so
  // nothing is applied again: a second apply would remount the pages for no change.
  it("applies nothing when the account language is the one already shown", async () => {
    // Arrange
    const { saver, save, shown } = setup("id");

    // Act
    saver.reset("id");
    await saver.idle();

    // Assert
    expect(shown).toEqual([]);
    expect(save).not.toHaveBeenCalled();
  });

  // Positive: the account language from /me becomes the saved value, so choosing it again sends nothing.
  it("takes the account language from reset as already saved", async () => {
    // Arrange
    const { saver, save, shown } = setup("en");

    // Act
    saver.reset("id");
    saver.choose("id");
    await saver.idle();

    // Assert
    expect(save).not.toHaveBeenCalled();
    expect(shown).toEqual(["id"]);
  });
});
