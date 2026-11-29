import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IconButton } from "./IconButton";

function mockRect(element: Element, rect: Partial<DOMRect>) {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => ({}),
    ...rect,
  });
}

describe("IconButton", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders a button named by its label, with a decorative icon and no tooltip at rest", () => {
    // Arrange + Act
    const { container } = render(<IconButton icon="hapus" label="Hapus Perburuhan" tooltip="Hapus suite" onClick={vi.fn()} />);

    // Assert
    expect(screen.getByRole("button", { name: "Hapus Perburuhan" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows the tooltip on hover and hides it when the pointer leaves", () => {
    // Arrange
    render(<IconButton icon="manual" label="Ubah A" tooltip="Ubah suite" onClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Ubah A" });

    // Act + Assert
    fireEvent.mouseEnter(button);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Ubah suite");

    fireEvent.mouseLeave(button);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows the tooltip on keyboard focus and hides it on blur", () => {
    // Arrange
    render(<IconButton icon="manual" label="Ubah A" tooltip="Ubah suite" onClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Ubah A" });

    // Act + Assert
    fireEvent.focus(button);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Ubah suite");

    fireEvent.blur(button);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("centres the tooltip above the icon", () => {
    // Arrange
    render(<IconButton icon="manual" label="Ubah A" tooltip="Ubah suite" onClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Ubah A" });
    mockRect(button, { top: 200, left: 100, right: 128, width: 28 });

    // Act
    fireEvent.mouseEnter(button);

    // Assert: centre of the icon is 100 + 28 / 2, and the tooltip sits above its top edge.
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveStyle({ left: "114px", top: "194px" });
    expect(tooltip).toHaveClass("-translate-x-1/2", "-translate-y-full");
  });

  it("keeps the tooltip inside the screen when the icon is near the left edge", () => {
    // Arrange: a 100px wide tooltip centred on x = 10 would start at x = -40.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    render(<IconButton icon="manual" label="Ubah A" tooltip="Ubah suite" onClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Ubah A" });
    mockRect(button, { top: 50, left: 0, right: 20, width: 20 });

    // Act
    fireEvent.mouseEnter(button);

    // Assert: shifted right so its left edge is 8px from the screen edge (8 + 100 / 2).
    expect(screen.getByRole("tooltip")).toHaveStyle({ left: "58px" });
  });

  it("keeps the tooltip inside the screen when the icon is near the right edge", () => {
    // Arrange
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    vi.stubGlobal("innerWidth", 360);
    render(<IconButton icon="manual" label="Ubah A" tooltip="Ubah suite" onClick={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Ubah A" });
    mockRect(button, { top: 50, left: 340, right: 360, width: 20 });

    // Act
    fireEvent.mouseEnter(button);

    // Assert: its right edge is 8px from the screen edge (360 - 8 - 100 / 2).
    expect(screen.getByRole("tooltip")).toHaveStyle({ left: "302px" });
    vi.unstubAllGlobals();
  });

  it("calls onClick and closes the tooltip when pressed", () => {
    // Arrange
    const onClick = vi.fn();
    render(<IconButton icon="hapus" label="Hapus A" tooltip="Hapus suite" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Hapus A" });
    fireEvent.mouseEnter(button);

    // Act
    fireEvent.click(button);

    // Assert
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("does not call onClick when disabled, but stays focusable and still explains the icon on hover", () => {
    // Arrange
    const onClick = vi.fn();
    render(<IconButton icon="hapus" label="Hapus A" tooltip="Hapus suite" onClick={onClick} disabled />);
    const button = screen.getByRole("button", { name: "Hapus A" });

    // Act
    fireEvent.click(button);
    fireEvent.mouseEnter(button);

    // Assert
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Hapus suite");
  });

  it("is not marked aria-disabled while enabled", () => {
    // Arrange + Act
    render(<IconButton icon="hapus" label="Hapus A" tooltip="Hapus suite" onClick={vi.fn()} />);

    // Assert
    expect(screen.getByRole("button", { name: "Hapus A" })).not.toHaveAttribute("aria-disabled");
  });

  it("renders a link, not a button, when given an href", () => {
    // Arrange + Act
    render(<IconButton icon="tinjauan" label="Lihat detail Sesi 1" tooltip="Lihat detail" href="/runs/s1" />);
    const link = screen.getByRole("link", { name: "Lihat detail Sesi 1" });
    fireEvent.mouseEnter(link);

    // Assert
    expect(link).toHaveAttribute("href", "/runs/s1");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Lihat detail");
  });

  it("uses the danger colours for the danger tone and the neutral ones otherwise", () => {
    // Arrange + Act
    render(
      <>
        <IconButton icon="hapus" label="Hapus" tooltip="Hapus" tone="danger" onClick={vi.fn()} />
        <IconButton icon="manual" label="Ubah" tooltip="Ubah" onClick={vi.fn()} />
      </>,
    );

    // Assert
    expect(screen.getByRole("button", { name: "Hapus" })).toHaveClass("text-danger");
    expect(screen.getByRole("button", { name: "Ubah" })).toHaveClass("text-ink-soft");
  });
});
