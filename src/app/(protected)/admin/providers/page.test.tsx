import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { ApiError } from "@/lib/apiClient";
import {
  createProduct,
  deleteProduct,
  listProducts,
  setProductActive,
  testConnection,
  updateProduct,
} from "@/lib/providers/providerApi";
import type { AiProduct, AiProductListItem } from "@/types/provider";
import ProvidersPage from "./page";

// providerApi has its own request tests; here only the page's reaction matters.
vi.mock("@/lib/providers/providerApi", () => ({
  listProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  setProductActive: vi.fn(),
  testConnection: vi.fn(),
  deleteProduct: vi.fn(),
}));

const list = vi.mocked(listProducts);
const create = vi.mocked(createProduct);
const update = vi.mocked(updateProduct);
const toggle = vi.mocked(setProductActive);
const test = vi.mocked(testConnection);
const remove = vi.mocked(deleteProduct);

function product(overrides: Partial<AiProduct> = {}): AiProduct {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    name: "DeepSeek",
    measurement_type: "automatic",
    provider_type: "openai_compatible",
    base_url: "https://api.deepseek.com/chat/completions",
    model_name: "deepseek-v4-flash",
    credential_hint: "a1b2",
    has_credential: true,
    rate_limit_per_minute: 10,
    monthly_budget_idr: "1500000.00",
    is_active: true,
    last_test_at: null,
    last_test_status: null,
    last_test_message: null,
    last_test_error_category: null,
    created_by: "22222222-2222-2222-2222-222222222222",
    created_at: "2026-09-29T01:00:00Z",
    updated_at: "2026-09-29T01:00:00Z",
    ...overrides,
  };
}

/** A list row: GET /admin/providers adds the derived columns from SCRUM-210 (server#91). */
function listItem(overrides: Partial<AiProductListItem> = {}): AiProductListItem {
  return { ...product(), session_count: 4, remaining_budget_idr: "250000.00", ...overrides };
}

function renderPage() {
  return render(
    <ToastProvider>
      <ProvidersPage />
    </ToastProvider>,
  );
}

async function row(name: string) {
  return (await screen.findByRole("cell", { name })).closest("tr") as HTMLElement;
}

beforeEach(() => {
  for (const mock of [list, create, update, toggle, test, remove]) mock.mockReset();
});

describe("ProvidersPage list", () => {
  it("shows Daftarkan produk with a plus icon on the left, the name unchanged (SCRUM-390)", async () => {
    list.mockResolvedValue([]);
    renderPage();
    const register = screen.getAllByRole("button", { name: "Daftarkan produk" })[0];
    expect(register).toHaveClass("bg-ink", "text-paper");
    expect(register.firstElementChild?.tagName.toLowerCase()).toBe("svg");
    expect(register.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  // Positive: every column from the ticket.
  it("lists active products with type, model, masked key, limit, Rupiah budget and status", async () => {
    list.mockResolvedValue([listItem()]);
    renderPage();

    const cells = within(await row("DeepSeek"));
    expect(cells.getByText("OpenAI-compatible")).toBeInTheDocument();
    expect(cells.getByText("deepseek-v4-flash")).toBeInTheDocument();
    expect(cells.getByLabelText("Kredensial berakhiran a1b2")).toBeInTheDocument();
    expect(cells.getByText("10")).toBeInTheDocument();
    expect(cells.getByText(/Rp\s?1\.500\.000/)).toBeInTheDocument();
    expect(cells.getByText("Aktif")).toBeInTheDocument();
    expect(cells.getByText("Belum pernah diuji")).toBeInTheDocument();
    expect(list).toHaveBeenCalledWith(true);
  });

  it("switches to the Nonaktif tab and asks for inactive products", async () => {
    const user = userEvent.setup();
    list.mockResolvedValueOnce([listItem()]).mockResolvedValueOnce([listItem({ name: "GPT", is_active: false })]);
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));

    expect(await row("GPT")).toBeInTheDocument();
    expect(list).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("tab", { name: "Nonaktif" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the last failed test as a plain reason with a suggested fix, keeping the raw text under Lihat detail", async () => {
    list.mockResolvedValue([
      listItem({
        last_test_status: "failed",
        last_test_error_category: "access_denied",
        last_test_message: "provider returned HTTP 401",
        last_test_at: "2026-09-29T02:00:00Z",
      }),
    ]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByText("Gagal: Akses ditolak karena API key tidak valid atau sudah tidak berlaku.")).toBeInTheDocument();
    expect(cells.getByText(/kolom Kredensial/)).toBeInTheDocument();
    expect(cells.getByText("Lihat detail")).toBeInTheDocument();
    expect(cells.getByText("provider returned HTTP 401")).not.toBeVisible();
  });

  // A product tested before SCRUM-133 has no category stored.
  it("falls back to a generic reason when the product has no category", async () => {
    list.mockResolvedValue([
      listItem({ last_test_status: "failed", last_test_message: "could not connect", last_test_at: "2026-09-29T02:00:00Z" }),
    ]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByText(/belum dikenali aplikasi ini/)).toBeInTheDocument();
    expect(cells.getByText("could not connect")).toBeInTheDocument();
  });

  it("hides Lihat detail when there is no raw message", async () => {
    list.mockResolvedValue([
      listItem({ last_test_status: "failed", last_test_error_category: "timeout", last_test_message: null, last_test_at: "2026-09-29T02:00:00Z" }),
    ]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByText(/15 detik/)).toBeInTheDocument();
    expect(cells.queryByText("Lihat detail")).not.toBeInTheDocument();
    expect(cells.queryByText(/tanpa keterangan/)).not.toBeInTheDocument();
  });

  // The raw message is third-party text, so it must never render as HTML.
  it("shows markup in the raw provider message as plain text, never as HTML", async () => {
    const payload = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    list.mockResolvedValue([
      listItem({ last_test_status: "failed", last_test_error_category: "unknown", last_test_message: payload, last_test_at: "2026-09-29T02:00:00Z" }),
    ]);
    renderPage();
    const deepseekRow = await row("DeepSeek");

    expect(within(deepseekRow).getByText(payload)).toBeInTheDocument();
    expect(deepseekRow.querySelector("img, script")).toBeNull();
  });

  // Negative / states
  it("offers to register the first product when the list is empty", async () => {
    list.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText("Belum ada produk AI aktif")).toBeInTheDocument();
  });

  it("shows an error with a retry that loads again", async () => {
    const user = userEvent.setup();
    list.mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValueOnce([listItem()]);
    renderPage();

    expect(await screen.findByText("Gagal memuat produk AI.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /coba lagi/i }));

    expect(await row("DeepSeek")).toBeInTheDocument();
  });

  // Edge (SCRUM-204 E2E, phone): the table is wider than a phone screen.
  it("keeps the table's screen-reader labels inside its scroll box, so the page does not widen", async () => {
    // The "Tidak berlaku" labels are sr-only, which is position: absolute. Without a
    // positioned scroll box they escape it and stretch the whole page to the table's width (F2).
    list.mockResolvedValue([listItem()]);
    renderPage();

    const table = (await row("DeepSeek")).closest("table") as HTMLElement;

    expect(table.parentElement).toHaveClass("overflow-x-auto", "relative");
  });

  it("shows the empty state outside the table, so a phone does not have to scroll to read it", async () => {
    // Inside a table cell the message is centred across the table's full width (F5).
    list.mockResolvedValue([]);
    renderPage();

    const empty = await screen.findByText("Belum ada produk AI aktif");

    expect(empty.closest("table")).toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

describe("ProvidersPage type filter and columns (PBI-23 AC6)", () => {
  const typeFilter = () => within(screen.getByRole("group", { name: "Jenis pengukuran" }));

  it("shows the type badge, provider and registration date of each product", async () => {
    list.mockResolvedValue([
      listItem({ vendor_label: "OpenAI-compatible", created_at: "2026-10-29T05:00:00Z" }),
      listItem({
        id: "33333333-3333-3333-3333-333333333333",
        name: "Justisio",
        measurement_type: "manual",
        vendor_name: "PT Justisio Contoh",
        vendor_label: "PT Justisio Contoh",
        created_at: "2026-10-30T05:00:00Z",
      }),
    ]);
    renderPage();

    const deepseek = within(await row("DeepSeek"));
    expect(deepseek.getByText("Otomatis")).toBeInTheDocument();
    expect(deepseek.getByText("OpenAI-compatible")).toBeInTheDocument();
    expect(deepseek.getByText("29 Okt 2026")).toBeInTheDocument();
    const justisio = within(await row("Justisio"));
    expect(justisio.getByText("Manual")).toBeInTheDocument();
    expect(justisio.getByText("PT Justisio Contoh")).toBeInTheDocument();
    expect(justisio.getByText("30 Okt 2026")).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual(
      expect.arrayContaining(["Jenis", "Penyedia / jenis API", "Didaftarkan"]),
    );
  });

  // PBI-25 AC12: the actions column has a visible header, and every action is an icon with a tooltip.
  it("titles the actions column Aksi", async () => {
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeVisible();
    expect(screen.getByText("Aksi")).not.toHaveClass("sr-only");
  });

  it.each([
    ["Uji koneksi", "Uji koneksi"],
    ["Ubah", "Ubah"],
    ["Nonaktifkan", "Nonaktifkan"],
    ["Hapus", "Hapus"],
  ])("shows %s as an icon only, with a tooltip on hover", async (action, tooltip) => {
    // Arrange
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");
    const icon = screen.getByRole("button", { name: `${action} DeepSeek` });

    // Act
    await user.hover(icon);

    // Assert
    expect(icon.textContent).toBe("");
    expect(screen.getByRole("tooltip")).toHaveTextContent(tooltip);
  });

  it("shows Aktifkan as an icon only on an inactive product", async () => {
    // Arrange
    const user = userEvent.setup();
    list.mockResolvedValue([listItem({ is_active: false })]);
    renderPage();
    await row("DeepSeek");
    const icon = await screen.findByRole("button", { name: "Aktifkan DeepSeek" });

    // Act
    await user.hover(icon);

    // Assert
    expect(icon.textContent).toBe("");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Aktifkan");
  });

  it("starts with every type selected", async () => {
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    expect(typeFilter().getByRole("button", { name: "Semua" })).toHaveAttribute("aria-pressed", "true");
    expect(list).toHaveBeenCalledWith(true);
  });

  it("asks the server for one type and keeps it when the status tab changes", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(typeFilter().getByRole("button", { name: "Manual" }));
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(true, "manual"));
    expect(typeFilter().getByRole("button", { name: "Manual" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(false, "manual"));

    await user.click(typeFilter().getByRole("button", { name: "Semua" }));
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(false));
  });

  it.each([
    ["Otomatis", "Aktif", "Belum ada produk AI otomatis yang aktif"],
    ["Manual", "Aktif", "Belum ada produk AI manual yang aktif"],
    ["Otomatis", "Nonaktif", "Tidak ada produk AI otomatis yang nonaktif"],
    ["Manual", "Nonaktif", "Tidak ada produk AI manual yang nonaktif"],
  ])("names the type when %s on %s is empty", async (type, tab, message) => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(typeFilter().getByRole("button", { name: type }));
    await user.click(screen.getByRole("tab", { name: tab }));

    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});

describe("ProvidersPage manual product row (PBI-23 AC3)", () => {
  function manual(): AiProductListItem {
    return listItem({
      id: "44444444-4444-4444-4444-444444444444",
      name: "LegalHero",
      measurement_type: "manual",
      provider_type: null,
      base_url: null,
      model_name: null,
      credential_hint: null,
      has_credential: false,
      rate_limit_per_minute: null,
      monthly_budget_idr: null,
      vendor_name: "PT LegalHero Contoh",
      vendor_label: "PT LegalHero Contoh",
      site_url: "https://legalhero.example",
    });
  }

  it("marks model, key, limit, budget, remaining budget and last test as not applicable", async () => {
    list.mockResolvedValue([manual()]);
    renderPage();

    const cells = within(await row("LegalHero"));
    expect(cells.getAllByText("—")).toHaveLength(6);
    expect(cells.queryByText("Belum pernah diuji")).not.toBeInTheDocument();
  });

  it("draws every not-applicable dash in the same font, also inside the monospace model column", async () => {
    list.mockResolvedValue([manual()]);
    renderPage();

    const cells = within(await row("LegalHero"));
    for (const dash of cells.getAllByText("—")) {
      expect(dash.parentElement).toHaveClass("font-sans");
    }
  });

  // Until SCRUM-202 brings the manual form, Ubah would open automatic fields.
  it("offers Ubah but no connection test for a manual product", async () => {
    list.mockResolvedValue([listItem(), manual()]);
    renderPage();

    const legalhero = within(await row("LegalHero"));
    expect(
      legalhero.queryByRole("button", { name: "Uji koneksi LegalHero" }),
    ).not.toBeInTheDocument();
    for (const action of ["Ubah", "Nonaktifkan", "Hapus"]) {
      expect(legalhero.getByRole("button", { name: `${action} LegalHero` })).toBeInTheDocument();
    }
    const deepseek = within(await row("DeepSeek"));
    for (const action of ["Uji koneksi", "Ubah"]) {
      expect(deepseek.getByRole("button", { name: `${action} DeepSeek` })).toBeInTheDocument();
    }
  });

  it("opens the form on a manual product with its type already chosen", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([manual()]);
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Ubah LegalHero" }));

    expect(await screen.findByRole("dialog", { name: "Ubah produk AI" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Manual/ })).toBeChecked();
  });
});

describe("ProvidersPage connection test (AC3)", () => {
  it("shows a loading state for that product only, then ok with latency", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem(), listItem({ id: "33333333-3333-3333-3333-333333333333", name: "Gemini" })]);
    let finish: (value: { status: "ok"; latency_ms: number }) => void = () => undefined;
    test.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderPage();
    const deepseek = await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));

    expect(within(deepseek).getByText(/Menguji koneksi/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Uji koneksi DeepSeek" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Uji koneksi Gemini" })).not.toHaveAttribute("aria-disabled");

    finish({ status: "ok", latency_ms: 420 });

    expect(await within(deepseek).findByText(/Berhasil · 420 ms/)).toBeInTheDocument();
  });

  it("shows the reason and fix inline when the provider rejects the call", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    test.mockResolvedValue({ status: "failed", error_category: "access_denied", message: "provider returned HTTP 401 invalid key" });
    renderPage();
    const deepseek = await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));

    expect(await within(deepseek).findByText("Gagal: Akses ditolak karena API key tidak valid atau sudah tidak berlaku.")).toBeInTheDocument();
    expect(within(deepseek).queryByText(/^Gagal: provider returned/)).not.toBeInTheDocument();
  });

  it("opens the raw provider message from Lihat detail", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    test.mockResolvedValue({ status: "failed", error_category: "access_denied", message: "provider returned HTTP 401 invalid key" });
    renderPage();
    const deepseek = await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));
    await user.click(await within(deepseek).findByText("Lihat detail"));

    expect(within(deepseek).getByText("provider returned HTTP 401 invalid key")).toBeVisible();
  });

  it("says the test could not run when the request itself fails", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    test.mockRejectedValue(new ApiError(500, "internal_error"));
    renderPage();
    const deepseek = await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));

    expect(await within(deepseek).findByText("Uji koneksi tidak bisa dijalankan saat ini. Tunggu sebentar, lalu coba lagi.")).toBeInTheDocument();
  });
});

describe("ProvidersPage register and edit (AC1, AC2)", () => {
  async function fillCreate(user: ReturnType<typeof userEvent.setup>) {
    const dialog = within(screen.getByRole("dialog", { name: "Daftarkan produk AI" }));
    await user.type(dialog.getByLabelText("Nama"), "Claude");
    await user.selectOptions(dialog.getByLabelText("Jenis API"), "anthropic_messages");
    await user.type(dialog.getByLabelText("URL endpoint"), "https://api.anthropic.com/v1/messages");
    await user.type(dialog.getByLabelText("Model"), "claude-sonnet-5");
    await user.type(dialog.getByLabelText("Kredensial"), "sk-ant-rahasia-9z9z");
    await user.type(dialog.getByLabelText("Limit panggilan per menit"), "10");
    await user.type(dialog.getByLabelText("Budget per bulan (Rp)"), "2500000");
    return dialog;
  }

  it("registers a product with a Rupiah budget and reloads the list", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    create.mockResolvedValue(product({ name: "Claude" }));
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getAllByRole("button", { name: "Daftarkan produk" })[0]);
    const dialog = await fillCreate(user);
    expect(dialog.getByLabelText("Budget per bulan (Rp)")).toHaveValue("2.500.000");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await user.click(screen.getByRole("button", { name: "Ya, simpan" }));

    expect(create).toHaveBeenCalledWith({
      name: "Claude",
      measurement_type: "automatic",
      provider_type: "anthropic_messages",
      base_url: "https://api.anthropic.com/v1/messages",
      model_name: "claude-sonnet-5",
      credential: "sk-ant-rahasia-9z9z",
      rate_limit_per_minute: 10,
      monthly_budget_idr: "2500000",
      model_params: null,
    });
    expect(await screen.findByText("Produk AI terdaftar")).toBeInTheDocument();
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("requires limit, budget and a key before sending anything", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getAllByRole("button", { name: "Daftarkan produk" })[0]);
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Simpan" }));

    expect(create).not.toHaveBeenCalled();
    expect(dialog.getByText("Kredensial wajib diisi.")).toBeInTheDocument();
    expect(dialog.getByText("Limit wajib diisi, bilangan bulat lebih dari 0.")).toBeInTheDocument();
    expect(dialog.getByText("Budget wajib diisi dan lebih dari Rp 0.")).toBeInTheDocument();
  });

  // UAT TC_52: required fields are marked.
  it("marks the required fields on the register form", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getAllByRole("button", { name: "Daftarkan produk" })[0]);
    const dialog = within(screen.getByRole("dialog"));

    expect(dialog.getByText(/wajib diisi\./)).toBeInTheDocument();
    for (const label of ["Nama", "Jenis API", "URL endpoint", "Model", "Kredensial", "Limit panggilan per menit", "Budget per bulan (Rp)"]) {
      expect(dialog.getByLabelText(label)).toHaveAttribute("aria-required", "true");
    }
  });

  it("puts a taken name on the Nama field", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    create.mockRejectedValue(new ApiError(409, "AI_PRODUCT_NAME_TAKEN"));
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getAllByRole("button", { name: "Daftarkan produk" })[0]);
    const dialog = await fillCreate(user);
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await user.click(screen.getByRole("button", { name: "Ya, simpan" }));

    expect(await dialog.findByText("Nama produk sudah dipakai. Pilih nama lain.")).toBeInTheDocument();
  });

  // AC2: the stored key is never loaded into the form.
  it("edits without ever holding the old key, and only sends a key when a new one is typed", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    update.mockResolvedValue(product({ rate_limit_per_minute: 30 }));
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Ubah DeepSeek" }));
    const dialog = within(screen.getByRole("dialog", { name: "Ubah produk AI" }));
    const key = dialog.getByLabelText("Kredensial");

    expect(key).toHaveValue("");
    expect(key).toHaveAttribute("type", "password");
    expect(dialog.getByText(/Kredensial tersimpan \(…a1b2\), isi untuk mengganti/)).toBeInTheDocument();

    const limit = dialog.getByLabelText("Limit panggilan per menit");
    await user.clear(limit);
    await user.type(limit, "30");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));

    expect(update.mock.calls[0]?.[1]).not.toHaveProperty("credential");
    expect(update.mock.calls[0]?.[1]).toMatchObject({ rate_limit_per_minute: 30, monthly_budget_idr: "1500000" });
    expect(await within(await row("DeepSeek")).findByText("30")).toBeInTheDocument();
  });

  // Only the unmount on close drops a typed key; nothing else does.
  it("drops a typed key on close, so it cannot reach another product", async () => {
    const user = userEvent.setup();
    const gemini = listItem({
      id: "33333333-3333-3333-3333-333333333333",
      name: "Gemini",
      credential_hint: "9z9z",
    });
    list.mockResolvedValue([listItem(), gemini]);
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Ubah DeepSeek" }));
    const first = within(screen.getByRole("dialog", { name: "Ubah produk AI" }));
    await user.type(first.getByLabelText("Kredensial"), "sk-deepseek-rahasia-1");
    await user.click(first.getByRole("button", { name: "Batal" }));

    await user.click(screen.getByRole("button", { name: "Ubah Gemini" }));
    const second = within(screen.getByRole("dialog", { name: "Ubah produk AI" }));

    expect(second.getByLabelText("Kredensial")).toHaveValue("");
    expect(second.getByText(/…9z9z/)).toBeInTheDocument();
  });
});

describe("ProvidersPage activate and deactivate (AC4)", () => {
  it("asks for confirmation, then moves the product out of the Aktif tab", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    toggle.mockResolvedValue(product({ is_active: false }));
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Nonaktifkan DeepSeek" }));
    const dialog = within(screen.getByRole("dialog", { name: "Nonaktifkan produk AI" }));
    expect(dialog.getByText(/Riwayat pengukurannya tetap tersimpan/)).toBeInTheDocument();
    expect(toggle).not.toHaveBeenCalled();

    await user.click(dialog.getByRole("button", { name: "Nonaktifkan" }));

    expect(toggle).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111", false);
    await waitFor(() => expect(screen.queryByRole("cell", { name: "DeepSeek" })).not.toBeInTheDocument());
    expect(screen.getByText("Produk AI dinonaktifkan")).toBeInTheDocument();
  });

  it("keeps an inactive product openable for editing", async () => {
    const user = userEvent.setup();
    list.mockResolvedValueOnce([]).mockResolvedValueOnce([listItem({ is_active: false })]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    await user.click(await screen.findByRole("button", { name: "Ubah DeepSeek" }));

    expect(screen.getByRole("dialog", { name: "Ubah produk AI" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aktifkan DeepSeek" })).toBeInTheDocument();
  });
});

describe("ProvidersPage delete (SCRUM-134 #2)", () => {
  it("confirms first, then removes only that product from the list with a toast", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem(), listItem({ id: "33333333-3333-3333-3333-333333333333", name: "Gemini" })]);
    remove.mockResolvedValue(undefined);
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Hapus DeepSeek" }));
    const dialog = within(screen.getByRole("dialog", { name: "Hapus produk AI" }));
    expect(remove).not.toHaveBeenCalled();

    await user.click(dialog.getByRole("button", { name: "Hapus produk" }));

    expect(remove).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111");
    await waitFor(() => expect(screen.queryByRole("cell", { name: "DeepSeek" })).not.toBeInTheDocument());
    expect(screen.getByRole("cell", { name: "Gemini" })).toBeInTheDocument();
    expect(screen.getByText("DeepSeek dihapus")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("offers Hapus on the Nonaktif tab too", async () => {
    const user = userEvent.setup();
    list.mockResolvedValueOnce([]).mockResolvedValueOnce([listItem({ is_active: false })]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));

    expect(await screen.findByRole("button", { name: "Hapus DeepSeek" })).toBeInTheDocument();
  });

  // Negative
  it("keeps the product when the admin cancels", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Hapus DeepSeek" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Batal" }));

    expect(remove).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "DeepSeek" })).toBeInTheDocument();
  });
});

// Branches that had no test before SCRUM-204 touched this page (the file has to stay at 100%).
describe("ProvidersPage remaining branches (SCRUM-204)", () => {
  it("opens the register form from the empty state", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    const buttons = screen.getAllByRole("button", { name: "Daftarkan produk" });
    await user.click(buttons[buttons.length - 1]);

    expect(screen.getByRole("dialog", { name: "Daftarkan produk AI" })).toBeInTheDocument();
  });

  it("does not reload when the type that is already chosen is clicked again", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    await user.click(within(screen.getByRole("group", { name: "Jenis pengukuran" })).getByRole("button", { name: "Semua" }));

    expect(list).toHaveBeenCalledTimes(1);
  });

  it("ignores a list that arrives after the admin already switched tabs", async () => {
    const user = userEvent.setup();
    let late: (products: AiProductListItem[]) => void = () => undefined;
    list
      .mockReturnValueOnce(new Promise((resolve) => (late = resolve)))
      .mockResolvedValueOnce([listItem({ name: "Produk Nonaktif", is_active: false })]);
    renderPage();

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    await row("Produk Nonaktif");
    late([listItem({ name: "Produk Lama" })]);

    await waitFor(() => expect(screen.queryByRole("cell", { name: "Produk Lama" })).not.toBeInTheDocument());
    expect(await row("Produk Nonaktif")).toBeInTheDocument();
  });

  it("ignores a failed list that arrives after the admin already switched tabs", async () => {
    const user = userEvent.setup();
    let late: (reason: Error) => void = () => undefined;
    list
      .mockReturnValueOnce(new Promise((_, reject) => (late = reject)))
      .mockResolvedValueOnce([listItem({ name: "Produk Nonaktif", is_active: false })]);
    renderPage();

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    await row("Produk Nonaktif");
    // act flushes the rejected promise and its state update before the assertions run.
    await act(async () => late(new TypeError("Failed to fetch")));

    expect(screen.queryByText("Gagal memuat produk AI.")).not.toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Produk Nonaktif" })).toBeInTheDocument();
  });

  it("keeps the loading list when a connection test finishes while the tab is reloading", async () => {
    const user = userEvent.setup();
    let finish: (value: { status: "ok"; latency_ms: number }) => void = () => undefined;
    list.mockResolvedValueOnce([listItem()]).mockReturnValueOnce(new Promise(() => undefined));
    test.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));
    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    // act flushes the test result and the row update it triggers before the assertions run.
    await act(async () => finish({ status: "ok", latency_ms: 420 }));

    expect(screen.queryByRole("cell", { name: "DeepSeek" })).not.toBeInTheDocument();
    expect(screen.queryByText("Gagal memuat produk AI.")).not.toBeInTheDocument();
  });

  it("shows 0 ms when the provider answers without a latency", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    test.mockResolvedValue({ status: "ok" } as never);
    renderPage();
    const deepseek = await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));

    expect(await within(deepseek).findByText(/Berhasil · 0 ms/)).toBeInTheDocument();
  });

  it("shows the generic reason when a failed test has no message or category", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    test.mockResolvedValue({ status: "failed" } as never);
    renderPage();
    const deepseek = await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));

    expect(await within(deepseek).findByText(/^Gagal:/)).toBeInTheDocument();
    expect(within(deepseek).queryByText("Lihat detail")).not.toBeInTheDocument();
  });

  it("shows a stored successful test without a latency", async () => {
    list.mockResolvedValue([listItem({ last_test_status: "ok", last_test_at: "2026-10-01T07:00:00Z" })]);
    renderPage();

    const deepseek = await row("DeepSeek");

    expect(within(deepseek).getByText("Berhasil")).toBeInTheDocument();
    expect(within(deepseek).queryByText(/ms/)).not.toBeInTheDocument();
  });

  it("says the product was activated after Aktifkan is confirmed", async () => {
    const user = userEvent.setup();
    list.mockResolvedValueOnce([]).mockResolvedValueOnce([listItem({ is_active: false })]);
    toggle.mockResolvedValue(product({ is_active: true }));
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    await user.click(await screen.findByRole("button", { name: "Aktifkan DeepSeek" }));
    await user.click(within(screen.getByRole("dialog", { name: "Aktifkan produk AI" })).getByRole("button", { name: "Aktifkan" }));

    expect(await screen.findByText("Produk AI diaktifkan")).toBeInTheDocument();
  });

  it("closes the deactivate dialog without changing anything when the admin cancels", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Nonaktifkan DeepSeek" }));
    await user.click(within(screen.getByRole("dialog", { name: "Nonaktifkan produk AI" })).getByRole("button", { name: "Batal" }));

    expect(screen.queryByRole("dialog", { name: "Nonaktifkan produk AI" })).not.toBeInTheDocument();
    expect(toggle).not.toHaveBeenCalled();
  });
});

describe("ProvidersPage session count and remaining budget (PBI-23 AC6, SCRUM-212)", () => {
  it("adds the two columns to the table header", async () => {
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    expect(screen.getByRole("columnheader", { name: "Jumlah sesi" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Sisa anggaran bulan ini" })).toBeInTheDocument();
  });

  // Positive
  it("shows the session count and this month's remaining budget in Rupiah for an automatic product", async () => {
    list.mockResolvedValue([listItem()]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByRole("cell", { name: "4" })).toBeInTheDocument();
    expect(cells.getByText(/Rp\s?250\.000/)).toBeInTheDocument();
    // The monthly budget column still shows the full budget next to it.
    expect(cells.getByText(/Rp\s?1\.500\.000/)).toBeInTheDocument();
  });

  // PO decision (Aileen, 3 Nov): the remaining budget rounds down, so it never looks larger
  // than what is left. The monthly budget column keeps rounding as before.
  it("rounds the remaining budget down to the Rupiah, never up", async () => {
    list.mockResolvedValue([listItem({ remaining_budget_idr: "374999.50" })]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByText(/Rp\s?374\.999$/)).toBeInTheDocument();
    expect(cells.queryByText(/Rp\s?375\.000/)).not.toBeInTheDocument();
  });

  // Edge: a spent-out budget is a real number, not "not applicable".
  it("shows Rp 0 when this month's budget is used up", async () => {
    list.mockResolvedValue([listItem({ remaining_budget_idr: "0.00" })]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByText(/Rp\s?0$/)).toBeInTheDocument();
  });

  // Edge: a product that was never measured shows 0, not a dash.
  it("shows 0 sessions for a product without any session", async () => {
    list.mockResolvedValue([listItem({ session_count: 0 })]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getByRole("cell", { name: "0" })).toBeInTheDocument();
  });

  // Manual products have sessions too (PBI-22) but no budget (D2 table 6).
  it("shows the session count of a manual product and marks its remaining budget as not applicable", async () => {
    list.mockResolvedValue([
      listItem({
        name: "Justisio",
        measurement_type: "manual",
        provider_type: null,
        monthly_budget_idr: null,
        remaining_budget_idr: null,
        session_count: 2,
      }),
    ]);
    renderPage();
    const cells = within(await row("Justisio"));

    expect(cells.getByRole("cell", { name: "2" })).toBeInTheDocument();
    // model, key, limit, budget, remaining budget, last test
    expect(cells.getAllByText("Tidak berlaku")).toHaveLength(6);
  });

  // Negative: the server never sends null for an automatic product, but if it does the
  // page must not print "Rp NaN" or "null".
  it("marks a missing remaining budget on an automatic product as not applicable", async () => {
    list.mockResolvedValue([listItem({ remaining_budget_idr: null })]);
    renderPage();
    const cells = within(await row("DeepSeek"));

    expect(cells.getAllByText("Tidak berlaku")).toHaveLength(1);
    expect(cells.queryByText(/NaN|null/)).not.toBeInTheDocument();
  });

  // PATCH answers with AiProductRead, which has neither column.
  it("keeps both values after an edit that does not touch the budget, without reloading", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    update.mockResolvedValue(product({ rate_limit_per_minute: 30 }));
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Ubah DeepSeek" }));
    const dialog = within(screen.getByRole("dialog", { name: "Ubah produk AI" }));
    const limit = dialog.getByLabelText("Limit panggilan per menit");
    await user.clear(limit);
    await user.type(limit, "30");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));

    const cells = within(await row("DeepSeek"));
    expect(await cells.findByText("30")).toBeInTheDocument();
    expect(cells.getByRole("cell", { name: "4" })).toBeInTheDocument();
    expect(cells.getByText(/Rp\s?250\.000/)).toBeInTheDocument();
    expect(list).toHaveBeenCalledTimes(1);
  });

  // Only the server knows what was spent, so a new budget means a fresh list.
  it("reloads the list after the monthly budget is changed and shows the new remaining budget", async () => {
    const user = userEvent.setup();
    list
      .mockResolvedValueOnce([listItem()])
      .mockResolvedValueOnce([listItem({ monthly_budget_idr: "2000000.00", remaining_budget_idr: "750000.00" })]);
    update.mockResolvedValue(product({ monthly_budget_idr: "2000000.00" }));
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Ubah DeepSeek" }));
    const dialog = within(screen.getByRole("dialog", { name: "Ubah produk AI" }));
    const budget = dialog.getByLabelText("Budget per bulan (Rp)");
    await user.clear(budget);
    await user.type(budget, "2000000");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(await within(await row("DeepSeek")).findByText(/Rp\s?750\.000/)).toBeInTheDocument();
    expect(screen.getByText("Produk AI tersimpan")).toBeInTheDocument();
  });

  it("keeps both values after a connection test", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    test.mockResolvedValue({ status: "ok", latency_ms: 120 });
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Uji koneksi DeepSeek" }));

    const cells = within(await row("DeepSeek"));
    expect(await cells.findByText(/Berhasil · 120 ms/)).toBeInTheDocument();
    expect(cells.getByRole("cell", { name: "4" })).toBeInTheDocument();
    expect(cells.getByText(/Rp\s?250\.000/)).toBeInTheDocument();
  });

  it("moves an activated product out of the Nonaktif tab without reloading the list", async () => {
    const user = userEvent.setup();
    list
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([listItem({ is_active: false })]);
    toggle.mockResolvedValue(product({ is_active: true }));
    renderPage();
    await screen.findByText("Belum ada produk AI aktif");

    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    await user.click(await screen.findByRole("button", { name: "Aktifkan DeepSeek" }));
    await user.click(within(screen.getByRole("dialog", { name: "Aktifkan produk AI" })).getByRole("button", { name: "Aktifkan" }));

    // It leaves the Nonaktif tab without a reload: the toggle never changes the budget.
    await waitFor(() => expect(screen.queryByRole("cell", { name: "DeepSeek" })).not.toBeInTheDocument());
    expect(list).toHaveBeenCalledTimes(2);
  });

  // Corner (page.tsx removeRow): a delete that finishes while the tab is reloading.
  it("keeps the loading list when a delete finishes while the tab is reloading", async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    list.mockResolvedValueOnce([listItem()]).mockReturnValueOnce(new Promise(() => undefined));
    remove.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    renderPage();
    await row("DeepSeek");

    await user.click(screen.getByRole("button", { name: "Hapus DeepSeek" }));
    await user.click(within(screen.getByRole("dialog", { name: "Hapus produk AI" })).getByRole("button", { name: "Hapus produk" }));
    await user.click(screen.getByRole("tab", { name: "Nonaktif" }));
    // act flushes the delete and the row removal it triggers before the assertions run.
    await act(async () => finish());

    expect(screen.queryByRole("cell", { name: "DeepSeek" })).not.toBeInTheDocument();
    expect(screen.queryByText("Tidak ada produk AI nonaktif")).not.toBeInTheDocument();
  });
});

// UAT TC_23: a product with history must not offer the other measurement type at all.
describe("ProvidersPage measurement type lock (AC4)", () => {
  it("disables both type options when the product already has sessions", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem({ name: "Veritask", session_count: 16 })]);
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Ubah Veritask" }));

    await screen.findByRole("dialog", { name: "Ubah produk AI" });
    expect(screen.getByRole("radio", { name: /Manual/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Otomatis/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Otomatis/ })).toBeChecked();
    expect(screen.getByText(/Jenis terkunci karena produk sudah punya riwayat pengukuran/)).toBeInTheDocument();
  });

  it("keeps the type editable for a product without sessions", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem({ session_count: 0 })]);
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Ubah DeepSeek" }));

    await screen.findByRole("dialog", { name: "Ubah produk AI" });
    expect(screen.getByRole("radio", { name: /Manual/ })).toBeEnabled();
    expect(screen.queryByText(/Jenis terkunci/)).not.toBeInTheDocument();
  });
});

describe("ProvidersPage in English", () => {
  it("translates the screen and leaves the product name and the provider's own message", async () => {
    list.mockResolvedValue([
      listItem({
        last_test_status: "failed",
        last_test_error_category: "timeout",
        last_test_message: "provider returned HTTP 401",
        last_test_at: "2026-09-29T02:00:00Z",
      }),
    ]);
    render(
      <LocaleProvider locale="en">
        <ToastProvider>
          <ProvidersPage />
        </ToastProvider>
      </LocaleProvider>,
    );

    expect(await screen.findByRole("heading", { name: "AI products" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "DeepSeek" })).toBeInTheDocument();
    expect(screen.getByText("OpenAI-compatible")).toBeInTheDocument();
    expect(screen.getByText("Failed: Timed out. The provider did not respond within 15 seconds.")).toBeInTheDocument();
    expect(screen.getByText("See details")).toBeInTheDocument();
    expect(screen.getByText("provider returned HTTP 401")).toBeInTheDocument();
  });
});

describe("ProvidersPage dialogs close and give focus back (SCRUM-406 AC2)", () => {
  function pressEscape(dialog: HTMLElement) {
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
  }

  it("closes the edit dialog on Escape and focuses Ubah again", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    const trigger = screen.getByRole("button", { name: "Ubah DeepSeek" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Ubah produk AI" });
    await user.click(within(dialog).getByLabelText("Kredensial"));
    pressEscape(dialog);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("focuses Ubah again after Batal in the edit dialog", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    const trigger = screen.getByRole("button", { name: "Ubah DeepSeek" });
    await user.click(trigger);
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Batal" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("closes the deactivate dialog on Escape and focuses Nonaktifkan again", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([listItem()]);
    renderPage();
    await row("DeepSeek");

    const trigger = screen.getByRole("button", { name: "Nonaktifkan DeepSeek" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Nonaktifkan produk AI" });
    await user.click(within(dialog).getByRole("button", { name: "Batal" }));
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    pressEscape(screen.getByRole("dialog", { name: "Nonaktifkan produk AI" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
    expect(toggle).not.toHaveBeenCalled();
  });
});
