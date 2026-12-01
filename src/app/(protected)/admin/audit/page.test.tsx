import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listAuditLogs, listAuditActors } from "@/lib/audit/auditApi";
import type { AuditEntry, AuditPage } from "@/types/audit";
import AuditPageComponent from "./page";

vi.mock("@/lib/audit/auditApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/audit/auditApi")>();
  return { ...actual, listAuditLogs: vi.fn(), listAuditActors: vi.fn() };
});
const list = vi.mocked(listAuditLogs);
const listActors = vi.mocked(listAuditActors);

function entry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    id: 1,
    occurred_at: "2026-10-06T03:30:00Z",
    actor_user_id: "u1",
    actor_name: "Herdayani",
    actor_role: "author",
    action: "case.updated",
    entity_type: "case",
    entity_id: "ILB-PT-0142",
    case_id: "ILB-PT-0142",
    before: { title: "Judul lama" },
    after: { title: "Judul baru" },
    reason: "Pasal dicabut",
    request_id: null,
    ...overrides,
  };
}

function page(items: AuditEntry[], total = items.length): AuditPage {
  return { items, total, page: 1, size: 20 };
}

beforeEach(() => {
  list.mockReset();
  listActors.mockReset();
  listActors.mockResolvedValue([
    { id: "u2", name: "Roben", email: "r@veritask.test", role: "contributor", is_active: false },
  ]);
});

describe("AuditPage (SCRUM-141)", () => {
  // Positive
  it("shows a skeleton while the first page is loading", () => {
    list.mockReturnValue(new Promise(() => undefined));
    render(<AuditPageComponent />);

    expect(screen.getByRole("status", { name: "" })).toBeInTheDocument();
  });

  // Positive
  it("lists the entries it received", async () => {
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);

    expect(await screen.findByText("ILB-PT-0142")).toBeInTheDocument();
  });

  // Positive
  it("tells the reader that records are kept for 90 days", async () => {
    list.mockResolvedValue(page([]));
    render(<AuditPageComponent />);

    expect(
      await screen.findByText(/Catatan disimpan 90 hari, lalu dihapus otomatis/),
    ).toBeInTheDocument();
  });

  // Positive
  it("opens the detail panel when a row is clicked", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");

    await user.click(screen.getByRole("row", { name: /Author mengubah kasus/ }));

    const panel = await screen.findByRole("dialog", { name: "Detail catatan audit" });
    expect(panel).toHaveTextContent("Judul lama");
  });

  // Positive: SCRUM-178, no scrolling after a click.
  it("opens the detail as a dialog and not under the table", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([entry()]));
    const { container } = render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");

    await user.click(screen.getByRole("row", { name: /Author mengubah kasus/ }));

    const panel = await screen.findByRole("dialog", { name: "Detail catatan audit" });
    expect(panel).toHaveAttribute("aria-modal", "true");
    expect(container).not.toContainElement(panel);
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  // Positive
  it("closes the detail with Escape and keeps the list on screen", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");
    await user.click(screen.getByRole("row", { name: /Author mengubah kasus/ }));
    await screen.findByRole("dialog", { name: "Detail catatan audit" });

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog", { name: "Detail catatan audit" })).not.toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  // Positive
  it("asks again with the chosen entity type", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([]));
    render(<AuditPageComponent />);
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));

    await user.selectOptions(screen.getByLabelText("Jenis data"), "suite");

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ entity_type: "suite" })),
    );
  });

  // Positive
  it("asks for the next page", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([entry()], 45));
    render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");

    await user.click(screen.getByRole("button", { name: "Berikutnya" }));

    await waitFor(() => expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })));
  });

  // Positive
  it("offers both downloads for what is on screen", async () => {
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");

    expect(screen.getByRole("link", { name: "Unduh CSV" })).toHaveAttribute(
      "href",
      expect.stringContaining("format=csv"),
    );
    expect(screen.getByRole("link", { name: "Unduh PDF" })).toHaveAttribute(
      "href",
      expect.stringContaining("format=pdf"),
    );
  });

  // Positive: F-06
  it("searches by case code and downloads the same result", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");

    await user.type(screen.getByLabelText("Kode kasus"), "UAT-PHK-001{Enter}");

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(
        expect.objectContaining({ case_code: "UAT-PHK-001", page: 1 }),
      ),
    );
    expect(await screen.findByRole("link", { name: "Unduh CSV" })).toHaveAttribute(
      "href",
      expect.stringContaining("case_code=UAT-PHK-001"),
    );
  });

  // Negative
  it("still lists entries when the user list cannot be loaded", async () => {
    listActors.mockRejectedValue(new Error("boom"));
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);

    expect(await screen.findByText("ILB-PT-0142")).toBeInTheDocument();
    expect(screen.getByLabelText("Pelaku")).toHaveTextContent("Semua pengguna");
  });

  // Positive
  it("closes the detail panel", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([entry()]));
    render(<AuditPageComponent />);
    await screen.findByText("ILB-PT-0142");
    await user.click(screen.getByRole("row", { name: /Author mengubah kasus/ }));

    await user.click(await screen.findByRole("button", { name: "Tutup" }));

    expect(screen.queryByRole("dialog", { name: "Detail catatan audit" })).not.toBeInTheDocument();
  });

  // Corner
  it("says there is nothing to show when the filter matches no record", async () => {
    list.mockResolvedValue(page([]));
    render(<AuditPageComponent />);

    expect(await screen.findByText("Tidak ada catatan audit")).toBeInTheDocument();
  });

  // Negative
  it("shows an error with a retry, and loads again when the reader retries", async () => {
    const user = userEvent.setup();
    list.mockRejectedValueOnce(new Error("boom"));
    render(<AuditPageComponent />);
    await screen.findByRole("alert");

    list.mockResolvedValueOnce(page([entry()]));
    await user.click(screen.getByRole("button", { name: /coba lagi/i }));

    expect(await screen.findByText("ILB-PT-0142")).toBeInTheDocument();
  });

  it("asks again with the chosen actor", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue(page([]));
    render(<AuditPageComponent />);
    await screen.findByRole("option", { name: "Roben (r@veritask.test) (nonaktif)" });

    await user.selectOptions(screen.getByLabelText("Pelaku"), "u2");

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ actor_id: "u2" })),
    );
  });

  it("asks again with the chosen date range", async () => {
    list.mockResolvedValue(page([]));
    render(<AuditPageComponent />);
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));

    // Relatif terhadap hari ini: tanggal tetap suatu hari melewati retensi 90 hari dan ikut dipotong.
    const chosen = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    fireEvent.change(screen.getByLabelText("Dari tanggal"), {
      target: { value: chosen },
    });

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ from: chosen })),
    );
  });
});