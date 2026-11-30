import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { httpGradingGateway } from "@/lib/grading/gradingApi";
import { gradedRunItem } from "@/test/gradingFixtures";
import type { Role } from "@/types";
import ReportsPage from "./page";

const useAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));

// gradingApi has its own request tests (stubbed fetch); here only the page's reaction matters.
vi.mock("@/lib/grading/gradingApi", () => ({
  httpGradingGateway: { results: vi.fn(), sessions: vi.fn(), enqueue: vi.fn(), progress: vi.fn(), runs: vi.fn(), run: vi.fn(), estimate: vi.fn() },
}));

const sessionsRead = vi.mocked(httpGradingGateway.sessions);

function signedInAs(role: Role) {
  useAuthMock.mockReturnValue({
    status: "authenticated",
    user: { id: "u-1", name: "Uji", email: "u@veritask.test", role },
  });
}

beforeEach(() => {
  sessionsRead.mockReset();
  sessionsRead.mockResolvedValue([gradedRunItem({ session_id: "s-1" })]);
});

describe("ReportsPage (PBI-14 AC8, SCRUM-227 fix: graded sessions are not for a pure Viewer)", () => {
  it.each<Role>(["admin", "contributor"])("lists the graded sessions for %s", async (role) => {
    signedInAs(role);

    render(<ReportsPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Laporan" })).toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Hasil penilaian sesi" });
    expect(await within(section).findByRole("link", { name: "Buka hasil Uji Coba Produk A" })).toHaveAttribute(
      "href",
      "/reports/sessions/s-1/runs/run-1",
    );
    expect(sessionsRead).toHaveBeenCalledTimes(1);
  });

  // PBI-15 AC7, AC14, PBI-17 AC1: a Viewer reads test scores only; PBI-16 AC3: no case content.
  it("hides the graded sessions section and its open buttons from a viewer, and asks the API for nothing", () => {
    signedInAs("viewer");

    render(<ReportsPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Laporan" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Hasil penilaian sesi" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Buka hasil/ })).not.toBeInTheDocument();
    expect(sessionsRead).not.toHaveBeenCalled();
  });

  // SCRUM-322: Laporan is the menu entry to the saved comparison reports; without this link they open by URL only.
  it.each<Role>(["viewer", "admin", "contributor", "developer_ai"])("links %s to the saved comparison reports", (role) => {
    signedInAs(role);

    render(<ReportsPage />);

    const section = screen.getByRole("region", { name: "Laporan perbandingan" });
    expect(within(section).getByRole("link", { name: "Buka laporan perbandingan" })).toHaveAttribute(
      "href",
      "/reports/comparisons",
    );
  });

  // SCRUM-335 (PBI-17 AC9): every signed-in role reads the published reports.
  it.each<Role>(["viewer", "admin", "contributor", "developer_ai"])("links %s to the published reports", (role) => {
    signedInAs(role);

    render(<ReportsPage />);

    const section = screen.getByRole("region", { name: "Laporan terbit" });
    expect(within(section).getByRole("link", { name: "Buka laporan terbit" })).toHaveAttribute("href", "/reports/published");
  });

  // SCRUM-334 (PBI-17): Laporan is also the menu entry to the monthly trend; every role may read it (the
  // case type filter on that page is what differs per role).
  it.each<Role>(["viewer", "admin", "contributor", "developer_ai"])("links %s to the monthly quality trend", (role) => {
    signedInAs(role);

    render(<ReportsPage />);

    const section = screen.getByRole("region", { name: "Tren kualitas produk" });
    expect(within(section).getByRole("link", { name: "Buka tren kualitas" })).toHaveAttribute("href", "/reports/trend");
  });

  // D9 (SA): Developer AI reads comparison reports, including dev-score ones, but the server refuses it the
  // graded-session list (403), so that list is never asked for.
  it("shows Developer AI the comparison reports without the graded sessions", () => {
    signedInAs("developer_ai");

    render(<ReportsPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Laporan" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Laporan perbandingan" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Hasil penilaian sesi" })).not.toBeInTheDocument();
    expect(sessionsRead).not.toHaveBeenCalled();
  });

  // Edge: the session ended while the page was open; AuthGuard redirects, and the list is never asked for.
  it("asks for nothing once the session has ended", () => {
    useAuthMock.mockReturnValue({ status: "unauthenticated", reason: "expired" });

    render(<ReportsPage />);

    expect(screen.queryByRole("region", { name: "Hasil penilaian sesi" })).not.toBeInTheDocument();
    expect(sessionsRead).not.toHaveBeenCalled();
  });

  // Until the role is known, neither the placeholder nor the list flashes on screen.
  it("waits for the role before showing anything or asking for the list", () => {
    useAuthMock.mockReturnValue({ status: "loading" });

    render(<ReportsPage />);

    expect(screen.getByRole("status")).toHaveTextContent("Memuat…");
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(sessionsRead).not.toHaveBeenCalled();
  });
});

// SCRUM-392 (PBI-25 AC11, AC16): the Laporan page follows the Figma frame.
describe("ReportsPage layout (SCRUM-392)", () => {
  it("explains the page in one line under its title", () => {
    signedInAs("admin");

    render(<ReportsPage />);

    expect(
      screen.getByText("Bandingkan produk AI, buka laporan yang sudah terbit, dan pantau tren kualitas dari waktu ke waktu."),
    ).toBeInTheDocument();
  });

  it("puts the three report cards side by side in one grid", () => {
    signedInAs("viewer");

    render(<ReportsPage />);

    const cards = ["Laporan perbandingan", "Laporan terbit", "Tren kualitas produk"].map((name) =>
      screen.getByRole("region", { name }),
    );
    const grid = cards[0].parentElement;
    expect(grid).toHaveClass("grid");
    for (const card of cards) expect(card.parentElement).toBe(grid);
  });

  it("gives each card a heading level 2 and an icon", () => {
    signedInAs("viewer");

    render(<ReportsPage />);

    const card = screen.getByRole("region", { name: "Tren kualitas produk" });
    expect(within(card).getByRole("heading", { level: 2, name: "Tren kualitas produk" })).toBeInTheDocument();
    expect(card.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  // SCRUM-396: the Laporan terbit card button is outlined like the other two, so all three cards look the same.
  it("shows the three Buka buttons as outlined buttons, none of them black", () => {
    // Arrange
    signedInAs("viewer");

    // Act
    render(<ReportsPage />);

    // Assert
    for (const name of ["Buka laporan perbandingan", "Buka laporan terbit", "Buka tren kualitas"]) {
      const button = screen.getByRole("link", { name });
      expect(button).toHaveClass("border-line", "bg-paper", "text-ink");
      expect(button).not.toHaveClass("bg-ink");
    }
  });

  it("titles the graded sessions list as a level 2 heading above the table", async () => {
    signedInAs("admin");

    render(<ReportsPage />);

    const section = screen.getByRole("region", { name: "Hasil penilaian sesi" });
    expect(within(section).getByRole("heading", { level: 2, name: "Hasil penilaian sesi" })).toBeInTheDocument();
    expect(await within(section).findByRole("table")).toBeInTheDocument();
  });

  // PBI-25 AC11: no purple text or button on the page.
  it("uses no purple colour", async () => {
    signedInAs("admin");

    const { container } = render(<ReportsPage />);
    await within(screen.getByRole("region", { name: "Hasil penilaian sesi" })).findByRole("table");

    expect(container.innerHTML).not.toMatch(/indigo|violet|purple/);
  });
});
