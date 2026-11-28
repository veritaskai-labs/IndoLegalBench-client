/**
 * SCRUM-356, Adra's review on #142: text typed while the language is still being saved must survive when the save
 * fails and the language rolls back. The real layout and the real new-case page.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useRegulationTypes } from "@/hooks/useRegulationTypes";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getLanguage, setLanguage } from "@/i18n/languageStore";
import { apiFetch } from "@/lib/apiClient";
import { previewLegalRefs } from "@/lib/cases/legalRefPreviewApi";
import type { Me } from "@/types";
import ProtectedLayout from "../../../../layout";
import NewCasePage from "./page";

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: useAuthMock,
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "11111111-1111-1111-1111-111111111111" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/suites/11111111-1111-1111-1111-111111111111/cases/new",
}));
vi.mock("@/components/notifications/NotificationBell", () => ({ NotificationBell: () => null }));
vi.mock("@/components/search/GlobalSearch", () => ({ GlobalSearch: () => null }));
vi.mock("@/lib/cases/caseApi", () => ({ createCase: vi.fn() }));
vi.mock("@/lib/apiClient", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/apiClient")>()),
  apiFetch: vi.fn(),
}));
vi.mock("@/hooks/useRegulationTypes", () => ({ useRegulationTypes: vi.fn() }));
vi.mock("@/lib/cases/legalRefPreviewApi", () => ({ previewLegalRefs: vi.fn() }));

const AUTHOR: Me = { id: "u-2", name: "Rina Author", email: "rina@veritask.id", role: "contributor", language: "id" };

beforeEach(() => {
  setLanguage("id");
  localStorage.clear();
  useAuthMock.mockReturnValue({ status: "authenticated", user: AUTHOR });
  vi.mocked(apiFetch).mockResolvedValue({ name: "Suite Ketenagakerjaan" });
  vi.mocked(previewLegalRefs).mockResolvedValue([]);
  vi.mocked(useRegulationTypes).mockReturnValue({
    status: "ready",
    types: [{ code: "uu", label: "Undang-undang", singkatan: "UU", is_active: true }],
    reload: vi.fn(),
  });
});

describe("New case page across a failed language save (PBI-26 AC7, Adra on #142)", () => {
  // Regression: a clean editor did not count as unsaved work, so the switch went ahead; text typed while the
  // PATCH was pending was then thrown away by the second remount that the roll back caused.
  it("keeps a title typed while the save is pending when the save fails", async () => {
    // Arrange: a save the test fails on purpose, after the user has typed.
    const user = userEvent.setup();
    let failSave: () => void = () => {};
    const save = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          failSave = () => reject(new Error("offline"));
        }),
    );
    render(
      <I18nProvider save={save}>
        <ProtectedLayout>
          <NewCasePage />
        </ProtectedLayout>
      </I18nProvider>,
    );
    await user.click(screen.getByRole("button", { name: "English" }));
    expect(save).toHaveBeenCalledWith("en");
    await user.type(screen.getByLabelText("Judul"), "Pemberitahuan PHK");

    // Act
    failSave();

    // Assert: the language went back, the title did not.
    await waitFor(() => expect(getLanguage()).toBe("id"));
    expect(await screen.findByText("Pilihan bahasa gagal disimpan. Silakan coba lagi.")).toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toHaveValue("Pemberitahuan PHK");
  });
});
