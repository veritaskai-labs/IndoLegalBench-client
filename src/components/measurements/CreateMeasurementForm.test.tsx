import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CreateMeasurementForm } from "./CreateMeasurementForm";
import { ApiError } from "@/lib/apiClient";
import type { Suite } from "@/types/suite";
import type { SummaryResponse } from "@/types/measurement";
import { ToastProvider } from "@/components/ui/Toast";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";

const { useAuthMock, useSuitesMock, pushMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useSuitesMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("@/hooks/useSuites", () => ({ useSuites: useSuitesMock }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock }) }));

vi.mock("@/lib/providers/providerApi", () => ({
  listProductOptions: vi.fn(),
}));

vi.mock("@/lib/measurements/measurementApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/measurements/measurementApi")>();
  return {
    ...actual,
    getMeasurementSummary: vi.fn(),
    startMeasurement: vi.fn(),
  };
});

import { listProductOptions } from "@/lib/providers/providerApi";
import {
  getMeasurementSummary,
  startMeasurement,
} from "@/lib/measurements/measurementApi";

const mockListProductOptions = vi.mocked(listProductOptions);
const mockGetMeasurementSummary = vi.mocked(getMeasurementSummary);
const mockStartMeasurement = vi.mocked(startMeasurement);

const MOCK_SUITES: Suite[] = [
  {
    id: "suite-1",
    name: "Suite Hukum Acara Pidana",
    description: null,
    status: "active",
    case_count: 15,
    is_empty: false,
    exportable: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "suite-2",
    name: "Suite Ketenagakerjaan",
    description: null,
    status: "active",
    case_count: 25,
    is_empty: false,
    exportable: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const MOCK_SUMMARY: SummaryResponse = {
  case_count: 40,
  total_calls: 120,
  case_filter: "both",
  repeat_count: 3,
  estimated_cost_idr: "250000.00",
  remaining_budget_idr: "500000.00",
};

describe("CreateMeasurementForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthMock.mockReturnValue({
      status: "authenticated",
      user: { id: "u-1", name: "Admin", email: "admin@veritask.id", role: "admin" },
    });
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: MOCK_SUITES,
      reload: vi.fn(),
    });
    mockListProductOptions.mockResolvedValue([
      { id: "prod-gemini", name: "Gemini 1.5 Pro", measurement_type: "automatic" },
      { id: "prod-deepseek", name: "DeepSeek-V3", measurement_type: "automatic" },
    ]);
  });

  function renderForm() {
    return render(
      <ToastProvider>
        <CreateMeasurementForm />
      </ToastProvider>,
    );
  }

  it("explains why Tinjau Ringkasan Biaya and Mulai Pengukuran are disabled on an empty form", async () => {
    renderForm();

    expect(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" })).toHaveAccessibleDescription(
      "Lengkapi dulu: minimal satu suite dan produk AI.",
    );
    expect(screen.getByRole("button", { name: "Mulai Pengukuran" })).toHaveAccessibleDescription(
      "Lengkapi dulu: label sesi, tujuan sesi, minimal satu suite, dan produk AI.",
    );
  });

  it("asks for the cost summary once every field is filled, and drops the reason after it is reviewed", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
    renderForm();

    await user.type(screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i), "Sesi Lengkap");
    await user.click(screen.getByRole("button", { name: "Pengukuran Resmi" }));
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    await user.selectOptions(await screen.findByRole("combobox", { name: /Pilih Produk AI/i }), "prod-gemini");

    const reviewBtn = screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" });
    const startBtn = screen.getByRole("button", { name: "Mulai Pengukuran" });
    expect(reviewBtn).not.toHaveAccessibleDescription();
    expect(startBtn).toHaveAccessibleDescription("Tinjau ringkasan biaya dulu untuk mengaktifkan tombol ini.");

    await user.click(reviewBtn);
    await waitFor(() => expect(screen.getByTestId("summary-card")).toBeInTheDocument());
    expect(startBtn).not.toHaveAccessibleDescription();
  });

  it("explains a disabled Mulai Pengukuran while the measurement is being started", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
    mockStartMeasurement.mockImplementationOnce(() => new Promise<never>(() => undefined));
    renderForm();

    await user.type(screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i), "Sesi Mulai");
    await user.click(screen.getByRole("button", { name: "Pengukuran Resmi" }));
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    await user.selectOptions(await screen.findByRole("combobox", { name: /Pilih Produk AI/i }), "prod-gemini");
    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
    await waitFor(() => expect(screen.getByTestId("summary-card")).toBeInTheDocument());

    const startBtn = screen.getByRole("button", { name: "Mulai Pengukuran" });
    await user.click(startBtn);
    await user.click(within(screen.getByTestId("start-confirm-dialog")).getByRole("button", { name: "Ya, Mulai Pengukuran" }));

    expect(startBtn).toBeDisabled();
    expect(startBtn).toHaveAccessibleDescription("Pengukuran sedang dimulai.");
  });

  it("explains a disabled Mulai Pengukuran while the summary is computed and when the budget is exceeded", async () => {
    const user = userEvent.setup();
    let rejectSummary!: (error: unknown) => void;
    mockGetMeasurementSummary.mockReturnValue(
      new Promise((_, reject) => {
        rejectSummary = reject;
      }),
    );
    renderForm();

    await user.type(screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i), "Sesi Anggaran");
    await user.click(screen.getByRole("button", { name: "Pengukuran Resmi" }));
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    await user.selectOptions(await screen.findByRole("combobox", { name: /Pilih Produk AI/i }), "prod-gemini");
    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));

    const startBtn = screen.getByRole("button", { name: "Mulai Pengukuran" });
    expect(startBtn).toHaveAccessibleDescription("Ringkasan biaya sedang dihitung.");

    rejectSummary(
      new ApiError(422, "BUDGET_EXCEEDED", "Perkiraan biaya melebihi sisa anggaran", null, [], null, {
        product_name: "Gemini 1.5 Pro",
        remaining_budget_idr: "50000.00",
        estimated_cost_idr: "250000.00",
      }),
    );

    await waitFor(() =>
      expect(startBtn).toHaveAccessibleDescription("Perkiraan biaya melebihi sisa anggaran produk."),
    );
    expect(startBtn).toBeDisabled();
  });

  it("renders all sequential steps and form controls", async () => {
    renderForm();

    expect(screen.getByText("1. Informasi Sesi")).toBeInTheDocument();
    expect(screen.getByText("2. Pilih Suite Kasus & Filter")).toBeInTheDocument();
    expect(screen.getByText("3. Pilih Produk AI Otomatis")).toBeInTheDocument();
    expect(screen.getByText("4. Pengulangan")).toBeInTheDocument();
    expect(screen.getByText("5. Ringkasan & Perkiraan Biaya")).toBeInTheDocument();

    expect(
      screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i),
    ).toBeInTheDocument();
    // Purpose starts unselected
    expect(screen.getByRole("button", { name: "Uji Coba" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Pengukuran Resmi" })).toHaveAttribute("aria-pressed", "false");
    // Case filter starts with "Semua (Dev & Test)" selected
    expect(screen.getByRole("button", { name: "Semua (Dev & Test)" })).toHaveAttribute("aria-pressed", "true");

    expect(await screen.findByText("Suite Hukum Acara Pidana")).toBeInTheDocument();
    expect(screen.getByText("Suite Ketenagakerjaan")).toBeInTheDocument();

    // K-14 (SCRUM-282): LLM judge dipilih saat menilai, bukan saat membuat sesi.
    expect(screen.queryByRole("combobox", { name: /Provider Penilai/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/PBI-14/i)).not.toBeInTheDocument();
  });

  it("handles suite selection, Select All, and Clear Selection", async () => {
    const user = userEvent.setup();
    renderForm();

    const suite1Check = await screen.findByRole("checkbox", {
      name: "Suite Hukum Acara Pidana",
    });
    const suite2Check = screen.getByRole("checkbox", {
      name: "Suite Ketenagakerjaan",
    });

    expect(suite1Check).not.toBeChecked();
    expect(suite2Check).not.toBeChecked();
    expect(screen.getByText("0 suite dipilih.")).toBeInTheDocument();

    // Toggle individual checkbox on and off
    await user.click(suite1Check);
    expect(suite1Check).toBeChecked();
    expect(screen.getByText("1 suite dipilih.")).toBeInTheDocument();

    await user.click(suite1Check);
    expect(suite1Check).not.toBeChecked();
    expect(screen.getByText("0 suite dipilih.")).toBeInTheDocument();

    // "Pilih Semua"
    await user.click(screen.getByRole("button", { name: "Pilih Semua" }));
    expect(suite1Check).toBeChecked();
    expect(suite2Check).toBeChecked();
    expect(screen.getByText("2 suite dipilih.")).toBeInTheDocument();

    // "Hapus Pilihan"
    await user.click(screen.getByRole("button", { name: "Hapus Pilihan" }));
    expect(suite1Check).not.toBeChecked();
    expect(suite2Check).not.toBeChecked();
    expect(screen.getByText("0 suite dipilih.")).toBeInTheDocument();
  });

  it("handles suite loading, error, and empty states", () => {
    // Loading state
    useSuitesMock.mockReturnValueOnce({
      status: "loading",
      suites: [],
      reload: vi.fn(),
    });
    const { unmount: unmount1 } = renderForm();
    expect(screen.getByTestId("suites-loading")).toBeInTheDocument();
    unmount1();

    // Error state with retry
    const reloadMock = vi.fn();
    useSuitesMock.mockReturnValueOnce({
      status: "error",
      suites: [],
      reload: reloadMock,
    });
    const { unmount: unmount2 } = renderForm();
    expect(screen.getByTestId("suites-error")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(reloadMock).toHaveBeenCalledTimes(1);
    unmount2();

    // Empty state
    useSuitesMock.mockReturnValueOnce({
      status: "ready",
      suites: [],
      reload: vi.fn(),
    });
    renderForm();
    expect(screen.getByTestId("suites-empty")).toBeInTheDocument();
  });

  it("displays non-blocking warning when repeat count is 1", async () => {
    const user = userEvent.setup();
    renderForm();

    const repeatInput = screen.getByLabelText(/Jumlah Pengulangan/i);
    expect(screen.queryByTestId("repeat-single-warning")).not.toBeInTheDocument();

    await user.clear(repeatInput);
    await user.type(repeatInput, "1");

    expect(screen.getByTestId("repeat-single-warning")).toBeInTheDocument();
    expect(
      screen.getByText(/1x pengulangan disarankan hanya jika model berjalan/i),
    ).toBeInTheDocument();
  });

  it("handles deleting and typing new values in repeat count smoothly", async () => {
    const user = userEvent.setup();
    renderForm();

    const repeatInput = screen.getByLabelText(/Jumlah Pengulangan/i);
    expect(repeatInput).toHaveValue(3);

    // Typing a valid number
    await user.clear(repeatInput);
    await user.type(repeatInput, "4");
    expect(repeatInput).toHaveValue(4);
  });

  it("requests cost summary and displays summary details", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);

    renderForm();

    // Select a suite
    await user.click(
      screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }),
    );

    // Select a product
    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // Click "Tinjau Ringkasan Biaya"
    const summaryBtn = screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" });
    expect(summaryBtn).toBeEnabled();
    await user.click(summaryBtn);

    expect(mockGetMeasurementSummary).toHaveBeenCalledWith({
      suite_ids: ["suite-1"],
      case_filter: "both",
      repeat_count: 3,
      product_id: "prod-gemini",
    });

    await waitFor(() => {
      expect(screen.getByTestId("summary-card")).toBeInTheDocument();
    });

    expect(screen.getByText("40")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("Rp 250.000")).toBeInTheDocument();
  });

  it("disables Mulai button and shows alert when budget is exceeded (AC5)", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockRejectedValue(
      new ApiError(
        422,
        "BUDGET_EXCEEDED",
        "Perkiraan biaya melebihi sisa anggaran",
        null,
        [],
        null,
        {
          product_name: "Gemini 1.5 Pro",
          remaining_budget_idr: "50000.00",
          estimated_cost_idr: "250000.00",
        },
      ),
    );

    renderForm();

    // Fill form
    await user.type(
      screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i),
      "Tes Batas Anggaran",
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }),
    );
    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // Request summary
    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));

    await waitFor(() => {
      expect(screen.getByTestId("summary-budget-exceeded")).toBeInTheDocument();
    });

    expect(screen.getByText(/Anggaran Produk Tidak Mencukupi/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Perkiraan biaya melebihi sisa anggaran produk Gemini 1.5 Pro/i),
    ).toBeInTheDocument();

    // Mulai button must be disabled per AC5
    const startBtn = screen.getByRole("button", { name: "Mulai Pengukuran" });
    expect(startBtn).toBeDisabled();
  });

  it("discards stale summary when inputs change while summary request is in flight", async () => {
    const user = userEvent.setup();
    let resolveSummary!: (value: SummaryResponse) => void;
    mockGetMeasurementSummary.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSummary = resolve;
        }),
    );

    renderForm();

    const suite1Check = screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" });
    await user.click(suite1Check);
    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // Click fetch summary (in flight)
    const summaryBtn = screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" });
    await user.click(summaryBtn);
    expect(screen.getByRole("button", { name: "Menghitung…" })).toBeInTheDocument();

    // While in flight, user unchecks suite1
    await user.click(suite1Check);

    // Re-check suite1: button must not be stuck on "Menghitung…"
    await user.click(suite1Check);
    expect(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" })).toBeEnabled();

    // Stale summary now resolves
    await act(async () => {
      resolveSummary(MOCK_SUMMARY);
    });

    // Summary must NOT be saved and Mulai button must remain disabled
    expect(screen.queryByTestId("summary-card")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mulai Pengukuran" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" })).toBeEnabled();
  });

  it("discards stale summary error when inputs change while summary request is in flight", async () => {
    const user = userEvent.setup();
    let rejectSummary!: (err: unknown) => void;
    mockGetMeasurementSummary.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectSummary = reject;
        }),
    );

    renderForm();

    const suite1Check = screen.getByRole("checkbox", {
      name: "Suite Hukum Acara Pidana",
    });
    await user.click(suite1Check);

    const productSelect = await screen.findByRole("combobox", {
      name: /Pilih Produk AI/i,
    });
    await user.selectOptions(productSelect, "prod-gemini");

    const summaryBtn = screen.getByRole("button", {
      name: "Tinjau Ringkasan Biaya",
    });
    await user.click(summaryBtn);

    // While in flight, user unchecks suite1
    await user.click(suite1Check);

    // Re-check suite1: button must be enabled
    await user.click(suite1Check);
    expect(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" })).toBeEnabled();

    // Stale summary now rejects with an error
    await act(async () => {
      rejectSummary(new Error("Network error"));
    });

    // Summary error must NOT be shown
    expect(screen.queryByText("Network error")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" })).toBeEnabled();
  });

  it("handles confirmation modal and starts measurement session successfully", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
    mockStartMeasurement.mockResolvedValue({
      session_id: "sess-999",
      status: "queued",
      queued_at: "2026-11-03T12:00:00Z",
    });

    renderForm();

    // Fill label
    const labelInput = screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i);
    await user.type(labelInput, "Pengukuran Resmi Q4");

    // Select "Pengukuran Resmi"
    await user.click(screen.getByRole("button", { name: "Pengukuran Resmi" }));

    // Select suite
    await user.click(
      screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }),
    );

    // Select product
    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // Get summary first
    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
    await waitFor(() => {
      expect(screen.getByTestId("summary-card")).toBeInTheDocument();
    });

    // Start button should now be enabled
    const startBtn = screen.getByRole("button", { name: "Mulai Pengukuran" });
    expect(startBtn).toBeEnabled();

    // Click start to open confirm dialog
    await user.click(startBtn);
    expect(screen.getByTestId("start-confirm-dialog")).toBeInTheDocument();
    expect(screen.getByText(/Pengukuran Resmi Q4/)).toBeInTheDocument();
    expect(screen.getByText(/120 panggilan/i)).toBeInTheDocument();

    // Confirm start
    const confirmBtn = screen.getByRole("button", { name: "Ya, Mulai Pengukuran" });
    await user.click(confirmBtn);

    expect(mockStartMeasurement).toHaveBeenCalledWith({
      suite_ids: ["suite-1"],
      case_filter: "both",
      repeat_count: 3,
      product_id: "prod-gemini",
      label: "Pengukuran Resmi Q4",
      purpose: "official",
    });

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/runs/sess-999");
    });
  });

  it("turns Mulai on without a judge, since the judge is chosen at grading (K-14)", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
    renderForm();
    await user.type(screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i), "Sesi Tanpa Penilai");
    await user.click(screen.getByRole("button", { name: "Uji Coba" }));
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
    await screen.findByTestId("summary-card");

    expect(screen.getByRole("button", { name: "Mulai Pengukuran" })).toBeEnabled();
  });

  it("navigates back to /runs when Batal is clicked", async () => {
    const user = userEvent.setup();
    renderForm();

    const cancelBtn = screen.getByRole("button", { name: "Batal" });
    await user.click(cancelBtn);

    expect(pushMock).toHaveBeenCalledWith("/runs");
  });

  it("handles purpose and case filter changes", async () => {
    const user = userEvent.setup();
    renderForm();

    const trialBtn = screen.getByRole("button", { name: "Uji Coba" });
    const officialBtn = screen.getByRole("button", { name: "Pengukuran Resmi" });

    // Initially neither purpose is selected
    expect(trialBtn).toHaveAttribute("aria-pressed", "false");
    expect(officialBtn).toHaveAttribute("aria-pressed", "false");

    // Select "Uji Coba"
    await user.click(trialBtn);
    expect(trialBtn).toHaveAttribute("aria-pressed", "true");
    expect(officialBtn).toHaveAttribute("aria-pressed", "false");

    // Change purpose to "Pengukuran Resmi"
    await user.click(officialBtn);
    expect(officialBtn).toHaveAttribute("aria-pressed", "true");
    expect(trialBtn).toHaveAttribute("aria-pressed", "false");

    // Change case filter to "Hanya Dev"
    const devFilterBtn = screen.getByRole("button", { name: "Hanya Dev" });
    await user.click(devFilterBtn);
    expect(devFilterBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("invalidates summary when inputs change after summary is loaded", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
    renderForm();

    const suite1Check = screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" });
    await user.click(suite1Check);

    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // Fetch summary
    const summaryBtn = screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" });
    await user.click(summaryBtn);
    expect(await screen.findByTestId("summary-card")).toBeInTheDocument();

    // Change product -> invalidates summary
    await user.selectOptions(productSelect, "prod-deepseek");
    expect(screen.queryByTestId("summary-card")).not.toBeInTheDocument();

    // Re-fetch summary
    await user.click(summaryBtn);
    expect(await screen.findByTestId("summary-card")).toBeInTheDocument();

    // Toggle suite -> invalidates summary
    await user.click(suite1Check);
    expect(screen.queryByTestId("summary-card")).not.toBeInTheDocument();

    // Re-select suite and re-fetch
    await user.click(suite1Check);
    await user.click(summaryBtn);
    expect(await screen.findByTestId("summary-card")).toBeInTheDocument();

    // Change case filter -> invalidates summary
    const testFilterBtn = screen.getByRole("button", { name: "Hanya Test" });
    await user.click(testFilterBtn);
    expect(screen.queryByTestId("summary-card")).not.toBeInTheDocument();

    // Re-fetch and change repeat count -> invalidates summary
    await user.click(summaryBtn);
    expect(await screen.findByTestId("summary-card")).toBeInTheDocument();
    const repeatInput = screen.getByLabelText(/Jumlah Pengulangan/i);
    fireEvent.change(repeatInput, { target: { value: "4" } });
    expect(screen.queryByTestId("summary-card")).not.toBeInTheDocument();
  });

  it("handles summary fetch error states (Error and non-Error)", async () => {
    const user = userEvent.setup();
    renderForm();

    const summaryBtn = screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" });
    // Guard check when no suite / product selected
    fireEvent.click(summaryBtn);
    expect(mockGetMeasurementSummary).not.toHaveBeenCalled();

    // Guard check when suite selected, but product is not yet selected
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    fireEvent.click(summaryBtn);
    expect(mockGetMeasurementSummary).not.toHaveBeenCalled();

    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // 1. Error instance
    mockGetMeasurementSummary.mockRejectedValueOnce(new Error("Timeout server"));
    await user.click(summaryBtn);
    expect(await screen.findByText("Timeout server")).toBeInTheDocument();

    // 2. Error instance with empty message
    mockGetMeasurementSummary.mockRejectedValueOnce(new Error(""));
    await user.click(summaryBtn);
    expect(await screen.findByText("Gagal memuat ringkasan pengukuran.")).toBeInTheDocument();

    // 3. Non-Error throw
    mockGetMeasurementSummary.mockRejectedValueOnce("Unknown failure");
    await user.click(summaryBtn);
    expect(await screen.findByText("Gagal memuat ringkasan pengukuran.")).toBeInTheDocument();
  });

  it("handles start dialog cancel, Escape key, errors, and budget exceeded in dialog", async () => {
    const user = userEvent.setup();
    mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
    renderForm();

    // Fill form
    await user.type(screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i), "Sesi Uji");
    await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
    const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
    await user.selectOptions(productSelect, "prod-gemini");

    // Fetch summary
    await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
    await screen.findByTestId("summary-card");

    // Start button remains disabled until purpose is selected
    const startBtn = screen.getByRole("button", { name: "Mulai Pengukuran" });
    expect(startBtn).toBeDisabled();

    // Select purpose
    await user.click(screen.getByRole("button", { name: "Uji Coba" }));
    expect(startBtn).toBeEnabled();

    // Open confirm dialog
    await user.click(startBtn);
    const dialog = screen.getByTestId("start-confirm-dialog");
    expect(dialog).toBeInTheDocument();

    // Close via Escape / onCancel event
    await act(async () => {
      dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(screen.queryByTestId("start-confirm-dialog")).not.toBeInTheDocument();

    // Re-open dialog and click "Batal"
    await user.click(startBtn);
    const dialog2 = screen.getByTestId("start-confirm-dialog");
    const dialogCancelBtn = within(dialog2).getByRole("button", { name: "Batal" });
    await user.click(dialogCancelBtn);
    expect(screen.queryByTestId("start-confirm-dialog")).not.toBeInTheDocument();

    // Re-open dialog
    await user.click(startBtn);
    const dialog3 = screen.getByTestId("start-confirm-dialog");

    // Cancel is ignored while isStarting is in flight
    let rejectStart!: (reason: unknown) => void;
    mockStartMeasurement.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectStart = reject;
        }),
    );
    const confirmBtn = within(dialog3).getByRole("button", { name: "Ya, Mulai Pengukuran" });
    await user.click(confirmBtn);
    expect(screen.getByRole("button", { name: "Memulai…" })).toBeInTheDocument();
    await act(async () => {
      dialog3.dispatchEvent(new Event("cancel", { cancelable: true }));
    });
    expect(screen.getByTestId("start-confirm-dialog")).toBeInTheDocument();

    // 1. Error instance when starting
    await act(async () => {
      rejectStart(new Error("Gagal memulai worker"));
    });
    expect(await screen.findByText("Gagal memulai worker")).toBeInTheDocument();

    // Error with empty message
    mockStartMeasurement.mockRejectedValueOnce(new Error(""));
    await user.click(confirmBtn);
    expect(await screen.findByText("Gagal memulai pengukuran.")).toBeInTheDocument();

    // 2. Non-error string when starting
    mockStartMeasurement.mockRejectedValueOnce("Unknown string");
    await user.click(confirmBtn);
    expect(await screen.findByText("Gagal memulai pengukuran.")).toBeInTheDocument();

    // 3. BUDGET_EXCEEDED when starting
    const budgetError = new ApiError(
      422,
      "BUDGET_EXCEEDED",
      "Budget exceeded",
      null,
      [],
      null,
      {
        product_name: "Gemini 1.5 Pro",
        remaining_budget_idr: "10000.00",
        estimated_cost_idr: "250000.00",
      },
    );
    mockStartMeasurement.mockRejectedValueOnce(budgetError);
    await user.click(confirmBtn);

    // Dialog closes and budget alert appears
    await waitFor(() => {
      expect(screen.queryByTestId("start-confirm-dialog")).not.toBeInTheDocument();
      expect(screen.getByTestId("summary-budget-exceeded")).toBeInTheDocument();
    });
  });

  it("opens the confirmation with showModal when the browser has it", async () => {
    const user = userEvent.setup();
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: showModal, configurable: true });

    try {
      mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
      renderForm();

      await user.type(screen.getByPlaceholderText(/Contoh: Evaluasi Perdata v1.2/i), "Sesi Modal");
      await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
      const productSelect = await screen.findByRole("combobox", { name: /Pilih Produk AI/i });
      await user.selectOptions(productSelect, "prod-gemini");
        await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
      await screen.findByTestId("summary-card");

      // Select purpose so canStart is true
      await user.click(screen.getByRole("button", { name: "Uji Coba" }));

      await user.click(screen.getByRole("button", { name: "Mulai Pengukuran" }));

      expect(showModal).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    }
  });

  it("handles repeat count instant UX typing, NaN reset to default 3, and blur fallback", () => {
    renderForm();
    const repeatInput = screen.getByLabelText(/Jumlah Pengulangan/i);

    // Initial valid value is 3
    expect(repeatInput).toHaveValue(3);

    // Typing a new digit (e.g. typing 4 when 2 was there) instantly becomes 4
    fireEvent.change(repeatInput, { target: { value: "24" } });
    expect(repeatInput).toHaveValue(4);

    // Deleting value leaves it temporarily empty
    fireEvent.change(repeatInput, { target: { value: "" } });
    expect(repeatInput).toHaveValue(null);

    // On blur, empty resets to default 3
    fireEvent.blur(repeatInput);
    expect(repeatInput).toHaveValue(3);

    // Empty or non-numeric resets to default 3 on blur
    fireEvent.change(repeatInput, { target: { value: "" } });
    expect(repeatInput).toHaveValue(null);
    fireEvent.blur(repeatInput);
    expect(repeatInput).toHaveValue(3);

    // Multi-digit where last digit is outside 1-5 (e.g. 29) clamps to 5
    fireEvent.change(repeatInput, { target: { value: "29" } });
    expect(repeatInput).toHaveValue(5);

    // Value exceeding 5 is clamped to 5
    fireEvent.change(repeatInput, { target: { value: "9" } });
    expect(repeatInput).toHaveValue(5);

    // Value below 1 is clamped to 1
    fireEvent.change(repeatInput, { target: { value: "0" } });
    expect(repeatInput).toHaveValue(1);
  });

  describe("active suite search bar", () => {
    it("filters suites case-insensitively and restores the full list when cleared", async () => {
      const user = userEvent.setup();
      renderForm();

      const searchInput = screen.getByRole("searchbox", { name: "Cari suite aktif" });
      expect(searchInput).toHaveAttribute("placeholder", "Cari nama suite…");
      const list = screen.getByTestId("suites-list");
      expect(searchInput.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      await user.type(searchInput, "pIdAnA");
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" })).toBeInTheDocument();
      expect(screen.queryByRole("checkbox", { name: "Suite Ketenagakerjaan" })).not.toBeInTheDocument();

      await user.clear(searchInput);
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" })).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" })).toBeInTheDocument();
    });

    it("shows uniform empty state with next-step guidance and reset action when no suites match", async () => {
      const user = userEvent.setup();
      renderForm();

      const searchInput = screen.getByRole("searchbox", { name: "Cari suite aktif" });
      await user.type(searchInput, "TidakAdaSuiteIni");

      expect(screen.queryByTestId("suites-list")).not.toBeInTheDocument();
      const emptyBox = screen.getByTestId("suites-search-empty");
      expect(within(emptyBox).getByText("Tidak ada suite yang cocok")).toBeInTheDocument();
      expect(
        within(emptyBox).getByText("Ubah atau hapus kata kunci pencarian untuk melihat suite aktif lainnya."),
      ).toBeInTheDocument();

      await user.click(within(emptyBox).getByRole("button", { name: "Reset pencarian" }));
      expect(searchInput).toHaveValue("");
      expect(searchInput).toHaveFocus();
      expect(screen.getByTestId("suites-list")).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" })).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" })).toBeInTheDocument();
    });

    it("hides the search bar during loading, error, and when there are no active suites", () => {
      useSuitesMock.mockReturnValueOnce({ status: "loading", suites: [], reload: vi.fn() });
      const { unmount: unmountLoading } = renderForm();
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
      unmountLoading();

      useSuitesMock.mockReturnValueOnce({ status: "error", suites: [], reload: vi.fn() });
      const { unmount: unmountError } = renderForm();
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
      unmountError();

      useSuitesMock.mockReturnValueOnce({ status: "ready", suites: [], reload: vi.fn() });
      renderForm();
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    });

    it("preserves selected suites and reviewed cost summary when filtering or emptying matches", async () => {
      const user = userEvent.setup();
      mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
      renderForm();

      await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
      await user.selectOptions(await screen.findByRole("combobox", { name: /Pilih Produk AI/i }), "prod-gemini");
      await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
      await waitFor(() => expect(screen.getByTestId("summary-card")).toBeInTheDocument());

      const searchInput = screen.getByRole("searchbox", { name: "Cari suite aktif" });

      // Filter out the selected suite completely
      await user.type(searchInput, "zzz-nonexistent");
      expect(screen.getByTestId("suites-search-empty")).toBeInTheDocument();
      expect(screen.getByText("1 suite dipilih.")).toBeInTheDocument();
      expect(screen.getByTestId("summary-card")).toBeInTheDocument();

      // Filter to the other suite and select it as well
      await user.clear(searchInput);
      await user.type(searchInput, "ketenagakerjaan");
      await user.click(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" }));
      expect(screen.getByText("2 suite dipilih.")).toBeInTheDocument();

      // Clear search and verify both suites remain checked
      await user.clear(searchInput);
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" })).toBeChecked();

      await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
      expect(mockGetMeasurementSummary).toHaveBeenLastCalledWith({
        suite_ids: ["suite-1", "suite-2"],
        case_filter: "both",
        repeat_count: 3,
        product_id: "prod-gemini",
      });
    });

    it("distinguishes suites with similar names", async () => {
      const user = userEvent.setup();
      useSuitesMock.mockReturnValue({
        status: "ready",
        suites: [
          { ...MOCK_SUITES[0], id: "s-1", name: "Suite Hukum Pidana" },
          { ...MOCK_SUITES[0], id: "s-2", name: "Suite Hukum Pidana Khusus" },
          { ...MOCK_SUITES[1], id: "s-3", name: "Suite Hukum Perdata" },
        ],
        reload: vi.fn(),
      });
      renderForm();

      const searchInput = screen.getByRole("searchbox", { name: "Cari suite aktif" });
      await user.type(searchInput, "Pidana");
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Pidana" })).toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Pidana Khusus" })).toBeInTheDocument();
      expect(screen.queryByRole("checkbox", { name: "Suite Hukum Perdata" })).not.toBeInTheDocument();

      await user.type(searchInput, " Khusus");
      expect(screen.queryByRole("checkbox", { name: "Suite Hukum Pidana" })).not.toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Pidana Khusus" })).toBeInTheDocument();
    });

    it("handles a very large list of active suites without losing selection", async () => {
      const user = userEvent.setup();
      const manySuites: Suite[] = Array.from({ length: 120 }, (_, i) => ({
        ...MOCK_SUITES[0],
        id: `suite-${i + 1}`,
        name: `Suite Uji Hukum ${String(i + 1).padStart(3, "0")}`,
      }));
      useSuitesMock.mockReturnValue({ status: "ready", suites: manySuites, reload: vi.fn() });
      renderForm();

      expect(screen.getAllByRole("checkbox")).toHaveLength(120);

      await user.click(screen.getByRole("checkbox", { name: "Suite Uji Hukum 001" }));
      const searchInput = screen.getByRole("searchbox", { name: "Cari suite aktif" });
      await user.type(searchInput, "119");

      const visibleCheckboxes = screen.getAllByRole("checkbox");
      expect(visibleCheckboxes).toHaveLength(1);
      expect(visibleCheckboxes[0]).toHaveAccessibleName("Suite Uji Hukum 119");

      await user.click(visibleCheckboxes[0]);
      await user.clear(searchInput);

      expect(screen.getAllByRole("checkbox")).toHaveLength(120);
      expect(screen.getByRole("checkbox", { name: "Suite Uji Hukum 001" })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "Suite Uji Hukum 119" })).toBeChecked();
      expect(screen.getByText("2 suite dipilih.")).toBeInTheDocument();
    });

    it("renders search label, placeholder, and empty state in English when locale is en", async () => {
      const user = userEvent.setup();
      render(
        <LocaleProvider locale="en">
          <ToastProvider>
            <CreateMeasurementForm />
          </ToastProvider>
        </LocaleProvider>,
      );

      const searchInput = screen.getByRole("searchbox", { name: "Search active suites" });
      expect(searchInput).toHaveAttribute("placeholder", "Search suite name…");

      await user.type(searchInput, "nonexistent");
      expect(screen.getByText("No matching suites")).toBeInTheDocument();
      expect(
        screen.getByText("Change or clear the search keyword to see other active suites."),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Reset search" })).toBeInTheDocument();
    });

    it("renders chips for selected suites under the checkbox list and deselects via the x button", async () => {
      const user = userEvent.setup();
      mockGetMeasurementSummary.mockResolvedValue(MOCK_SUMMARY);
      renderForm();

      expect(screen.queryByTestId("selected-suites-chips")).not.toBeInTheDocument();

      await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
      await user.click(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" }));

      const chips = screen.getByTestId("selected-suites-chips");
      expect(chips).toHaveAccessibleName("Suite terpilih");
      expect(within(chips).getByText("Suite Hukum Acara Pidana")).toBeInTheDocument();
      expect(within(chips).getByText("Suite Ketenagakerjaan")).toBeInTheDocument();

      // Position check: chips appear after the suites checkbox list
      const list = screen.getByTestId("suites-list");
      expect(list.compareDocumentPosition(chips) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

      // Review cost summary, then deselect one suite via chip X while filtered out
      await user.selectOptions(await screen.findByRole("combobox", { name: /Pilih Produk AI/i }), "prod-gemini");
      await user.click(screen.getByRole("button", { name: "Tinjau Ringkasan Biaya" }));
      await waitFor(() => expect(screen.getByTestId("summary-card")).toBeInTheDocument());

      await user.type(screen.getByRole("searchbox", { name: "Cari suite aktif" }), "zzz-none");
      expect(screen.getByTestId("suites-search-empty")).toBeInTheDocument();
      expect(within(chips).getByText("Suite Hukum Acara Pidana")).toBeInTheDocument();

      await user.click(within(chips).getByRole("button", { name: "Hapus pilihan Suite Hukum Acara Pidana" }));

      expect(within(chips).queryByText("Suite Hukum Acara Pidana")).not.toBeInTheDocument();
      expect(within(chips).getByText("Suite Ketenagakerjaan")).toBeInTheDocument();
      expect(screen.getByText("1 suite dipilih.")).toBeInTheDocument();
      expect(screen.queryByTestId("summary-card")).not.toBeInTheDocument();

      // Clear search and verify checkbox state matches chip removal
      await user.clear(screen.getByRole("searchbox", { name: "Cari suite aktif" }));
      expect(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" })).not.toBeChecked();
      expect(screen.getByRole("checkbox", { name: "Suite Ketenagakerjaan" })).toBeChecked();

      // Remove remaining chip and verify chip container disappears
      await user.click(within(chips).getByRole("button", { name: "Hapus pilihan Suite Ketenagakerjaan" }));
      expect(screen.queryByTestId("selected-suites-chips")).not.toBeInTheDocument();
      expect(screen.getByText("0 suite dipilih.")).toBeInTheDocument();
    });

    it("renders selected suite chip labels in English when locale is en", async () => {
      const user = userEvent.setup();
      render(
        <LocaleProvider locale="en">
          <ToastProvider>
            <CreateMeasurementForm />
          </ToastProvider>
        </LocaleProvider>,
      );

      await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
      const chips = screen.getByRole("list", { name: "Selected suites" });
      expect(
        within(chips).getByRole("button", { name: "Deselect Suite Hukum Acara Pidana" }),
      ).toBeInTheDocument();
    });

    it("falls back to a generic label instead of raw ID when a selected suite disappears from active suites", async () => {
      const user = userEvent.setup();
      const { rerender } = renderForm();

      await user.click(screen.getByRole("checkbox", { name: "Suite Hukum Acara Pidana" }));
      expect(screen.getByText("1 suite dipilih.")).toBeInTheDocument();

      useSuitesMock.mockReturnValue({
        status: "ready",
        suites: [MOCK_SUITES[1]],
        reload: vi.fn(),
      });
      rerender(
        <ToastProvider>
          <CreateMeasurementForm />
        </ToastProvider>,
      );

      const chips = screen.getByTestId("selected-suites-chips");
      expect(within(chips).getByText("Suite tidak tersedia")).toBeInTheDocument();
      expect(within(chips).queryByText("suite-1")).not.toBeInTheDocument();

      await user.click(within(chips).getByRole("button", { name: "Hapus pilihan Suite tidak tersedia" }));
      expect(screen.queryByTestId("selected-suites-chips")).not.toBeInTheDocument();
      expect(screen.getByText("0 suite dipilih.")).toBeInTheDocument();
    });
  });
});
