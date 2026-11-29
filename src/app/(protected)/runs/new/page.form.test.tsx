import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/apiClient";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { ToastProvider } from "@/components/ui/Toast";
import type { Suite } from "@/types/suite";
import type { SummaryResponse } from "@/types/measurement";
import NewMeasurementPage from "./page";

const { useAuthMock, useSuitesMock, pushMock, replaceMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useSuitesMock: vi.fn(),
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("@/hooks/useSuites", () => ({ useSuites: useSuitesMock }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));
vi.mock("@/lib/providers/providerApi", () => ({ listProductOptions: vi.fn() }));
vi.mock("@/lib/measurements/measurementApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/measurements/measurementApi")>();
  return { ...actual, getMeasurementSummary: vi.fn(), startMeasurement: vi.fn() };
});

import { listProductOptions } from "@/lib/providers/providerApi";
import { getMeasurementSummary, startMeasurement } from "@/lib/measurements/measurementApi";

const listProducts = vi.mocked(listProductOptions);
const summarize = vi.mocked(getMeasurementSummary);
const start = vi.mocked(startMeasurement);

const SUITE: Suite = {
  id: "suite-kerja",
  name: "Suite Ketenagakerjaan",
  description: null,
  status: "active",
  case_count: 8,
  is_empty: false,
  exportable: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const SUMMARY: SummaryResponse = {
  case_count: 4,
  total_calls: 12,
  case_filter: "both",
  repeat_count: 3,
  estimated_cost_idr: "250000.00",
  remaining_budget_idr: "500000.00",
};

function renderPage(language?: "en") {
  const page = (
    <ToastProvider>
      <NewMeasurementPage />
    </ToastProvider>
  );
  return render(language === "en" ? <LocaleProvider locale="en">{page}</LocaleProvider> : page);
}

describe("NewMeasurementPage form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthMock.mockReturnValue({
      status: "authenticated",
      user: { id: "u-1", name: "Admin", email: "admin@veritask.id", role: "admin" },
    });
    useSuitesMock.mockReturnValue({ status: "ready", suites: [SUITE], reload: vi.fn() });
    listProducts.mockResolvedValue([
      { id: "prod-gemini", name: "Gemini 1.5 Pro", measurement_type: "automatic" },
    ]);
    summarize.mockResolvedValue(SUMMARY);
    start.mockResolvedValue({
      session_id: "sess-1",
      status: "queued",
      queued_at: "2026-11-03T12:00:00Z",
    });
  });

  it("keeps the Indonesian form on the route when the language is left at its default", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: "Buat Pengukuran Otomatis", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1. Informasi Sesi" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mulai Pengukuran" })).toBeDisabled();
  });

  it("walks the real form in English through the cost review and confirmation", async () => {
    const user = userEvent.setup();
    renderPage("en");

    expect(screen.getByRole("heading", { name: "Create an automatic measurement", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1. Session details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2. Choose case suites and a filter" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "3. Choose an automatic AI product" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "4. Repetitions" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "5. Summary and cost estimate" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review cost summary" })).toHaveAccessibleDescription(
      "Fill these in first: at least one suite and an AI product.",
    );
    expect(screen.getByRole("button", { name: "Start measurement" })).toHaveAccessibleDescription(
      "Fill these in first: a session label, a session purpose, at least one suite, and an AI product.",
    );

    await user.type(screen.getByPlaceholderText("Example: Civil evaluation v1.2"), "Run Oktober AiYU");
    await user.click(screen.getByRole("button", { name: "Official measurement" }));
    await user.click(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" }));
    await user.selectOptions(await screen.findByRole("combobox", { name: "Choose an AI product" }), "prod-gemini");

    expect(screen.getByRole("button", { name: "Start measurement" })).toHaveAccessibleDescription(
      "Review the cost summary first to enable this button.",
    );
    await user.click(screen.getByRole("button", { name: "Review cost summary" }));

    const card = await screen.findByTestId("summary-card");
    expect(card).toHaveTextContent("Eligible cases");
    expect(card).toHaveTextContent("4");
    expect(card).toHaveTextContent("cases");
    expect(card).toHaveTextContent("Total AI calls");
    expect(card).toHaveTextContent("12");
    expect(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" })).toBeChecked();
    expect(summarize).toHaveBeenCalledWith({
      suite_ids: ["suite-kerja"],
      case_filter: "both",
      repeat_count: 3,
      product_id: "prod-gemini",
    });

    await user.click(screen.getByRole("button", { name: "Start measurement" }));
    const dialog = await screen.findByTestId("start-confirm-dialog");
    expect(within(dialog).getByRole("heading", { name: "Confirm starting the measurement" })).toBeInTheDocument();
    expect(dialog).toHaveTextContent("Run Oktober AiYU");
    expect(dialog).toHaveTextContent("12 AI calls");
    expect(dialog).toHaveTextContent("4 cases");
    expect(dialog).toHaveTextContent("3 repetitions");
    expect(dialog).toHaveTextContent("The session will join the system execution queue.");

    await user.click(within(dialog).getByRole("button", { name: "Yes, start the measurement" }));
    expect(start).toHaveBeenCalledWith({
      suite_ids: ["suite-kerja"],
      case_filter: "both",
      repeat_count: 3,
      product_id: "prod-gemini",
      label: "Run Oktober AiYU",
      purpose: "official",
    });
    expect(screen.getByText("Gemini 1.5 Pro")).toBeInTheDocument();
  });

  it("explains an over-budget estimate in English and leaves the product name as sent", async () => {
    const user = userEvent.setup();
    summarize.mockRejectedValue(
      new ApiError(422, "BUDGET_EXCEEDED", "Perkiraan biaya melebihi sisa anggaran", null, [], null, {
        product_name: "Gemini 1.5 Pro",
        remaining_budget_idr: "50000.00",
        estimated_cost_idr: "250000.00",
      }),
    );
    renderPage("en");

    await user.type(screen.getByPlaceholderText("Example: Civil evaluation v1.2"), "Run Oktober AiYU");
    await user.click(screen.getByRole("button", { name: "Official measurement" }));
    await user.click(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" }));
    await user.selectOptions(await screen.findByRole("combobox", { name: "Choose an AI product" }), "prod-gemini");
    await user.click(screen.getByRole("button", { name: "Review cost summary" }));

    const alert = await screen.findByTestId("summary-budget-exceeded");
    expect(alert).toHaveTextContent("The product budget is not enough");
    expect(alert).toHaveTextContent("The estimated cost is over the remaining budget for Gemini 1.5 Pro.");
    expect(alert).toHaveTextContent("The measurement cannot run. Lower the repetitions or choose another product.");
    expect(screen.getByRole("button", { name: "Start measurement" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Start measurement" })).toHaveAccessibleDescription(
      "The estimated cost is over the product's remaining budget.",
    );
    expect(start).not.toHaveBeenCalled();
  });
});
