import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { describe, expect, it } from "vitest";
import { ManualSessionTable } from "./ManualSessionTable";
import type { SessionListItem } from "@/types/measurement";

function createMockSession(overrides: Partial<SessionListItem> = {}): SessionListItem {
  return {
    id: "session-1",
    label: "Uji Manual Justisio",
    created_at: "2026-11-07T10:00:00Z",
    created_by: "u-1",
    created_by_name: "Admin Legal",
    product_id: "prod-1",
    product_name: "Justisio",
    case_count: 50,
    repetitions: 1,
    status: "not_filled",
    session_type: "manual",
    progress: { completed: 0, total: 50, completed_cases: 0, total_cases: 50, percent_cases_complete: 0 },
    ...overrides,
  };
}

describe("ManualSessionTable (PBI-22 AC8, AC10, AC11)", () => {
  it("renders the table headers and session rows correctly", () => {
    const sessions = [
      createMockSession({
        id: "s-1",
        label: "Sesi 1",
        status: "not_filled",
        progress: { completed: 0, total: 20, completed_cases: 0, total_cases: 20, percent_cases_complete: 0 },
      }),
      createMockSession({
        id: "s-2",
        label: "Sesi 2",
        status: "partially_filled",
        progress: { completed: 10, total: 20, completed_cases: 10, total_cases: 20, percent_cases_complete: 50 },
      }),
      createMockSession({
        id: "s-3",
        label: "Sesi 3",
        status: "finalized",
        progress: { completed: 20, total: 20, completed_cases: 20, total_cases: 20, percent_cases_complete: 100 },
      }),
    ];

    render(<ManualSessionTable sessions={sessions} loading={false} />);

    expect(screen.getByText("Label")).toBeInTheDocument();
    expect(screen.getByText("Dibuat")).toBeInTheDocument();
    expect(screen.getByText("Pembuat")).toBeInTheDocument();
    expect(screen.getByText("Produk")).toBeInTheDocument();
    expect(screen.getByText("Kasus")).toBeInTheDocument();
    expect(screen.getByText("Pengulangan")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("Progres")).toBeInTheDocument();

    // Sesi 1
    expect(screen.getByText("Sesi 1")).toBeInTheDocument();
    expect(screen.getByText("Belum terisi")).toBeInTheDocument();
    expect(screen.getByText("0 dari 20 jawaban terisi")).toBeInTheDocument();

    // Sesi 2
    expect(screen.getByText("Sesi 2")).toBeInTheDocument();
    expect(screen.getByText("Terisi sebagian")).toBeInTheDocument();
    expect(screen.getByText("10 dari 20 jawaban terisi")).toBeInTheDocument();

    // Sesi 3 (finalized)
    expect(screen.getByText("Sesi 3")).toBeInTheDocument();
    expect(screen.getByText("Selesai")).toBeInTheDocument();
    expect(screen.getByText("20 dari 20 jawaban terisi")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail Sesi 3" })).toHaveAttribute("href", "/manual-runs/s-3");
  });

  it("shows the session label as plain text and opens the session from icon actions with tooltips (PBI-25 AC12)", async () => {
    // Arrange
    const user = userEvent.setup();
    render(
      <ManualSessionTable
        sessions={[createMockSession({ id: "s-1", label: "Sesi 1", status: "not_filled" })]}
        loading={false}
      />,
    );
    const fill = screen.getByRole("link", { name: "Isi jawaban Sesi 1" });

    // Act
    await user.hover(fill);

    // Assert
    expect(screen.queryByRole("link", { name: "Sesi 1" })).not.toBeInTheDocument();
    expect(screen.getByText("Sesi 1")).toBeInTheDocument();
    expect(fill).toHaveAttribute("href", "/manual-runs/s-1");
    expect(fill.textContent).toBe("");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Isi jawaban");
  });

  it("names the actions column Aksi", () => {
    // Arrange + Act
    render(<ManualSessionTable sessions={[]} loading={false} />);

    // Assert
    expect(screen.getByText("Aksi")).not.toHaveClass("sr-only");
  });

  it("draws the filled answers of each session as a bar", () => {
    render(
      <ManualSessionTable
        sessions={[
          createMockSession({
            status: "partially_filled",
            progress: { completed: 5, total: 20, completed_cases: 3, total_cases: 10, percent_cases_complete: 30 },
          }),
        ]}
        loading={false}
      />,
    );

    expect(screen.getByRole("progressbar", { name: "Persen jawaban terisi" })).toHaveAttribute("value", "25");
  });

  it("draws an empty bar for a session without answers to fill", () => {
    render(
      <ManualSessionTable
        sessions={[createMockSession({ progress: { completed: 0, total: 0, completed_cases: 0, total_cases: 0, percent_cases_complete: 0 } })]}
        loading={false}
      />,
    );

    expect(screen.getByRole("progressbar", { name: "Persen jawaban terisi" })).toHaveAttribute("value", "0");
  });

  it("does NOT display cost estimates, budget, or failure rate headers (AC10)", () => {
    render(<ManualSessionTable sessions={[]} loading={false} />);

    expect(screen.queryByText(/biaya/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/anggaran/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/kegagalan/i)).not.toBeInTheDocument();
  });

  it("renders loading skeletons when loading is true", () => {
    const { container } = render(<ManualSessionTable sessions={[]} loading={true} />);
    expect(container.querySelectorAll(".animate-pulse")).not.toHaveLength(0);
  });
});

describe("ManualSessionTable English", () => {
  it("names the fill-in action in English and leaves the session label unchanged", () => {
    render(
      <LocaleProvider locale="en">
        <ManualSessionTable sessions={[createMockSession()]} loading={false} />
      </LocaleProvider>,
    );
    expect(screen.getByRole("link", { name: "Fill in answers Uji Manual Justisio" })).toBeInTheDocument();
    expect(screen.getByText("Uji Manual Justisio")).toBeInTheDocument();
  });
});
