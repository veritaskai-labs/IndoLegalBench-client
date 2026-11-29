import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { SessionStatusBadge } from "./SessionStatusBadge";

describe("SessionStatusBadge", () => {
  it("shows a running session in the design system blue (SCRUM-390)", () => {
    render(<SessionStatusBadge status="running" />);
    expect(screen.getByText("Berjalan")).toHaveClass("bg-accent-wash", "text-accent-ink");
  });

  it("shows a graded manual session in black so it differs from Sedang diisi and Lengkap (SCRUM-390)", () => {
    render(<SessionStatusBadge status="graded" />);
    expect(screen.getByText("Dinilai")).toHaveClass("bg-ink", "text-paper");
  });

  it("names a finished-with-failures session in Indonesian", () => {
    render(<SessionStatusBadge status="finished_with_failures" />);
    expect(screen.getByText("Selesai dengan kegagalan")).toBeInTheDocument();
  });

  it("names a system stop in English when that language is on screen", () => {
    render(
      <LocaleProvider locale="en">
        <SessionStatusBadge status="paused" stopReason="budget" />
      </LocaleProvider>,
    );
    expect(screen.getByText("Stopped")).toBeInTheDocument();
  });
});
