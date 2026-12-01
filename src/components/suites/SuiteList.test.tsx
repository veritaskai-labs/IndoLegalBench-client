import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { buttonClasses } from "@/components/ui";
import type { Suite } from "@/types/suite";
import { SuiteList } from "./SuiteList";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: pushMock }) }));

beforeEach(() => {
  pushMock.mockReset();
});

function makeSuite(overrides: Partial<Suite> = {}): Suite {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Perburuhan",
    description: "Kasus hukum ketenagakerjaan",
    status: "active",
    case_count: 3,
    is_empty: false,
    exportable: true,
    created_at: "2026-09-01T00:00:00Z",
    updated_at: "2026-09-01T00:00:00Z",
    ...overrides,
  };
}

describe("SuiteList", () => {
    it("shows a loading skeleton while fetching", () => {
    const { container } = render(
      <SuiteList
        status="loading"
        suites={[]}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /Perburuhan/ })).not.toBeInTheDocument();
  });

  it("shows an error message with a retry button when the fetch failed", () => {
    const onRetry = vi.fn();

    render(
      <SuiteList
        status="error"
        suites={[]}
        onRetry={onRetry}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Gagal memuat daftar suite.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /coba lagi/i }),
    ).toBeInTheDocument();
  });

  it("shows an empty message when there are no suites", () => {
    render(
      <SuiteList
        status="ready"
        suites={[]}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getByText("Belum ada suite")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders one row per suite with its name, description and case count", () => {
    const suites = [
      makeSuite({ name: "Perburuhan", case_count: 3 }),
      makeSuite({
        id: "22222222-2222-2222-2222-222222222222",
        name: "Pertanahan",
        description: "Sengketa tanah",
        case_count: 7,
      }),
    ];

    render(
      <SuiteList
        status="ready"
        suites={suites}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2 baris
    expect(screen.getByText("Perburuhan")).toBeInTheDocument();
    expect(screen.getByText("Sengketa tanah")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    // PBI-25 AC12: the name is plain text, the suite opens from an icon in the Aksi column.
    expect(screen.queryByRole("link", { name: "Pertanahan" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka Pertanahan" })).toHaveAttribute(
      "href",
      "/suites/22222222-2222-2222-2222-222222222222",
    );
  });

  it("shows Buat Kasus with its text and every other action as an icon only, with the Aksi header visible", () => {
    // Arrange + Act
    render(
      <SuiteList
        status="ready"
        suites={[makeSuite()]}
        canCreateCase
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    // Assert
    const actions = within(screen.getAllByRole("cell").at(-1) as HTMLElement);
    const items = actions.getAllByRole("link").concat(actions.getAllByRole("button"));
    expect(items.map((item) => item.textContent)).toEqual(["Buat Kasus", "", "", "", ""]);
    expect(items).toHaveLength(5);
    expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeVisible();
  });

  it("still lets a read-only role open a suite, from the Aksi column", () => {
    // Arrange + Act
    render(
      <SuiteList
        status="ready"
        suites={[makeSuite()]}
        canManage={false}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    // Assert
    expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka Perburuhan" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ubah Perburuhan" })).not.toBeInTheDocument();
  });

  it("marks an empty suite with a Kosong badge", () => {
    const suites = [makeSuite({ is_empty: true, case_count: 0 })];

    render(
      <SuiteList
        status="ready"
        suites={suites}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getByText("Kosong")).toBeInTheDocument();
  });

  it("leaves a suite that has cases without the badge", () => {
    const suites = [makeSuite({ is_empty: false, case_count: 3 })];

    render(
      <SuiteList
        status="ready"
        suites={suites}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.queryByText("Kosong")).not.toBeInTheDocument();
  });

  it("falls back to a dash when a suite has no description", () => {
    const suites = [makeSuite({ description: null })];

    render(
      <SuiteList
        status="ready"
        suites={suites}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("offers edit, delete and archive actions per row", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onArchive = vi.fn();
    const suite = makeSuite();

    render(
      <SuiteList
        status="ready"
        suites={[suite]}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
        onArchive={onArchive}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ubah Perburuhan" }));
    expect(onEdit).toHaveBeenCalledWith(suite);

    await user.click(screen.getByRole("button", { name: "Hapus Perburuhan" }));
    expect(onDelete).toHaveBeenCalledWith(suite);

    await user.click(
      screen.getByRole("button", { name: "Arsipkan Perburuhan" }),
    );
    expect(onArchive).toHaveBeenCalledWith(suite);
  });
  
  it("offers unarchive instead of archive for an archived suite", () => {
    const suite = makeSuite({ status: "archived" });
    
    render(
    <SuiteList
        status="ready"
        suites={[suite]}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Aktifkan Perburuhan" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Arsipkan Perburuhan" }),
    ).not.toBeInTheDocument();
  });

  it("hides delete for an archived suite", () => {
    const suite = makeSuite({ status: "archived" });

    render(
      <SuiteList
        status="ready"
        suites={[suite]}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Hapus Perburuhan" }),
    ).not.toBeInTheDocument();
  });


  it("shows a status it does not know as the raw value", () => {
    // SuiteRead.status is a plain string in the contract, so a new server
    // status must still render instead of disappearing.
    render(
      <SuiteList
        status="ready"
        suites={[makeSuite({ status: "locked" })]}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getByText("locked")).toBeInTheDocument();
  });

  describe("Buat kasus link", () => {
    function renderRow(suite: Suite, canCreateCase: boolean) {
      render(
        <SuiteList
          status="ready"
          suites={[suite]}
          canCreateCase={canCreateCase}
          onRetry={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          onArchive={vi.fn()}
        />,
      );
    }

    // Positive
    it("links an active suite with cases to Buat Kasus", () => {
      renderRow(makeSuite({ case_count: 3 }), true);

      expect(
        screen.getByRole("link", { name: "Buat Kasus di Perburuhan" }),
      ).toHaveAttribute("href", "/suites/11111111-1111-1111-1111-111111111111/cases/new");
    });

    it("links an active suite with zero cases to the same Buat Kasus", () => {
      renderRow(makeSuite({ case_count: 0, is_empty: true }), true);

      expect(
        screen.getByRole("link", { name: "Buat Kasus di Perburuhan" }),
      ).toHaveAttribute("href", "/suites/11111111-1111-1111-1111-111111111111/cases/new");
    });

    // Negative
    it("hides the link from roles that may not write cases", () => {
      renderRow(makeSuite(), false);

      expect(
        screen.queryByRole("link", { name: /Buat Kasus/ }),
      ).not.toBeInTheDocument();
    });

    it("hides the link by default so existing callers stay unchanged", () => {
      render(
        <SuiteList
          status="ready"
          suites={[makeSuite()]}
          onRetry={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          onArchive={vi.fn()}
        />,
      );

      expect(screen.queryByRole("link", { name: /Buat Kasus/ })).not.toBeInTheDocument();
    });

    // Corner
    it("hides the link for an archived suite, which the server would reject", () => {
      renderRow(makeSuite({ status: "archived" }), true);

      expect(
        screen.queryByRole("link", { name: /Buat Kasus/ }),
      ).not.toBeInTheDocument();
    });

    it("encodes the suite id in the link", () => {
      renderRow(makeSuite({ id: "a/b?c", case_count: 0 }), true);

      expect(
        screen.getByRole("link", { name: "Buat Kasus di Perburuhan" }),
      ).toHaveAttribute("href", "/suites/a%2Fb%3Fc/cases/new");
    });
  });

  it("shows a search empty state with reset action when filtered", async () => {
    const user = userEvent.setup();
    const onResetSearch = vi.fn();

    render(
      <SuiteList
        status="ready"
        suites={[]}
        isFiltered
        onResetSearch={onResetSearch}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    expect(screen.getByText("Tidak ada suite yang cocok")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset pencarian" }));
    expect(onResetSearch).toHaveBeenCalled();
  });

  it("shows a tooltip above each action icon as soon as it is hovered", () => {
    // Arrange
    render(
      <SuiteList
        status="ready"
        suites={[makeSuite()]}
        canCreateCase
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );
    const expected = [
      ["link", "Buka Perburuhan", "Buka suite"],
      ["button", "Ubah Perburuhan", "Ubah judul atau deskripsi suite"],
      ["button", "Arsipkan Perburuhan", "Arsipkan suite"],
      ["button", "Hapus Perburuhan", "Hapus suite"],
    ] as const;

    for (const [role, name, tooltip] of expected) {
      // Act
      const icon = screen.getByRole(role, { name });
      fireEvent.mouseEnter(icon);

      // Assert
      expect(screen.getByRole("tooltip")).toHaveTextContent(tooltip);
      fireEvent.mouseLeave(icon);
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    }
  });

  it("does not turn a row into a link: clicking it navigates nowhere", async () => {
    // Arrange
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const suite = makeSuite({ id: "suite-123", description: "Deskripsi uji" });
    render(
      <SuiteList
        status="ready"
        suites={[suite]}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );

    // Act
    await user.click(screen.getByText("Deskripsi uji"));
    await user.click(screen.getByRole("button", { name: "Ubah Perburuhan" }));

    // Assert
    expect(pushMock).not.toHaveBeenCalled();
    expect(onEdit).toHaveBeenCalledWith(suite);
  });

  describe("Buat Kasus button in the Aksi column", () => {
    function renderSuites(suites: Suite[]) {
      render(
        <SuiteList
          status="ready"
          suites={suites}
          canCreateCase
          onRetry={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          onArchive={vi.fn()}
        />,
      );
    }

    function suiteNumber(n: number): Suite {
      const id = String(n).padStart(2, "0");
      return makeSuite({
        id: `suite-${id}`,
        name: `Suite ${id}`,
        updated_at: `2026-09-${id}T00:00:00Z`,
      });
    }

    // Positive
    it("shows a plus icon followed by the text Buat Kasus", () => {
      renderSuites([makeSuite()]);

      const link = screen.getByRole("link", { name: "Buat Kasus di Perburuhan" });
      expect(link).toHaveTextContent(/^Buat Kasus$/);
      expect(link.firstElementChild?.tagName.toLowerCase()).toBe("svg");
      expect(link.lastElementChild).toHaveTextContent("Buat Kasus");
    });

    it("looks like the small outline button of the review tables", () => {
      renderSuites([makeSuite()]);

      expect(screen.getByRole("link", { name: "Buat Kasus di Perburuhan" }).className).toContain(
        buttonClasses({ variant: "ghost", size: "sm" }),
      );
    });

    it("opens the create case flow of the suite in its own row", () => {
      renderSuites([makeSuite({ id: "suite-a", name: "Perburuhan" }), makeSuite({ id: "suite-b", name: "Pertanahan" })]);

      expect(screen.getByRole("link", { name: "Buat Kasus di Perburuhan" })).toHaveAttribute("href", "/suites/suite-a/cases/new");
      expect(screen.getByRole("link", { name: "Buat Kasus di Pertanahan" })).toHaveAttribute("href", "/suites/suite-b/cases/new");
    });

    it("puts Buat Kasus first, then the eye icon, and the delete icon last", () => {
      renderSuites([makeSuite()]);

      const cell = screen.getAllByRole("cell").at(-1) as HTMLElement;
      const names = Array.from(cell.querySelectorAll("a, button")).map((item) => item.getAttribute("aria-label"));
      expect(names).toEqual([
        "Buat Kasus di Perburuhan",
        "Buka Perburuhan",
        "Ubah Perburuhan",
        "Arsipkan Perburuhan",
        "Hapus Perburuhan",
      ]);
    });

    it("shows the eye and delete tooltips above their icons", () => {
      renderSuites([makeSuite()]);

      for (const [name, tooltip] of [["Buka Perburuhan", "Buka suite"], ["Hapus Perburuhan", "Hapus suite"]] as const) {
        const icon = screen.getByRole(name.startsWith("Buka") ? "link" : "button", { name });
        fireEvent.focus(icon);
        const tip = screen.getByRole("tooltip");
        expect(tip).toHaveTextContent(tooltip);
        expect(tip.className).toContain("-translate-y-full");
        fireEvent.blur(icon);
      }
    });

    it("no longer shows the small plus icon in the table", () => {
      renderSuites([makeSuite()]);

      expect(screen.queryByRole("link", { name: /Tambah kasus/ })).not.toBeInTheDocument();
      const cell = screen.getAllByRole("cell").at(-1) as HTMLElement;
      expect(within(cell).getAllByRole("link", { name: /Buat Kasus/ })).toHaveLength(1);
    });

    // Negative
    it("still offers Buat Kasus for a suite without cases", () => {
      renderSuites([makeSuite({ case_count: 0, is_empty: true })]);

      expect(screen.getByRole("link", { name: "Buat Kasus di Perburuhan" })).toHaveAttribute(
        "href",
        "/suites/11111111-1111-1111-1111-111111111111/cases/new",
      );
    });

    it("does not delete when the delete icon is pressed, it only asks the page to confirm", () => {
      const onDelete = vi.fn();
      const suite = makeSuite();
      render(
        <SuiteList status="ready" suites={[suite]} canCreateCase onRetry={vi.fn()} onEdit={vi.fn()} onDelete={onDelete} onArchive={vi.fn()} />,
      );

      fireEvent.click(screen.getByRole("button", { name: "Hapus Perburuhan" }));

      expect(onDelete).toHaveBeenCalledExactlyOnceWith(suite);
      expect(pushMock).not.toHaveBeenCalled();
    });

    // Corner
    it("keeps the Buat Kasus text on one line so a narrow screen scrolls the table instead of breaking the button", () => {
      renderSuites([makeSuite({ name: "Suite dengan nama yang sangat panjang sekali" })]);

      const link = screen.getByRole("link", { name: /^Buat Kasus di Suite dengan nama/ });
      expect(link.className).toContain("whitespace-nowrap");
      expect(link.className).toContain("shrink-0");
      expect(link.closest("table")?.parentElement?.className).toContain("overflow-x-auto");
    });

    it("links each row on the second page to its own suite", async () => {
      const user = userEvent.setup();
      renderSuites(Array.from({ length: 25 }, (_, index) => suiteNumber(index + 1)));

      expect(screen.getByRole("link", { name: "Buat Kasus di Suite 25" })).toHaveAttribute("href", "/suites/suite-25/cases/new");
      expect(screen.queryByRole("link", { name: "Buat Kasus di Suite 01" })).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Berikutnya" }));

      expect(screen.getByRole("link", { name: "Buat Kasus di Suite 01" })).toHaveAttribute("href", "/suites/suite-01/cases/new");
      expect(screen.queryByRole("link", { name: "Buat Kasus di Suite 25" })).not.toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /^Buat Kasus di/ })).toHaveLength(5);
    });

    it("names the button in English", () => {
      render(
        <LocaleProvider locale="en">
          <SuiteList status="ready" suites={[makeSuite()]} canCreateCase onRetry={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} onArchive={vi.fn()} />
        </LocaleProvider>,
      );

      const link = screen.getByRole("link", { name: "Create case in Perburuhan" });
      expect(link).toHaveTextContent(/^Create case$/);
    });
  });

  it("sorts by the created date when that header is pressed", async () => {
    const user = userEvent.setup();
    render(
      <SuiteList
        status="ready"
        suites={[
          makeSuite({ id: "new", name: "Baru", created_at: "2026-09-10T00:00:00Z", updated_at: "2026-09-01T00:00:00Z" }),
          makeSuite({ id: "old", name: "Lama", created_at: "2026-09-01T00:00:00Z", updated_at: "2026-09-10T00:00:00Z" }),
        ]}
        onRetry={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onArchive={vi.fn()}
      />,
    );
    const firstName = () => within(screen.getAllByRole("row")[1]).getByText(/Baru|Lama/).textContent;

    await user.click(screen.getByRole("button", { name: "Tanggal dibuat" }));
    expect(firstName()).toBe("Lama");
    await user.click(screen.getByRole("button", { name: "Tanggal dibuat" }));
    expect(firstName()).toBe("Baru");
  });

  it("shows no reset button on a filtered empty list when the page gives no way to reset", () => {
    render(
      <SuiteList status="ready" suites={[]} isFiltered onRetry={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} onArchive={vi.fn()} />,
    );

    expect(screen.getByText("Tidak ada suite yang cocok")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset pencarian" })).not.toBeInTheDocument();
  });

  it("names the name column in English and keeps the suite name", () => {
    render(
      <LocaleProvider locale="en">
        <SuiteList
          status="ready"
          suites={[makeSuite({ name: "Perburuhan", description: "Sengketa tanah" })]}
          onRetry={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          onArchive={vi.fn()}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByText("Perburuhan")).toBeInTheDocument();
    expect(screen.getByText("Sengketa tanah")).toBeInTheDocument();
  });
});