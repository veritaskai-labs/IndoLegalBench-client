import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageTitle } from "./PageTitle";

describe("PageTitle", () => {
  it("renders the text as the page's level 1 heading", () => {
    // Arrange + Act
    render(<PageTitle>Produk AI</PageTitle>);

    // Assert
    expect(screen.getByRole("heading", { level: 1, name: "Produk AI" })).toBeInTheDocument();
  });

  it("uses the serif size and ink colour of the Suite & Kasus title", () => {
    // Arrange + Act
    render(<PageTitle>Laporan</PageTitle>);

    // Assert
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("font-serif", "text-4xl", "leading-10", "text-ink");
  });

  it("lets a long name such as a session label wrap instead of widening the page", () => {
    // Arrange + Act
    render(<PageTitle>{"Sesi-dengan-nama-yang-sangat-panjang".repeat(5)}</PageTitle>);

    // Assert
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("[overflow-wrap:anywhere]");
  });

  it("adds extra classes next to the shared ones without dropping them", () => {
    // Arrange + Act
    render(<PageTitle className="mt-2">Pengukuran</PageTitle>);

    // Assert
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("mt-2", "font-serif", "text-4xl");
  });
});
