import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import type { Me, Role } from "@/types";
import type { User } from "@/types/user-management";
import AdminMembersPage from "./page";

const { useAuthMock, apiFetchMock } = vi.hoisted(() => ({ useAuthMock: vi.fn(), apiFetchMock: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("@/lib/apiClient", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/apiClient")>()),
  apiFetch: apiFetchMock,
}));

const ADMIN_ID = "11111111-1111-1111-1111-111111111111";
const ADMIN: User = { id: ADMIN_ID, name: "Ani Admin", email: "ani@veritask.ai", role: "admin", is_active: true };
const AUTHOR: User = {
  id: "22222222-2222-2222-2222-222222222222",
  name: "Budi Author",
  email: "budi@veritask.ai",
  role: "contributor",
  is_active: true,
};

function signedInAs(role: Role) {
  const user: Me = { id: ADMIN_ID, name: "Ani Admin", email: "ani@veritask.ai", role, language: "en" };
  useAuthMock.mockReturnValue({ status: "authenticated", user });
}

beforeEach(() => {
  setLanguage("en");
  useAuthMock.mockReset();
  apiFetchMock.mockReset();
});

// SCRUM-386 (PBI-26 AC2): Admin > Members follows the language. Names and emails stay as written.
describe("members page in English", () => {
  it("titles the page, the search, the filter button and the table in English", async () => {
    // Arrange
    signedInAs("admin");
    apiFetchMock.mockResolvedValue([ADMIN, AUTHOR]);

    // Act
    render(<AdminMembersPage />);

    // Assert
    expect(await screen.findByText("Budi Author")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Users" })).toBeInTheDocument();
    expect(screen.getByText("Manage platform users, access roles and their active status.")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search by ID, name or email")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filter" })).toHaveTextContent("Filter: All roles");
    expect(screen.getByRole("button", { name: "Add user" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Full name" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Role" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Active" })).toBeInTheDocument();
  });

  it("names the row controls in English and locks the admin's own row with an English hint", async () => {
    // Arrange
    signedInAs("admin");
    apiFetchMock.mockResolvedValue([ADMIN, AUTHOR]);

    // Act
    render(<AdminMembersPage />);

    // Assert
    expect(await screen.findByRole("combobox", { name: "Change role of Budi Author" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Toggle active Budi Author" })).toBeEnabled();
    const own = screen.getByRole("combobox", { name: "Change role of Ani Admin" });
    expect(own).toBeDisabled();
    expect(own).toHaveAttribute("title", "You cannot change your own account.");
  });

  it("summarises the chosen role and status in the filter button in English", async () => {
    // Arrange
    signedInAs("admin");
    apiFetchMock.mockResolvedValue([ADMIN, AUTHOR]);
    render(<AdminMembersPage />);
    await screen.findByText("Budi Author");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Filter" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Contributor" }));
    await userEvent.click(screen.getByRole("radio", { name: "Inactive" }));
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    // Assert
    expect(screen.getByRole("button", { name: "Filter" })).toHaveTextContent("Filter: Contributor, Inactive");
  });

  it("says in English that nobody matches and that nobody is registered", async () => {
    // Arrange
    signedInAs("admin");
    apiFetchMock.mockResolvedValue([]);

    // Act
    render(<AdminMembersPage />);

    // Assert
    expect(await screen.findByText("No members found")).toBeInTheDocument();
    expect(screen.getByText("No members are registered yet.")).toBeInTheDocument();

    // Act
    await userEvent.type(screen.getByPlaceholderText("Search by ID, name or email"), "zzz");

    // Assert
    expect(screen.getByText("Try adjusting the search keywords or the filter.")).toBeInTheDocument();
  });

  it("shows the English load failure with an English retry button", async () => {
    // Arrange
    signedInAs("admin");
    apiFetchMock.mockRejectedValue(new ApiError(500, "SOMETHING_ELSE"));

    // Act
    render(<AdminMembersPage />);

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the member list.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("says in English that access is being checked", () => {
    // Arrange
    useAuthMock.mockReturnValue({ status: "loading" });

    // Act
    render(<AdminMembersPage />);

    // Assert
    expect(screen.getByText("Checking access…")).toBeInTheDocument();
  });
});
