import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeFakeGateway, makeRubricVersion } from "@/test/rubricFixtures";
import { RubricVersionList } from "./RubricVersionList";

// The gateway has its own request tests; here only what the list does with the sidebar matters.
const gateway = vi.hoisted(() => ({ current: null as unknown as import("@/lib/rubrics/rubricsApi").RubricsGateway }));
vi.mock("@/lib/rubrics/rubricsApi", () => ({
  get httpRubricsGateway() {
    return gateway.current;
  },
}));

beforeEach(() => {
  gateway.current = makeFakeGateway({
    getVersion: vi.fn((id: string) => Promise.resolve(makeRubricVersion({ id, version_no: Number(id.replace("v-", "")) }))),
  });
});

function rowsOf(table: HTMLElement) {
  return within(table).getAllByRole("row").slice(1);
}

function cardsOf() {
  return within(screen.getByRole("list", { name: "Versi rubrik" })).getAllByRole("listitem");
}

/** Versions 1..count, the highest active, as the server keeps exactly one active version. */
function versions(count: number) {
  return Array.from({ length: count }, (_, index) =>
    makeRubricVersion({ id: `v-${index + 1}`, version_no: index + 1, is_active: index + 1 === count }),
  );
}

describe("RubricVersionList (AC7 read-only list, SCRUM-375 A1–A3)", () => {
  // Positive (A2): approver and approval date are two columns, named like the fields of the form.
  it("has a column for every field, with the approver split from the approval date", () => {
    // Act
    render(<RubricVersionList versions={[makeRubricVersion()]} />);

    // Assert
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(["Versi", "Berlaku sejak", "Dibuat oleh", "Disetujui oleh", "Tanggal persetujuan", "Status", "Aksi"]);
  });

  // Positive: number, dates, creator, approver and status of one version.
  it("shows number, effective date, creator, approver, approval date and status", () => {
    // Act
    render(<RubricVersionList versions={[makeRubricVersion({ effective_date: "2026-11-10" })]} />);

    // Assert
    const [row] = rowsOf(screen.getByRole("table", { name: "Versi rubrik" }));
    const cells = within(row).getAllByRole("cell").map((cell) => cell.textContent);
    expect(cells.slice(0, 6)).toEqual(["Versi 1", "10 Nov 2026", "Aileen", "Steven & Deanne", "27 Okt 2026", "Aktif"]);
  });

  // Positive (A1): the active version carries a green edge, so it stands out from the grey "Tidak aktif" rows.
  // Edge: the edge sits on the row, not in a fixed-height cell; at 768 px a long approver name wraps
  // and the row grew to 119 px while a 52 px edge covered less than half of it.
  it("marks only the active row, on the row itself", () => {
    // Act
    render(<RubricVersionList versions={versions(3)} />);

    // Assert
    const marked = rowsOf(screen.getByRole("table")).map((row) => row.className.includes("inset_3px_0_0_var(--color-success)"));
    expect(marked).toEqual([true, false, false]);
  });

  // Edge: the server order is not trusted; edge because the API sorts by number but nothing pins it.
  it("lists the newest version first", () => {
    // Arrange
    const unsorted = [
      makeRubricVersion({ id: "v-1", version_no: 1, is_active: false }),
      makeRubricVersion({ id: "v-3", version_no: 3 }),
      makeRubricVersion({ id: "v-2", version_no: 2, is_active: false }),
    ];

    // Act
    render(<RubricVersionList versions={unsorted} />);

    // Assert
    const titles = rowsOf(screen.getByRole("table")).map((row) => within(row).getAllByRole("cell")[0].textContent);
    expect(titles).toEqual(["Versi 3", "Versi 2", "Versi 1"]);
  });

  // Positive (A1): the footer says how many versions there are, so a cut-off table is never mistaken for the whole list.
  it("names the shown range and the total under the table", () => {
    // Act
    render(<RubricVersionList versions={versions(8)} />);

    // Assert
    expect(screen.getByText("Menampilkan 1–8 dari 8 versi · terbaru di atas")).toBeInTheDocument();
  });

  // Edge: 12 versions need a second page; edge because the table pages at 10, and the baseline cut rows without saying so.
  it("pages after ten versions and updates the footer", async () => {
    // Arrange
    const user = userEvent.setup();
    render(<RubricVersionList versions={versions(12)} />);
    expect(rowsOf(screen.getByRole("table"))).toHaveLength(10);

    // Act: the table pager comes first in the page, the phone pager second
    await user.click(screen.getAllByRole("button", { name: "Berikutnya" })[0]);

    // Assert
    expect(rowsOf(screen.getByRole("table"))).toHaveLength(2);
    expect(screen.getByText("Menampilkan 11–12 dari 12 versi · terbaru di atas")).toBeInTheDocument();
  });

  // Positive (A3): on a phone each version is a card, five per page, approver and date on one line.
  it("offers the versions as cards for the phone, five per page", async () => {
    // Arrange
    const user = userEvent.setup();
    render(<RubricVersionList versions={versions(8)} />);

    // Assert: first page
    const cards = cardsOf();
    expect(cards).toHaveLength(5);
    expect(within(cards[0]).getByText("Versi 8")).toBeInTheDocument();
    expect(within(cards[0]).getByText("Aktif")).toBeInTheDocument();
    expect(within(cards[0]).getByText("Steven & Deanne · 27 Okt 2026")).toBeInTheDocument();
    expect(screen.getByText("Menampilkan 1–5 dari 8 versi · terbaru di atas")).toBeInTheDocument();

    // Act: 8 versions fit one table page, so the only pager is the phone one
    await user.click(screen.getByRole("button", { name: "Berikutnya" }));

    // Assert
    expect(cardsOf()).toHaveLength(3);
    expect(screen.getByText("Menampilkan 6–8 dari 8 versi · terbaru di atas")).toBeInTheDocument();
  });

  // Edge: the approver of a new version may still be TBA; edge because the date then has nobody to belong to.
  it("shows dashes for a version without an approver and marks an inactive one", () => {
    // Act
    render(<RubricVersionList versions={[makeRubricVersion({ approved_by_name: null, is_active: false })]} />);

    // Assert
    const [row] = rowsOf(screen.getByRole("table"));
    const cells = within(row).getAllByRole("cell").map((cell) => cell.textContent);
    expect(cells.slice(3, 6)).toEqual(["-", "-", "Tidak aktif"]);
  });

  // Negative: the list is read-only, a version is never edited in place (new version instead).
  // SCRUM-389: the eye button only looks; it is the one control in a row, and there is no link to edit.
  it("has only the eye button in a row and no link to change a version", () => {
    // Act
    render(<RubricVersionList versions={versions(2)} />);

    // Assert
    const buttons = within(screen.getByRole("table")).getAllByRole("button").map((button) => button.getAttribute("aria-label"));
    expect(buttons).toEqual(["Lihat detail Versi 2", "Lihat detail Versi 1"]);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  // Edge (A3): before v1 exists there is nothing to list; the text says what that blocks, so the Admin knows why to start.
  it("shows an empty state that names the consequence when there are no versions", () => {
    // Act
    render(<RubricVersionList versions={[]} />);

    // Assert
    expect(screen.getAllByText("Belum ada versi rubrik").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sesi belum bisa dinilai sebelum ada versi aktif.").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Menampilkan/)).not.toBeInTheDocument();
  });
});

describe("RubricVersionList eye icon and version sidebar (SCRUM-389)", () => {
  // Positive: every table row has an eye icon that names its own version, so a screen reader can tell rows apart.
  it("gives each table row an eye button named after its version", () => {
    // Act
    render(<RubricVersionList versions={versions(2)} />);

    // Assert
    const rows = rowsOf(screen.getByRole("table", { name: "Versi rubrik" }));
    expect(rows.map((row) => within(row).getByRole("button", { name: /^Lihat detail/ }).getAttribute("aria-label"))).toEqual([
      "Lihat detail Versi 2",
      "Lihat detail Versi 1",
    ]);
  });

  // Positive: the phone cards have the same eye button.
  it("gives each phone card an eye button named after its version", () => {
    // Act
    render(<RubricVersionList versions={versions(2)} />);

    // Assert
    const labels = cardsOf().map((card) => within(card).getByRole("button", { name: /^Lihat detail/ }).getAttribute("aria-label"));
    expect(labels).toEqual(["Lihat detail Versi 2", "Lihat detail Versi 1"]);
  });

  // Positive: the eye opens the sidebar for the version of that row, not for another one.
  it("opens the sidebar with the version of the row that was clicked", async () => {
    // Arrange
    const user = userEvent.setup();
    render(<RubricVersionList versions={versions(2)} />);
    const [, olderRow] = rowsOf(screen.getByRole("table", { name: "Versi rubrik" }));

    // Act
    await user.click(within(olderRow).getByRole("button", { name: "Lihat detail Versi 1" }));

    // Assert
    expect(await screen.findByRole("heading", { name: "Versi 1", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Detail versi rubrik" })).toBeInTheDocument();
    expect(gateway.current.getVersion).toHaveBeenCalledWith("v-1");
  });

  // Positive: closing leaves the list as it was, with the focus back on the eye that opened the sidebar.
  it("closes the sidebar and puts the focus back on the eye button", async () => {
    // Arrange
    const user = userEvent.setup();
    render(<RubricVersionList versions={versions(1)} />);
    const eye = within(rowsOf(screen.getByRole("table"))[0]).getByRole("button", { name: "Lihat detail Versi 1" });
    await user.click(eye);
    await screen.findByRole("heading", { name: "Versi 1", level: 3 });

    // Act
    await user.click(screen.getByRole("button", { name: "Tutup detail versi" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(eye).toHaveFocus();
  });

  // Edge: after one sidebar is closed, another version opens with its own content.
  it("opens another version after the first one was closed", async () => {
    // Arrange
    const user = userEvent.setup();
    render(<RubricVersionList versions={versions(2)} />);
    const [newerRow, olderRow] = rowsOf(screen.getByRole("table"));
    await user.click(within(olderRow).getByRole("button", { name: "Lihat detail Versi 1" }));
    await screen.findByRole("heading", { name: "Versi 1", level: 3 });
    await user.click(screen.getByRole("button", { name: "Tutup detail versi" }));

    // Act
    await user.click(within(newerRow).getByRole("button", { name: "Lihat detail Versi 2" }));

    // Assert
    expect(await screen.findByRole("heading", { name: "Versi 2", level: 3 })).toBeInTheDocument();
  });

  // Edge: the list with no versions has no eye button and no sidebar.
  it("has no eye button and no sidebar when there is no version", () => {
    // Act
    render(<RubricVersionList versions={[]} />);

    // Assert
    expect(screen.queryByRole("button", { name: /^Lihat detail/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
