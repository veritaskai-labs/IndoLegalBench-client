import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

// SCRUM-394 (PBI-25 AC17): the landing page follows the approved Figma frame and has a button to the login page.
describe("Home", () => {
  it("renders the product name as the top-level heading", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(
      screen.getByRole("heading", { level: 1, name: "IndoLegalBench" }),
    ).toBeInTheDocument();
  });

  it("shows the course and group line above the heading", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.getByText("PROPENSI X PPL 2026 · KELOMPOK 4")).toBeInTheDocument();
  });

  it("describes the platform in one paragraph", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(
      screen.getByText(/^Platform internal Veritask untuk menulis, mereview, memversikan/),
    ).toBeInTheDocument();
  });

  it("has a Masuk button that goes to the login page", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.getByRole("link", { name: "Masuk" })).toHaveAttribute("href", "/login");
  });

  it("draws the Masuk button black, as the primary action", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    const button = screen.getByRole("link", { name: "Masuk" });
    expect(button.className).toContain("bg-ink");
    expect(button.className).not.toMatch(/bg-(accent|indigo|violet|purple)/);
  });

  it("names the faculty in the footer", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.getByText("Fakultas Ilmu Komputer, Universitas Indonesia")).toBeInTheDocument();
  });

  it("no longer lists the three capability cards, which are not in the Figma frame", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  it("puts the photo backdrop behind the text and hides it from screen readers", () => {
    // Arrange / Act
    const { container } = render(<Home />);

    // Assert
    const photo = container.querySelector('img[src="/landing/hero.jpg"]');
    expect(photo).not.toBeNull();
    expect(photo?.closest("[aria-hidden='true']")).not.toBeNull();
  });
});
