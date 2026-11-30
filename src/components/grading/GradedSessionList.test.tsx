import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { AsyncResource } from "@/hooks/useAsyncResource";
import { formatRupiah } from "@/lib/providers/format";
import { gradedRunItem } from "@/test/gradingFixtures";
import type { GradedRunListItem } from "@/types/grading";
import { GradedSessionList } from "./GradedSessionList";

function renderList(state: AsyncResource<GradedRunListItem[]>, reload = vi.fn()) {
  render(<GradedSessionList sessions={{ ...state, reload }} />);
  return reload;
}

describe("GradedSessionList (PBI-22 AC9, Laporan: one row per grading run)", () => {
  it("shows one row per run with its product, LLM judge, rubric version, time and status", () => {
    renderList({ status: "ready", data: [gradedRunItem()] });

    const table = screen.getByRole("table", { name: "Hasil penilaian per run" });
    expect(within(table).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      "Sesi",
      "Produk",
      "LLM judge",
      "Versi rubrik",
      "Dinilai",
      "Status",
      "Biaya pengukuran",
      "Biaya penilaian",
      "Total",
      "Aksi",
    ]);
    const row = within(table).getByRole("row", { name: /Uji Coba Produk A/ });
    expect(within(row).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "Uji Coba Produk A",
      "Produk Uji A",
      "Judge Alfa · alfa-2",
      "v1",
      "07 Nov 2026, 10.00 WIB",
      "Terbaru",
      formatRupiah("0.00"),
      formatRupiah("1500.00"),
      formatRupiah("1500.00"),
      "",
    ]);
  });

  // A re-grade adds a row; the old row stays so the two judges can be told apart.
  it("shows two runs of one session as two rows, each with its own judge", () => {
    renderList({
      status: "ready",
      data: [
        gradedRunItem({ grading_run_id: "run-2", rubric_version: "v2", judge: { judge_provider_id: "j-b", name: "Judge Beta", model_version: "beta-1" } }),
        gradedRunItem({ grading_run_id: "run-1", is_latest: false }),
      ],
    });

    const rows = screen.getAllByRole("row", { name: /Uji Coba Produk A/ });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Judge Beta · beta-1");
    expect(rows[0]).toHaveTextContent("v2");
    expect(rows[1]).toHaveTextContent("Judge Alfa · alfa-2");
    expect(rows[1]).toHaveTextContent("Sebelumnya");
  });

  // The Aksi icon opens that run, not always the latest one (PBI-25 AC12: no clickable text in a table).
  it("links each row to its own run from an icon in the Aksi column", () => {
    renderList({
      status: "ready",
      data: [gradedRunItem({ grading_run_id: "run-2" }), gradedRunItem({ grading_run_id: "run-1", is_latest: false })],
    });

    const links = screen.getAllByRole("link", { name: "Buka hasil Uji Coba Produk A" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/reports/sessions/s-1/runs/run-2",
      "/reports/sessions/s-1/runs/run-1",
    ]);
  });

  // Security: both ids come from the server; they are encoded so they cannot change the path.
  it("encodes the session id and the run id in the link", () => {
    renderList({ status: "ready", data: [gradedRunItem({ session_id: "a/b?c", grading_run_id: "x#y" })] });

    expect(screen.getByRole("link", { name: "Buka hasil Uji Coba Produk A" })).toHaveAttribute(
      "href",
      "/reports/sessions/a%2Fb%3Fc/runs/x%23y",
    );
  });

  // Edge: runs graded before the judge was recorded have no judge.
  it("shows a dash for a run without a judge", () => {
    renderList({ status: "ready", data: [gradedRunItem({ judge: null })] });

    const row = screen.getByRole("row", { name: /Uji Coba Produk A/ });
    expect(within(row).getAllByRole("cell")[2]).toHaveTextContent("–");
  });

  it("marks a run that could not be graded", () => {
    renderList({ status: "ready", data: [gradedRunItem({ status: "failed", is_latest: true })] });

    const row = screen.getByRole("row", { name: /Uji Coba Produk A/ });
    expect(within(row).getAllByRole("cell")[5]).toHaveTextContent("Gagal dinilai");
  });

  it("says so when no run has been graded yet", () => {
    renderList({ status: "ready", data: [] });

    const table = screen.getByRole("table", { name: "Hasil penilaian per run" });
    expect(table).toHaveTextContent("Belum ada sesi yang dinilai.");
    expect(within(table).getByText("Belum ada sesi yang dinilai.").closest("td")).toHaveAttribute("colspan", "10");
  });

  // Mobile: the table scrolls sideways instead of squeezing the columns.
  it("lets the table scroll sideways on a narrow screen", () => {
    renderList({ status: "ready", data: [gradedRunItem()] });

    expect(screen.getByRole("table").parentElement).toHaveClass("overflow-x-auto");
  });

  it("shows a loading state while the list loads", () => {
    renderList({ status: "loading" });

    expect(screen.getByRole("status")).toHaveTextContent("Memuat…");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("explains an error and lets the user try again", async () => {
    const user = userEvent.setup();
    const reload = renderList({ status: "error", message: "Gagal memuat daftar sesi yang dinilai. Coba lagi." });

    expect(screen.getByRole("alert")).toHaveTextContent("Gagal memuat daftar sesi yang dinilai. Coba lagi.");
    await user.click(screen.getByRole("button", { name: "Coba lagi" }));

    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe("GradedSessionList cost columns (SCRUM-299)", () => {
  function cellsOf(name: RegExp) {
    return within(screen.getByRole("row", { name })).getAllByRole("cell");
  }

  // Whole rupiah, same formatter as the measurement summary. Sen round (15,50 → Rp 16).
  it("shows measurement, judge, and total cost in whole rupiah", () => {
    renderList({
      status: "ready",
      data: [
        gradedRunItem({
          measurement_cost_idr: "12500.40",
          judge_cost_idr: "3200.50",
          total_cost_idr: "15700.90",
        }),
      ],
    });

    const cells = cellsOf(/Uji Coba Produk A/);
    expect(cells[6].textContent).toBe(formatRupiah("12500.40"));
    expect(cells[7].textContent).toBe(formatRupiah("3200.50"));
    expect(cells[8].textContent).toBe(formatRupiah("15700.90"));
    expect(cells.map((cell) => cell.textContent).join(" ")).not.toMatch(/estimasi/i);
  });

  // A manual session stores 0.00 on purpose. That is Rupiah, not the empty mark.
  it("shows Rp 0 for a manual session measurement cost of 0.00", () => {
    renderList({
      status: "ready",
      data: [
        gradedRunItem({
          session_type: "manual",
          label: "Pencatatan manual Produk B",
          measurement_cost_idr: "0.00",
          judge_cost_idr: "1800.00",
          total_cost_idr: "1800.00",
        }),
      ],
    });

    const cells = cellsOf(/Pencatatan manual Produk B/);
    expect(cells[6].textContent).toBe(formatRupiah("0.00"));
    expect(cells[7].textContent).toBe(formatRupiah("1800.00"));
    expect(cells[8].textContent).toBe(formatRupiah("1800.00"));
  });

  // A missing side stays a dash, and the total stays a dash so it is not shown as Rp 0.
  it("shows a dash when a cost is missing", () => {
    renderList({
      status: "ready",
      data: [
        gradedRunItem({
          label: "Uji Produk C",
          measurement_cost_idr: null,
          judge_cost_idr: "2500.00",
          total_cost_idr: null,
        }),
      ],
    });

    const cells = cellsOf(/Uji Produk C/);
    expect(cells[6].textContent).toBe("–");
    expect(cells[7].textContent).toBe(formatRupiah("2500.00"));
    expect(cells[8].textContent).toBe("–");
  });

  it("shows the session name as black bold text, not a link", () => {
    renderList({ status: "ready", data: [gradedRunItem()] });

    const cell = cellsOf(/Uji Coba Produk A/)[0];
    expect(within(cell).queryByRole("link")).not.toBeInTheDocument();
    expect(within(cell).getByText("Uji Coba Produk A")).toHaveClass("font-semibold", "text-ink");
  });

  it("shows the same tooltip over the icon that opens a run", async () => {
    const user = userEvent.setup();
    renderList({ status: "ready", data: [gradedRunItem()] });

    await user.hover(screen.getByRole("link", { name: "Buka hasil Uji Coba Produk A" }));

    expect(await screen.findByRole("tooltip")).toHaveTextContent("Buka hasil");
  });

  it("left-aligns the three cost columns like every other column", () => {
    renderList({ status: "ready", data: [gradedRunItem()] });

    const table = screen.getByRole("table", { name: "Hasil penilaian per run" });
    for (const name of ["Biaya pengukuran", "Biaya penilaian", "Total"]) {
      expect(within(table).getByRole("columnheader", { name })).not.toHaveClass("text-right");
    }
    for (const cell of cellsOf(/Uji Coba Produk A/)) {
      expect(cell).not.toHaveClass("text-right");
    }
  });
});

describe("GradedSessionList sorting (SCRUM-392, PBI-25 AC16)", () => {
  const rows = [
    gradedRunItem({ grading_run_id: "r-a", label: "Sesi A", product_name: "Produk B", rubric_version: "v10", measurement_cost_idr: "10.00", graded_at: "2026-11-07T03:00:00Z" }),
    gradedRunItem({ grading_run_id: "r-b", label: "Sesi B", product_name: "Produk C", rubric_version: "v2", measurement_cost_idr: "9.00", graded_at: "2026-11-06T03:00:00Z" }),
    gradedRunItem({ grading_run_id: "r-c", label: "Sesi C", product_name: "Produk A", rubric_version: "v1", measurement_cost_idr: null, graded_at: "2026-11-08T03:00:00Z" }),
  ];

  function sessionOrder() {
    return screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0].textContent);
  }

  async function sortBy(header: string, times = 1) {
    const user = userEvent.setup();
    for (let press = 0; press < times; press += 1) {
      await user.click(screen.getByRole("button", { name: header }));
    }
  }

  it("sorts only the columns that need it", () => {
    renderList({ status: "ready", data: rows });

    for (const name of ["Sesi", "Produk", "Versi rubrik", "Dinilai", "Biaya pengukuran", "Biaya penilaian", "Total"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    for (const name of ["LLM judge", "Status", "Aksi"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name })).not.toHaveAttribute("aria-sort", "ascending");
    }
  });

  // Edge: v2 comes before v10, which plain text order would get the other way round.
  it("orders the rubric version by its number", async () => {
    renderList({ status: "ready", data: rows });

    await sortBy("Versi rubrik");

    expect(sessionOrder()).toEqual(["Sesi C", "Sesi B", "Sesi A"]);
  });

  it("orders the graded time by the clock, newest first on the second press", async () => {
    renderList({ status: "ready", data: rows });

    await sortBy("Dinilai", 2);

    expect(sessionOrder()).toEqual(["Sesi C", "Sesi A", "Sesi B"]);
  });

  // Edge: a missing cost is a dash, not Rp 0, so it goes last in both directions.
  it("orders the cost by value and keeps a missing cost last in both directions", async () => {
    renderList({ status: "ready", data: rows });

    await sortBy("Biaya pengukuran");
    expect(sessionOrder()).toEqual(["Sesi B", "Sesi A", "Sesi C"]);

    await sortBy("Biaya pengukuran");
    expect(sessionOrder()).toEqual(["Sesi A", "Sesi B", "Sesi C"]);
  });

  it("marks the sorted column for assistive technology", async () => {
    renderList({ status: "ready", data: rows });

    await sortBy("Produk");

    expect(screen.getByRole("columnheader", { name: "Produk" })).toHaveAttribute("aria-sort", "ascending");
    expect(sessionOrder()).toEqual(["Sesi C", "Sesi A", "Sesi B"]);
  });
});
