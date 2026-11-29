import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SideSheet } from "./SideSheet";

function renderSheet(props: Partial<Parameters<typeof SideSheet>[0]> = {}) {
  const onClose = vi.fn();
  const view = render(
    <SideSheet title="Detail versi" closeLabel="Tutup detail" onClose={onClose} {...props}>
      <p>Isi sidebar</p>
    </SideSheet>,
  );
  return { onClose, ...view };
}

function pressEscape() {
  const event = new Event("cancel", { cancelable: true });
  act(() => {
    screen.getByRole("dialog").dispatchEvent(event);
  });
  return event;
}

describe("SideSheet (right sidebar shared by the case preview and the rubric version detail)", () => {
  // Positive
  it("is a dialog named by its heading and shows its body", () => {
    // Act
    renderSheet();

    // Assert
    expect(screen.getByRole("dialog", { name: "Detail versi" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Detail versi" })).toBeInTheDocument();
    expect(screen.getByText("Isi sidebar")).toBeInTheDocument();
  });

  // Positive
  it("shows the footer the caller gives", () => {
    // Act
    renderSheet({ footer: <button type="button">Tutup</button> });

    // Assert
    expect(screen.getByRole("button", { name: "Tutup" })).toBeInTheDocument();
  });

  // Positive: the close button in the header is the first control, so it gets the focus on open.
  it("closes from the header button, which holds the focus when it opens", async () => {
    // Arrange
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    const close = screen.getByRole("button", { name: "Tutup detail" });

    // Act
    const focused = document.activeElement;
    await user.click(close);

    // Assert
    expect(focused).toBe(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Edge: Escape must go through the caller's state, not close the native dialog by itself.
  it("hands Escape to onClose and cancels the native close", () => {
    // Arrange
    const { onClose } = renderSheet();

    // Act
    const event = pressEscape();

    // Assert
    expect(event.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  // Edge: the page behind must not scroll while the sheet is open, and must scroll again after.
  it("locks the scroll of the page while open and restores it on close", () => {
    // Arrange
    document.body.style.overflow = "auto";

    // Act
    const { unmount } = renderSheet();
    const whileOpen = document.body.style.overflow;
    unmount();

    // Assert
    expect(whileOpen).toBe("hidden");
    expect(document.body.style.overflow).toBe("auto");
  });

  // Edge: a keyboard user lands back on the control that opened the sheet.
  it("returns the focus to the control that opened it", () => {
    // Arrange
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();

    // Act
    const { unmount } = renderSheet();
    const insideWhileOpen = screen.getByRole("dialog").contains(document.activeElement);
    unmount();

    // Assert
    expect(insideWhileOpen).toBe(true);
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
