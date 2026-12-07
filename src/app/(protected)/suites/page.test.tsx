import { render as rtlRender, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { useSuites } from "@/hooks/useSuites";
import SuitesPage from "./page";
import { apiFetch } from "@/lib/apiClient";
import type { Role } from "@/types";
import type { Suite } from "@/types/suite";

function render(ui: React.ReactElement) {
  return rtlRender(<ToastProvider>{ui}</ToastProvider>);
}

const { useSuitesMock, useAuthMock } = vi.hoisted(() => ({
  useSuitesMock: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock("@/hooks/useSuites", () => ({ useSuites: useSuitesMock }));
// The page reads the role to decide who sees "Buat kasus".
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

function signedInAs(role: Role) {
  useAuthMock.mockReturnValue({
    status: "authenticated",
    user: { id: "u1", name: "Uji", email: "u@veritask.test", role },
  });
}

const activeSuite: Suite = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Perburuhan",
  description: null,
  status: "active",
  case_count: 0,
  is_empty: true,
  exportable: false,
  created_at: "2026-09-01T00:00:00Z",
  updated_at: "2026-09-01T00:00:00Z",
};

vi.mock("@/lib/apiClient", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/apiClient")>()),
  apiFetch: vi.fn(),
}));

const apiFetchMock = vi.mocked(apiFetch);

beforeEach(() => {
  useAuthMock.mockReset();
  signedInAs("contributor");
  useSuitesMock.mockReset();
  useSuitesMock.mockReturnValue({
    status: "ready",
    suites: [],
    reload: vi.fn(),
  });
  apiFetchMock.mockReset();
});

describe("SuitesPage", () => {
  it.each(["admin", "contributor"] as const)("offers the case list to %s", (role) => {
    signedInAs(role);
    render(<SuitesPage />);

    expect(screen.getByRole("link", { name: "Daftar suite" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Daftar kasus" })).toHaveAttribute("href", "/cases");
  });

  it("asks for the active suites first", () => {
    render(<SuitesPage />);

    expect(useSuites).toHaveBeenCalledWith("active");
  });

  it("names the page in English", () => {
    render(
      <LocaleProvider locale="en">
        <SuitesPage />
      </LocaleProvider>,
    );
    expect(screen.getByRole("heading", { name: "Suites and cases" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create suite" })).toBeInTheDocument();
  });
    it("opens the create dialog from the button", async () => {
    const user = userEvent.setup();

    render(<SuitesPage />);
    await user.click(screen.getByRole("button", { name: "Buat Suite" }));

    expect(screen.getByRole("dialog", { name: "Buat suite" })).toBeInTheDocument();
  });

  it("opens the edit dialog from a row", async () => {
    const user = userEvent.setup();
    useSuitesMock.mockReturnValue({
      status: "ready",
      reload: vi.fn(),
      suites: [
        {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Perburuhan",
          description: "Kasus hukum ketenagakerjaan",
          status: "active",
          case_count: 3,
          is_empty: false,
          exportable: true,
          created_at: "2026-09-01T00:00:00Z",
          updated_at: "2026-09-01T00:00:00Z",
        },
      ],
    });

    render(<SuitesPage />);
    await user.click(screen.getByRole("button", { name: "Ubah Perburuhan" }));

    expect(screen.getByRole("dialog", { name: "Ubah suite" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nama")).toHaveValue("Perburuhan");
  });

  it("closes the dialog and reloads after saving", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({ status: "ready", suites: [], reload });
    apiFetchMock.mockResolvedValue({});

    render(<SuitesPage />);
    await user.click(screen.getByRole("button", { name: "Buat Suite" }));
    await user.type(screen.getByLabelText("Nama"), "Pertanahan");
    await user.click(screen.getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("marks the Aktif tab as selected on load", () => {
    render(<SuitesPage />);

    expect(screen.getByRole("tab", { name: "Aktif" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Arsip" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("switches to the archived suites when the Arsip tab is clicked", async () => {
    const user = userEvent.setup();

    render(<SuitesPage />);
    await user.click(screen.getByRole("tab", { name: "Arsip" }));

    expect(useSuites).toHaveBeenLastCalledWith("archived");
    expect(screen.getByRole("tab", { name: "Arsip" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("shows the create button", () => {
    render(<SuitesPage />);

    expect(
      screen.getByRole("button", { name: "Buat Suite" }),
    ).toBeInTheDocument();
  });

  it("shows the suites it gets from the hook", () => {
    useSuitesMock.mockReturnValue({
      status: "ready",
      reload: vi.fn(),
      suites: [
        {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Perburuhan",
          description: "Kasus hukum ketenagakerjaan",
          status: "active",
          case_count: 3,
          is_empty: false,
          exportable: true,
          created_at: "2026-09-01T00:00:00Z",
          updated_at: "2026-09-01T00:00:00Z",
        },
      ],
    });

    render(<SuitesPage />);

    expect(screen.getByText("Perburuhan")).toBeInTheDocument();
  });
    const oneSuite = [
    {
      id: "11111111-1111-1111-1111-111111111111",
      name: "Perburuhan",
      description: "Kasus hukum ketenagakerjaan",
      status: "active",
      case_count: 3,
      is_empty: false,
      exportable: true,
      created_at: "2026-09-01T00:00:00Z",
      updated_at: "2026-09-01T00:00:00Z",
    },
  ];

  it("opens the delete dialog from a row", async () => {
    const user = userEvent.setup();
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: oneSuite,
      reload: vi.fn(),
    });

    render(<SuitesPage />);
    await user.click(screen.getByRole("button", { name: "Hapus Perburuhan" }));

    expect(
      screen.getByRole("dialog", { name: "Hapus suite" }),
    ).toBeInTheDocument();
  });

  it("closes the delete dialog and reloads after deleting", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: oneSuite,
      reload,
    });
    apiFetchMock.mockResolvedValue(undefined);

    render(<SuitesPage />);
    await user.click(screen.getByRole("button", { name: "Hapus Perburuhan" }));
    await user.click(screen.getByRole("button", { name: "Hapus" }));

    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("archives a suite from the row and reloads", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: oneSuite,
      reload,
    });
    apiFetchMock.mockResolvedValue(oneSuite[0]);

    render(<SuitesPage />);
    await user.click(
      screen.getByRole("button", { name: "Arsipkan Perburuhan" }),
    );

    expect(apiFetchMock).toHaveBeenCalledWith(
      "/suites/11111111-1111-1111-1111-111111111111/archive",
      { method: "POST" },
    );
    await waitFor(() => expect(reload).toHaveBeenCalled());
  });

  it("unarchives an archived suite from the row", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: [{ ...oneSuite[0], status: "archived" }],
      reload,
    });
    apiFetchMock.mockResolvedValue(oneSuite[0]);

    render(<SuitesPage />);
    await user.click(
      screen.getByRole("button", { name: "Aktifkan Perburuhan" }),
    );

    expect(apiFetchMock).toHaveBeenCalledWith(
      "/suites/11111111-1111-1111-1111-111111111111/unarchive",
      { method: "POST" },
    );
    await waitFor(() => expect(reload).toHaveBeenCalled());
  });
    it("shows an error when archiving fails", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: oneSuite,
      reload,
    });
    apiFetchMock.mockRejectedValue(new Error("boom"));

    render(<SuitesPage />);
    await user.click(
      screen.getByRole("button", { name: "Arsipkan Perburuhan" }),
    );

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
  });
  

  it("closes the create dialog from Batal without reloading", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({ status: "ready", suites: [], reload });
    render(<SuitesPage />);

    await user.click(screen.getByRole("button", { name: "Buat Suite" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
  });

  it("closes the delete dialog from Batal without reloading", async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    useSuitesMock.mockReturnValue({ status: "ready", suites: [activeSuite], reload });
    render(<SuitesPage />);

    await user.click(screen.getByRole("button", { name: "Hapus Perburuhan" }));
    await user.click(screen.getByRole("button", { name: "Batal" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
  });

  it("shows an error when unarchiving fails", async () => {
    const user = userEvent.setup();
    useSuitesMock.mockReturnValue({
      status: "ready",
      suites: [{ ...activeSuite, status: "archived" }],
      reload: vi.fn(),
    });
    apiFetchMock.mockRejectedValue(new Error("network"));
    render(<SuitesPage />);

    await user.click(screen.getByRole("button", { name: "Aktifkan Perburuhan" }));

    expect(await screen.findByText("Gagal mengaktifkan suite. Coba lagi.")).toBeInTheDocument();
  });

  describe("Buat kasus link", () => {
    function showOneSuite() {
      useSuitesMock.mockReturnValue({
        status: "ready",
        suites: [activeSuite],
        reload: vi.fn(),
      });
    }

    it.each(["contributor", "admin"] as const)("shows the link to %s", (role) => {
      signedInAs(role);
      showOneSuite();

      render(<SuitesPage />);

      expect(
        screen.getByRole("link", { name: "Buat Kasus di Perburuhan" }),
      ).toBeInTheDocument();
    });

    it.each(["viewer", "developer_ai"] as const)("hides the link from %s", (role) => {
      signedInAs(role);
      showOneSuite();

      render(<SuitesPage />);

      expect(
        screen.queryByRole("link", { name: "Buat Kasus di Perburuhan" }),
      ).not.toBeInTheDocument();
    });

    // SCRUM-184: Developer AI only reads suites.
    it("shows developer AI the suites without any create, edit, archive or delete action", () => {
      signedInAs("developer_ai");
      showOneSuite();

      render(<SuitesPage />);

      expect(screen.getByRole("link", { name: "Buka Perburuhan" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Buat Suite" })).not.toBeInTheDocument();
      expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Ubah Perburuhan" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Arsipkan Perburuhan" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Hapus Perburuhan" })).not.toBeInTheDocument();
    });

    it("keeps the suite and its Buat Kasus button when deleting is cancelled", async () => {
      const user = userEvent.setup();
      const reload = vi.fn();
      useSuitesMock.mockReturnValue({ status: "ready", suites: [activeSuite], reload });
      render(<SuitesPage />);

      await user.click(screen.getByRole("button", { name: "Hapus Perburuhan" }));
      await user.click(screen.getByRole("button", { name: "Batal" }));

      expect(apiFetchMock).not.toHaveBeenCalled();
      expect(reload).not.toHaveBeenCalled();
      expect(screen.getByRole("link", { name: "Buat Kasus di Perburuhan" })).toHaveAttribute(
        "href",
        `/suites/${activeSuite.id}/cases/new`,
      );
    });

    it("hides the link while the session is still loading", () => {
      useAuthMock.mockReturnValue({ status: "loading" });
      showOneSuite();

      render(<SuitesPage />);

      expect(
        screen.queryByRole("link", { name: "Buat Kasus di Perburuhan" }),
      ).not.toBeInTheDocument();
    });

  });
});
