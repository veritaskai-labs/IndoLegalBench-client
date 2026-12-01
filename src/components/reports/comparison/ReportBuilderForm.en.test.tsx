import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import type { ReportsGateway } from "@/lib/reports/reportsApi";
import { eligibleSession, reportValidation } from "@/test/reportFixtures";

import { ReportBuilderForm } from "./ReportBuilderForm";

const { push, useAuthMock } = vi.hoisted(() => ({ push: vi.fn(), useAuthMock: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));

const a1 = eligibleSession({ session_id: "a-1", label: "Sesi A1", product_id: "p-a", product_name: "Produk A" });
const b1 = eligibleSession({
  session_id: "b-1",
  label: "Sesi B1",
  product_id: "p-b",
  product_name: "Produk B",
  session_type: "manual",
  purpose: "trial",
});

function gateway(overrides: Partial<ReportsGateway> = {}): ReportsGateway {
  return {
    list: vi.fn(),
    detail: vi.fn(),
    pdf: vi.fn(),
    eligibleSessions: vi.fn().mockResolvedValue([a1, b1]),
    create: vi.fn().mockResolvedValue({ report: { id: "r-1" }, warning: null }),
    validate: vi.fn().mockResolvedValue(reportValidation()),
    ...overrides,
  } as ReportsGateway;
}

beforeEach(() => {
  setLanguage("en");
  push.mockReset();
  useAuthMock.mockReturnValue({ status: "authenticated", user: { id: "u-1", name: "T", email: "t@v.test", role: "admin" } });
});

// SCRUM-358 (PBI-26 AC2): the report builder follows the account language; session names stay as written.
describe("ReportBuilderForm in English", () => {
  it("names the page, the groups and the controls in English", async () => {
    render(<ReportBuilderForm gateway={gateway()} />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading the session list…");
    expect(await screen.findByRole("heading", { level: 1, name: "Create comparison report" })).toBeInTheDocument();
    const trail = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(trail).getByText("Create report")).toBeInTheDocument();
    for (const legend of ["Measurement type", "Session", "Score type", "Product label"]) {
      expect(screen.getByRole("group", { name: legend })).toBeInTheDocument();
    }
    expect(screen.getByRole("radio", { name: "Automatic" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search sessions" })).toHaveAttribute(
      "placeholder",
      "Search session name, session id, or product",
    );
    expect(screen.getByRole("tab", { name: /^Valid \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^Invalid \(0\)/ })).toBeInTheDocument();
    expect(screen.getByText("Products: all")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create report" })).toBeDisabled();
    expect(screen.getByText("Complete the choices above to create the report.")).toBeInTheDocument();
  });

  // SCRUM-401: the Figma sections, the Checks panel and Cancel follow the account language too.
  it("names the sections, the checks panel and Cancel in English", async () => {
    render(<ReportBuilderForm gateway={gateway()} />);

    await screen.findByRole("checkbox", { name: /Produk A · Sesi A1/ });

    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "1. Report title",
      "2. Choose sessions",
      "3. Score type and product label",
      "Checks",
    ]);
    expect(screen.getByRole("textbox", { name: "Title" })).toHaveAccessibleDescription(
      "The report name in the list and in the PDF file.",
    );
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/reports/comparisons");
  });

  it("shows the trial badge, the trial check and the title problem in English", async () => {
    const user = userEvent.setup();
    const trialCheck = gateway({
      validate: vi.fn().mockResolvedValue(
        reportValidation({ warnings: [{ code: "TRIAL_SESSION", message: "This session is a trial.", session_id: "b-1" }] }),
      ),
    });
    render(<ReportBuilderForm gateway={trialCheck} />);

    await user.click(await screen.findByRole("checkbox", { name: /Produk B · Sesi B1/ }));

    const checks = screen.getByRole("region", { name: "Checks" });
    expect(await within(checks).findByText("This session is a trial: Produk B · Sesi B1.")).toBeInTheDocument();
    expect(within(checks).getByText("Warning:")).toBeInTheDocument();
    expect(screen.getByText("Trial")).toBeInTheDocument();
    await user.click(screen.getByRole("textbox", { name: "Title" }));
    await user.tab();
    expect(await screen.findByText("Enter a report title.")).toBeInTheDocument();
  });

  it("notes in English that every listed session is a trial session", async () => {
    render(<ReportBuilderForm gateway={gateway({ eligibleSessions: vi.fn().mockResolvedValue([b1]) })} />);

    expect(await screen.findByText("All sessions in this list are trial sessions.")).toBeInTheDocument();
  });

  it("says in English when the search finds nothing", async () => {
    const user = userEvent.setup();
    render(<ReportBuilderForm gateway={gateway()} />);

    await user.type(await screen.findByRole("searchbox", { name: "Search sessions" }), "zzz");

    expect(screen.getByText("No session matches this search or product filter.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
  });

  it("explains a refused report in English", async () => {
    const user = userEvent.setup();
    const failing = gateway({ create: vi.fn().mockRejectedValue(new ApiError(403, "REPORT_SCOPE_FORBIDDEN")) });
    render(<ReportBuilderForm gateway={failing} />);
    await user.click(await screen.findByRole("checkbox", { name: /Produk A · Sesi A1/ }));
    await user.click(screen.getByRole("checkbox", { name: /Produk B · Sesi B1/ }));
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Judul");

    await waitFor(() => expect(screen.getByRole("button", { name: "Create report" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Create report" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your role is not allowed to create a report with this score type. Choose Test.",
    );
  });

  it("says no shared cases in English", async () => {
    const user = userEvent.setup();
    const none = gateway({ create: vi.fn().mockResolvedValue({ report: null, warning: "NO_SHARED_CASES" }) });
    render(<ReportBuilderForm gateway={none} />);
    await user.click(await screen.findByRole("checkbox", { name: /Produk A · Sesi A1/ }));
    await user.click(screen.getByRole("checkbox", { name: /Produk B · Sesi B1/ }));
    await user.type(screen.getByRole("textbox", { name: "Title" }), "Judul");
    await waitFor(() => expect(screen.getByRole("button", { name: "Create report" })).toBeEnabled());

    await user.click(screen.getByRole("button", { name: "Create report" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The chosen sessions share no test cases, so there is nothing to compare. The report was not saved. Choose other sessions.",
    );
  });

  it("shows the empty state in English when there are no sessions", async () => {
    render(<ReportBuilderForm gateway={gateway({ eligibleSessions: vi.fn().mockResolvedValue([]) })} />);

    expect(await screen.findByText("No sessions to choose yet")).toBeInTheDocument();
  });
});
