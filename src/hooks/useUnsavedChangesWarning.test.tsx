import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasUnsavedWork } from "./unsavedWork";
import { useUnsavedChangesWarning } from "./useUnsavedChangesWarning";

/** Fire the event the browser sends before a reload, tab close, or external navigation. */
function tryToLeave(): Event {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useUnsavedChangesWarning", () => {
  // Positive
  it("asks the browser to confirm leaving while there are unsaved changes", () => {
    renderHook(() => useUnsavedChangesWarning(true));

    expect(tryToLeave().defaultPrevented).toBe(true);
  });

  // Negative
  it("lets the page close freely when nothing changed", () => {
    renderHook(() => useUnsavedChangesWarning(false));

    expect(tryToLeave().defaultPrevented).toBe(false);
  });

  // Corner cases
  it("stops warning once the changes are saved", () => {
    const { rerender } = renderHook(({ dirty }) => useUnsavedChangesWarning(dirty), {
      initialProps: { dirty: true },
    });

    rerender({ dirty: false });

    expect(tryToLeave().defaultPrevented).toBe(false);
  });

  it("removes its listener when the page unmounts", () => {
    const { unmount } = renderHook(() => useUnsavedChangesWarning(true));

    unmount();

    expect(tryToLeave().defaultPrevented).toBe(false);
  });

  it("adds a single listener however often the page re-renders", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { rerender } = renderHook(() => useUnsavedChangesWarning(true));

    rerender();
    rerender();

    expect(add.mock.calls.filter(([type]) => type === "beforeunload")).toHaveLength(1);
  });
});

// SCRUM-356: a language switch remounts the page, so it must know whether a page holds unsaved work.
// This hook is the one place every such page already calls, so it also records the work for the switch.
describe("useUnsavedChangesWarning tells the language switch about unsaved work", () => {
  // Positive
  it("records unsaved work while the page is dirty", () => {
    // Act
    const { unmount } = renderHook(() => useUnsavedChangesWarning(true));

    // Assert
    expect(hasUnsavedWork()).toBe(true);
    unmount();
  });

  // Negative
  it("records nothing for a clean page", () => {
    // Act
    const { unmount } = renderHook(() => useUnsavedChangesWarning(false));

    // Assert
    expect(hasUnsavedWork()).toBe(false);
    unmount();
  });

  // Edge: the work is saved (dirty turns false) or the page closes; a stale record would make every later
  // switch ask about changes that no longer exist.
  it("forgets the work once it is saved or the page closes", () => {
    // Arrange
    const { rerender, unmount } = renderHook(({ dirty }) => useUnsavedChangesWarning(dirty), {
      initialProps: { dirty: true },
    });

    // Act
    rerender({ dirty: false });
    const afterSave = hasUnsavedWork();
    rerender({ dirty: true });
    unmount();

    // Assert
    expect(afterSave).toBe(false);
    expect(hasUnsavedWork()).toBe(false);
  });

  // Edge: two answer boxes or two forms on screen. Saving one must not hide the other's unsaved work.
  it("keeps the record while any one of several pages is still dirty", () => {
    // Arrange
    const first = renderHook(() => useUnsavedChangesWarning(true));
    const second = renderHook(() => useUnsavedChangesWarning(true));

    // Act
    first.unmount();

    // Assert
    expect(hasUnsavedWork()).toBe(true);
    second.unmount();
    expect(hasUnsavedWork()).toBe(false);
  });
});
