import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import type { DashboardSummary } from "@/types/dashboard";
import DashboardPage from "./page";

const { useAuthMock, useDashboardMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useDashboardMock: vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("@/hooks/useDashboard", () => ({ useDashboard: useDashboardMock }));

const SUMMARY: DashboardSummary = {
  generated_at: "2026-10-18T02:05:00Z",
  case_counts: { draft: 3, in_review: 2, needs_revision: 0, approved: 5 },
  total_cases: 10,
  waiting_for_review: 2,
  own_cases: null,
  review_queue: null,
  needs_reassignment: null,
  latest_run: null,
};

function authenticatedAs(name: string, role: string) {
  useAuthMock.mockReturnValue({ status: "authenticated", user: { name, email: "rina@veritask.test", role } });
}

beforeEach(() => setLanguage("en"));
afterEach(() => {
  useAuthMock.mockReset();
  useDashboardMock.mockReset();
});

// SCRUM-386 (PBI-26 AC2): the Home screen, which SCRUM-357 and SCRUM-358 did not cover.
describe("home screen in English", () => {
  it("is titled Home, greets by first name and names the reload button in English", () => {
    // Arrange
    authenticatedAs("Rina Kusuma Dewi", "admin");
    useDashboardMock.mockReturnValue({ status: "ready", summary: SUMMARY, reload: vi.fn() });

    // Act
    render(<DashboardPage />);

    // Assert
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Home");
    expect(screen.getByText(/^Good morning, Rina\. Summary of the measurement status/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Reload data\..*Updated 09:05$/ })).toBeInTheDocument();
  });

  it("greets without a name before the user is known", () => {
    // Arrange
    useAuthMock.mockReturnValue({ status: "loading" });
    useDashboardMock.mockReturnValue({ status: "loading", reload: vi.fn() });

    // Act
    render(<DashboardPage />);

    // Assert
    expect(screen.getByText(/^Good morning\. Summary/)).toBeInTheDocument();
  });

  it("explains in English that a role without a dashboard has no summary", () => {
    // Arrange
    authenticatedAs("Rina", "developer_ai");
    useDashboardMock.mockReturnValue({ status: "loading", reload: vi.fn() });

    // Act
    render(<DashboardPage />);

    // Assert
    expect(screen.getByText("Home is not available for your role")).toBeInTheDocument();
    expect(screen.queryByText("Beranda belum tersedia untuk peran Anda")).not.toBeInTheDocument();
  });

  it("announces loading in English", () => {
    // Arrange
    authenticatedAs("Rina", "admin");
    useDashboardMock.mockReturnValue({ status: "loading", reload: vi.fn() });

    // Act
    render(<DashboardPage />);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Loading the summary…");
  });

  it("shows the load failure in English even when the hook has no message", () => {
    // Arrange
    authenticatedAs("Rina", "admin");
    useDashboardMock.mockReturnValue({ status: "error", reload: vi.fn() });

    // Act
    render(<DashboardPage />);

    // Assert
    expect(screen.getByText("Could not load the dashboard.")).toBeInTheDocument();
  });

  it("shows the case cards, the reassignment card and the queue in English", () => {
    // Arrange
    authenticatedAs("Rina", "admin");
    useDashboardMock.mockReturnValue({
      status: "ready",
      summary: {
        ...SUMMARY,
        needs_reassignment: 3,
        review_queue: [
          {
            assignment_id: "asg-1",
            case_id: "case-1",
            case_code: "ILB-001",
            title: "Sengketa tanah warisan",
            round_no: 2,
            waiting_since: "2026-10-15T02:00:00Z",
            assigned_at: "2026-10-15T02:00:00Z",
          },
        ],
        own_cases: { total_cases: 0, case_counts: { draft: 0, in_review: 0, needs_revision: 0, approved: 0 } },
      },
      reload: vi.fn(),
    });

    // Act
    render(<DashboardPage />);

    // Assert
    expect(screen.getByRole("heading", { name: "Your cases" })).toBeInTheDocument();
    expect(screen.getByText("You have not written any cases yet.")).toBeInTheDocument();
    expect(screen.getByText("Total 10 cases")).toBeInTheDocument();
    expect(screen.getByText("Waiting for review*")).toBeInTheDocument();
    expect(screen.getByText("Needs reassignment")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open reassignment" })).toHaveAttribute("href", "/admin/reviews");
    expect(screen.getByRole("heading", { name: "Review queue" })).toBeInTheDocument();
    // the author's own case title stays as written
    expect(screen.getByText("Sengketa tanah warisan")).toBeInTheDocument();
    expect(screen.getByText(/Round 2 · waiting since/)).toBeInTheDocument();
  });
});
