/**
 * SCRUM-356, Adra's review on #142: a language switch must update the page and keep what the user entered.
 * The real layout (top bar switch) and the real form, so nothing that re-renders or remounts is mocked away.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import { setLanguage } from "@/i18n/languageStore";
import type { Me } from "@/types";
import type { SummaryResponse } from "@/types/measurement";
import type { Suite } from "@/types/suite";
import ProtectedLayout from "../../layout";
import NewMeasurementPage from "./page";

const { useAuthMock, useSuitesMock } = vi.hoisted(() => ({ useAuthMock: vi.fn(), useSuitesMock: vi.fn() }));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: useAuthMock,
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/hooks/useSuites", () => ({ useSuites: useSuitesMock }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/runs/new",
}));
// The bell and the search box fetch on their own; they are not what this test is about.
vi.mock("@/components/notifications/NotificationBell", () => ({ NotificationBell: () => null }));
vi.mock("@/components/search/GlobalSearch", () => ({ GlobalSearch: () => null }));
vi.mock("@/lib/providers/providerApi", () => ({ listProductOptions: vi.fn() }));
vi.mock("@/lib/measurements/measurementApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/measurements/measurementApi")>()),
  getMeasurementSummary: vi.fn(),
}));

import { getMeasurementSummary } from "@/lib/measurements/measurementApi";
import { listProductOptions } from "@/lib/providers/providerApi";

const ADMIN: Me = { id: "u-1", name: "Ani Admin", email: "ani@veritask.id", role: "admin", language: "id" };

const SUITE: Suite = {
  id: "suite-1",
  name: "Suite Hukum Acara Pidana",
  description: null,
  status: "active",
  case_count: 15,
  is_empty: false,
  exportable: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const SUMMARY: SummaryResponse = {
  case_count: 40,
  total_calls: 120,
  case_filter: "both",
  repeat_count: 3,
  estimated_cost_idr: "250000.00",
  remaining_budget_idr: "500000.00",
};

beforeEach(() => {
  setLanguage("id");
  localStorage.clear();
  useAuthMock.mockReturnValue({ status: "authenticated", user: ADMIN });
  useSuitesMock.mockReturnValue({ status: "ready", suites: [SUITE], reload: vi.fn() });
  vi.mocked(listProductOptions).mockResolvedValue([
    { id: "prod-gemini", name: "Gemini 1.5 Pro", measurement_type: "automatic" },
  ]);
  vi.mocked(getMeasurementSummary).mockResolvedValue(SUMMARY);
});

describe("/runs/new across a language switch (PBI-26 AC5, Adra on #142)", () => {
  // Regression: the keyed remount cleared the session label and the suite choice with no prompt, because
  // CreateMeasurementForm keeps them in local state and never reports unsaved work.
  it("shows the cost in the new language and keeps the label and the chosen suite", async () => {
    // Arrange
    const user = userEvent.setup();
    render(
      <I18nProvider save={vi.fn().mockResolvedValue(undefined)}>
        <ProtectedLayout>
          <NewMeasurementPage />
        </ProtectedLayout>
      </I18nProvider>,
    );
    await user.type(screen.getByLabelText(/Nama \/ Label Sesi/), "Evaluasi Perdata v1.2");
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    await user.selectOptions(await screen.findByRole("combobox", { name: /Pilih Produk AI/i }), "prod-gemini");
    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
    expect(await screen.findByText("Rp 250.000")).toBeInTheDocument();

    // Act
    await user.click(screen.getByRole("button", { name: "English" }));

    // Assert: a formatted value and a visible label follow the language...
    await waitFor(() => expect(screen.getByText("IDR 250,000")).toBeInTheDocument());
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    // ...and what the user entered is still there.
    expect(getMeasurementSummary).toHaveBeenCalledTimes(1);
    expect(listProductOptions).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("textbox", { name: /^Session name\b/ })).toHaveValue("Evaluasi Perdata v1.2");
    expect(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" })).toBeChecked();
  });
});
