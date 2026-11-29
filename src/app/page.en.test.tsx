import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import Home from "./page";

// SCRUM-386 (PBI-26 AC2): the landing text follows the language. The product name and the course line stay as they are.
describe("landing page in English", () => {
  beforeEach(() => setLanguage("en"));

  it("describes the platform in English", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.getByText(/^An internal Veritask platform to write, review, version/)).toBeInTheDocument();
    expect(screen.getByText("Faculty of Computer Science, Universitas Indonesia")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "IndoLegalBench" })).toBeInTheDocument();
  });

  it("writes the login button in English and still sends it to the login page", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("link", { name: "Masuk" })).not.toBeInTheDocument();
  });

  it("does not leave the Indonesian description or footer on screen", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.queryByText(/Platform internal Veritask/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Fakultas Ilmu Komputer/)).not.toBeInTheDocument();
  });
});
