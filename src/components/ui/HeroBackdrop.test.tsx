import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HeroBackdrop } from "./HeroBackdrop";

// SCRUM-394: one photo-and-gradient backdrop behind the landing page and the login panel.
describe("HeroBackdrop", () => {
  it("shows the hero photo as a decorative image from the project's own files", () => {
    // Arrange / Act
    const { container } = render(<HeroBackdrop direction="right" />);

    // Assert
    const photo = container.querySelector("img");
    expect(photo).not.toBeNull();
    expect(photo).toHaveAttribute("alt", "");
    expect(photo?.getAttribute("src")).toBe("/landing/hero.jpg");
  });

  it("hides the whole backdrop from screen readers", () => {
    // Arrange / Act
    const { container } = render(<HeroBackdrop direction="right" />);

    // Assert
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps a dark navy colour behind the photo so light text stays readable when the photo fails to load", () => {
    // Arrange / Act
    const { container } = render(<HeroBackdrop direction="right" />);

    // Assert
    expect(container.firstElementChild?.className).toContain("bg-hero");
  });

  it("darkens from the left edge when the text sits on the left", () => {
    // Arrange / Act
    const { container } = render(<HeroBackdrop direction="right" />);

    // Assert
    const shade = container.querySelector("[data-shade]");
    expect(shade?.className).toContain("bg-linear-to-r");
    expect(shade?.className).not.toContain("bg-linear-to-b");
  });

  it("darkens from the bottom edge when the text sits at the bottom", () => {
    // Arrange / Act
    const { container } = render(<HeroBackdrop direction="bottom" />);

    // Assert
    const shade = container.querySelector("[data-shade]");
    expect(shade?.className).toContain("bg-linear-to-b");
    expect(shade?.className).not.toContain("bg-linear-to-r");
  });

  // SCRUM-394 review: the dark end colour is the --hero-scrim token, not a colour written into the component.
  it.each(["right", "bottom"] as const)("draws the %s gradient from the hero-scrim token instead of a raw colour", (direction) => {
    // Arrange / Act
    const { container } = render(<HeroBackdrop direction={direction} />);

    // Assert
    const shade = container.querySelector("[data-shade]")?.className ?? "";
    expect(shade).toMatch(/from-hero-scrim\/\d+/);
    expect(shade).toMatch(/to-hero-scrim\/\d+/);
    expect(shade).not.toMatch(/rgba?\(/);
  });
});
