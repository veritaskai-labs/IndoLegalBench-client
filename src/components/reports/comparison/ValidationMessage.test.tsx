import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ValidationMessage } from "./ValidationMessage";

describe("ValidationMessage", () => {
  it("labels an error so it does not rely on the red color alone", () => {
    render(<ValidationMessage level="error">Sesi yang dipilih memakai suite yang berbeda.</ValidationMessage>);

    const message = screen.getByText("Sesi yang dipilih memakai suite yang berbeda.").closest("[data-level]");
    expect(message).toHaveAttribute("data-level", "error");
    expect(message).toHaveTextContent(/^Error: Sesi yang dipilih memakai suite yang berbeda\.$/);
    expect(message).toHaveClass("text-danger-strong");
  });

  it("labels a warning as Peringatan in yellow", () => {
    render(<ValidationMessage level="warning">Jumlah percobaan antar sesi berbeda.</ValidationMessage>);

    const message = screen.getByText("Jumlah percobaan antar sesi berbeda.").closest("[data-level]");
    expect(message).toHaveAttribute("data-level", "warning");
    expect(message).toHaveTextContent(/^Peringatan: Jumlah percobaan antar sesi berbeda\.$/);
    expect(message).toHaveClass("text-warning-ink");
  });

  // Figma draws ✕ and ! as text; here they come from CSS on a hidden span, so the read-out text stays clean.
  it("keeps the ✕ and ! marks out of the accessible text", () => {
    render(
      <>
        <ValidationMessage level="error">Salah.</ValidationMessage>
        <ValidationMessage level="warning">Hati-hati.</ValidationMessage>
      </>,
    );

    const mark = (text: string) => screen.getByText(text).previousElementSibling;
    expect(mark("Salah.")).toHaveAttribute("aria-hidden", "true");
    expect(mark("Salah.")).toHaveClass("before:content-['✕']");
    expect(mark("Hati-hati.")).toHaveClass("before:content-['!']");
    expect(mark("Hati-hati.")?.textContent).toBe("");
  });

  // SCRUM-401: the line fades in once, and not at all for people who asked for less motion.
  it("fades in unless the user asked for less motion", () => {
    render(<ValidationMessage level="warning">Pesan.</ValidationMessage>);

    expect(screen.getByText("Pesan.").closest("[data-level]")).toHaveClass("animate-fade-up", "motion-reduce:animate-none");
  });
});
