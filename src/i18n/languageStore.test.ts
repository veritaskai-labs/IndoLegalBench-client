import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLanguage, setLanguage, subscribeLanguage } from "./languageStore";

describe("language store", () => {
  // Each test starts from English, the AC1 default, whatever the shared test setup chose.
  beforeEach(() => setLanguage("en"));
  afterEach(() => setLanguage("en"));

  // Positive: a set is read back by everyone who reads the store (the formatters).
  it("returns the language that was set", () => {
    // Act
    setLanguage("id");

    // Assert
    expect(getLanguage()).toBe("id");
  });

  // Positive: subscribers hear about a change (Observer), so React can re-render.
  it("tells subscribers when the language changes", () => {
    // Arrange
    const listener = vi.fn();
    const unsubscribe = subscribeLanguage(listener);

    // Act
    setLanguage("id");

    // Assert
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  // Edge: choosing the language that is already active must not notify. A notify remounts the pages and
  // throws away unsaved form input for nothing.
  it("does not notify when the same language is set again", () => {
    // Arrange
    const listener = vi.fn();
    const unsubscribe = subscribeLanguage(listener);

    // Act
    setLanguage("en");

    // Assert
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  // Negative: after unsubscribing, an unmounted component must not be called (React warns, memory leaks).
  it("stops notifying after unsubscribe", () => {
    // Arrange
    const listener = vi.fn();
    subscribeLanguage(listener)();

    // Act
    setLanguage("id");

    // Assert
    expect(listener).not.toHaveBeenCalled();
  });

  // Edge: two components subscribe; one leaving must not silence the other.
  it("keeps the other subscribers when one unsubscribes", () => {
    // Arrange
    const leaving = vi.fn();
    const staying = vi.fn();
    const unsubscribeLeaving = subscribeLanguage(leaving);
    const unsubscribeStaying = subscribeLanguage(staying);
    unsubscribeLeaving();

    // Act
    setLanguage("id");

    // Assert
    expect(leaving).not.toHaveBeenCalled();
    expect(staying).toHaveBeenCalledTimes(1);
    unsubscribeStaying();
  });
});
