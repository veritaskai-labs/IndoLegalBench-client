import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import Home from "./page";

// SCRUM-386 (PBI-26 AC2): the landing text follows the language. Product and capability names stay as they are.
describe("landing page in English", () => {
  beforeEach(() => setLanguage("en"));

  it("describes the platform and each capability in English", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.getByText(/^An internal Veritask platform to write, review, version/)).toBeInTheDocument();
    expect(screen.getByText("Structured editor with schema validation while typing")).toBeInTheDocument();
    expect(screen.getByText("Two blind reviewers and an agreement measure")).toBeInTheDocument();
    expect(screen.getByText("Multi-provider runner with two-layer grading")).toBeInTheDocument();
    expect(screen.getByText(/Faculty of Computer Science, Universitas Indonesia/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "IndoLegalBench" })).toBeInTheDocument();
  });

  it("does not leave the Indonesian description on screen", () => {
    // Arrange / Act
    render(<Home />);

    // Assert
    expect(screen.queryByText(/Platform internal Veritask/)).not.toBeInTheDocument();
  });
});
