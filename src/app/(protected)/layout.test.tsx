/**
 * Gerbang route group (protected). PBI-1 (SCRUM-68), AC-2, sub task QA (SCRUM-96).
 *
 * Berkas ini menentukan apakah setiap halaman di dalam (protected) benar
 * benar berada di balik pemeriksaan sesi. Sampai sekarang coverage-nya
 * nol, padahal isinya baru berubah di SCRUM-94 ketika halaman reviews
 * dan reports dipindahkan masuk ke dalam group ini.
 *
 * AuthGuard sudah punya test sendiri, dan test itu membuktikan guard-nya
 * bekerja bila dipakai. Yang belum dibuktikan siapa pun adalah bahwa
 * layout ini memakainya. Itulah sambungan yang diuji di sini: kalau
 * suatu saat ada yang memindahkan <AuthGuard> atau menaruh chrome di
 * luarnya, seluruh halaman di dalam group ini terbuka tanpa ada satu pun
 * test yang merah.
 *
 * AuthProvider sengaja diganti passthrough. Perilaku pengambilan /me
 * miliknya diuji terpisah di useAuth.test.tsx; di sini yang diperiksa
 * hanya susunan gerbangnya.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToast } from "@/components/ui/Toast";
import { I18nProvider } from "@/i18n/I18nProvider";
import { setLanguage } from "@/i18n/languageStore";
import { useLanguage } from "@/i18n/useLanguage";
import { formatWibDate } from "@/lib/datetime/formatWib";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { useMemo } from "react";
import type { Me } from "@/types";
import ProtectedLayout from "./layout";

const { replace, useAuthMock } = vi.hoisted(() => ({
  replace: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/suites",
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: useAuthMock,
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const PENGGUNA: Me = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Rina Author",
  email: "rina@veritask.ai",
  role: "contributor",
  language: "en",
};

const ISI_HALAMAN = "isi halaman yang dilindungi";

function renderLayout() {
  return render(<ProtectedLayout>{<p>{ISI_HALAMAN}</p>}</ProtectedLayout>);
}

beforeEach(() => {
  replace.mockClear();
  useAuthMock.mockReset();
});

describe("ProtectedLayout, AC-2 gerbang halaman", () => {
  it("keeps the page hidden and sends the visitor to /login without a session", () => {
    useAuthMock.mockReturnValue({ status: "unauthenticated", reason: "no_session" });

    renderLayout();

    expect(screen.queryByText(ISI_HALAMAN)).not.toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("carries the expired reason through so the login page can explain itself", () => {
    useAuthMock.mockReturnValue({ status: "unauthenticated", reason: "expired" });

    renderLayout();

    expect(replace).toHaveBeenCalledWith("/login?reason=expired");
    expect(screen.queryByText(ISI_HALAMAN)).not.toBeInTheDocument();
  });

  it("holds the page while the session is still being resolved", () => {
    // Jeda /me tidak boleh dipakai untuk mengintip isi halaman.
    useAuthMock.mockReturnValue({ status: "loading" });

    renderLayout();

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText(ISI_HALAMAN)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("renders the page inside the chrome once the session is known", () => {
    useAuthMock.mockReturnValue({ status: "authenticated", user: PENGGUNA });

    renderLayout();

    expect(screen.getByText(ISI_HALAMAN)).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(screen.getByText(PENGGUNA.name)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("puts the chrome behind the same gate, not beside it", () => {
    // Sidebar memuat daftar halaman yang ada beserta yang boleh dibuka
    // tiap peran. Kalau chrome dirender di luar AuthGuard, struktur
    // aplikasi bocor ke pengunjung yang belum masuk.
    useAuthMock.mockReturnValue({ status: "unauthenticated", reason: "no_session" });

    renderLayout();

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByText(/suite dan kasus/i)).not.toBeInTheDocument();
  });
});

// SCRUM-108: toast milik layout, jadi tetap tampil saat halaman pindah
// lewat router.push (buat kasus lalu masuk halaman edit).
function SavePage() {
  const { showToast } = useToast();
  return (
    <button type="button" onClick={() => showToast("Kasus tersimpan sebagai draf")}>
      simpan
    </button>
  );
}

describe("ProtectedLayout, toast", () => {
  it("gives every protected page a toast that outlives page navigation", () => {
    useAuthMock.mockReturnValue({ status: "authenticated", user: PENGGUNA });
    render(
      <ProtectedLayout>
        <SavePage />
      </ProtectedLayout>,
    );

    fireEvent.click(screen.getByRole("button", { name: "simpan" }));

    expect(screen.getByRole("status", { name: "Notifikasi" })).toHaveTextContent(
      "Kasus tersimpan sebagai draf",
    );
  });
});

// SCRUM-356: the language switch sits in the chrome, and a switch re-renders the page in the new language.
// Like every protected page, it subscribes once (guarded by src/i18n/pageSubscription.test.ts), and it holds an
// input so the test can see that a switch keeps what was typed.
function DatedPage() {
  useLanguage();
  return (
    <>
      <p data-testid="dated">{formatWibDate("2026-10-03T07:05:00Z")}</p>
      <input aria-label="draft" />
    </>
  );
}

type Row = { id: string; updated_at: string };

// Like the suite, case and drill-down tables: the columns are memoized, and the cell formats a date.
function TablePage() {
  useLanguage();
  const columns = useMemo<Column<Row>[]>(
    () => [{ key: "updated_at", header: "Updated", cell: (row) => formatWibDate(row.updated_at) }],
    [],
  );
  return <DataTable columns={columns} rows={[{ id: "r1", updated_at: "2026-10-03T07:05:00Z" }]} rowKey={(row) => row.id} />;
}

describe("ProtectedLayout, language (PBI-26 AC5, AC7)", () => {
  beforeEach(() => {
    setLanguage("en");
    localStorage.clear();
  });

  // Positive: a plain formatter call in a page follows the switch, because the pages remount on a switch.
  // None of the ~45 formatter call sites had to change for this.
  it("re-renders the page in the language picked in the top bar", async () => {
    // Arrange
    useAuthMock.mockReturnValue({ status: "authenticated", user: PENGGUNA });
    const save = vi.fn().mockResolvedValue(undefined);
    render(
      <I18nProvider save={save}>
        <ProtectedLayout>
          <DatedPage />
        </ProtectedLayout>
      </I18nProvider>,
    );
    expect(screen.getByTestId("dated")).toHaveTextContent("Oct 3, 2026");

    await userEvent.type(screen.getByRole("textbox", { name: "draft" }), "half-written");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Assert: the page shows the new language and keeps the input (no remount, Adra on #142).
    expect(screen.getByTestId("dated")).toHaveTextContent("03 Okt 2026");
    expect(screen.getByRole("textbox", { name: "draft" })).toHaveValue("half-written");
    expect(save).toHaveBeenCalledWith("id");
  });

  // Negative + edge: the failure message must survive the remount that the roll back itself causes.
  it("tells the user when the account did not take the choice", async () => {
    // Arrange
    useAuthMock.mockReturnValue({ status: "authenticated", user: PENGGUNA });
    render(
      <I18nProvider save={vi.fn().mockRejectedValue(new Error("offline"))}>
        <ProtectedLayout>
          <DatedPage />
        </ProtectedLayout>
      </I18nProvider>,
    );

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Assert
    expect(await screen.findByRole("status", { name: "Notifikasi" })).toHaveTextContent(
      "Your language choice could not be saved. Please try again.",
    );
    expect(screen.getByTestId("dated")).toHaveTextContent("Oct 3, 2026");
  });
  // Adra on #142 asked whether a useMemo of columns keeps old text. It does not: the memo holds cell functions,
  // and DataTable calls them on every render, so a page re-render formats the cells again. No language dependency
  // is needed (react-hooks/exhaustive-deps also rejects one that the callback does not read).
  it("re-formats table cells whose columns are memoized", async () => {
    // Arrange
    useAuthMock.mockReturnValue({ status: "authenticated", user: PENGGUNA });
    render(
      <I18nProvider save={vi.fn().mockResolvedValue(undefined)}>
        <ProtectedLayout>
          <TablePage />
        </ProtectedLayout>
      </I18nProvider>,
    );
    expect(screen.getByRole("cell", { name: "Oct 3, 2026" })).toBeInTheDocument();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Bahasa Indonesia" }));

    // Assert
    expect(screen.getByRole("cell", { name: "03 Okt 2026" })).toBeInTheDocument();
  });
});
