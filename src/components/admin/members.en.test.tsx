import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { ApiError } from "@/lib/apiClient";
import type { User } from "@/types/user-management";
import { ActivateConfirmModal } from "./ActivateConfirmModal";
import { CreateUserModal } from "./CreateUserModal";
import { DeactivateConfirmModal } from "./DeactivateConfirmModal";
import { adminErrorMessage, confirmationQuestion } from "./errorMessage";
import { FilterPopover } from "./FilterPopover";
import { PendingReviewsModal } from "./PendingReviewsModal";

const MEMBER: User = {
  id: "22222222-2222-2222-2222-222222222222",
  name: "Budi Author",
  email: "budi@veritask.ai",
  role: "contributor",
  is_active: true,
};

beforeEach(() => setLanguage("en"));

// SCRUM-386 (PBI-26 AC2): the member modals, the filter and the error sentences follow the language.
describe("create user modal in English", () => {
  it("labels the fields and offers the roles in English", () => {
    // Arrange / Act
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Add New User" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute("placeholder", "Full name");
    const options = within(screen.getByLabelText(/^Role/)).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["Select a role", "Admin", "Contributor", "Viewer", "Developer AI"]);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("asks for every field in English when one is empty", async () => {
    // Arrange
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Add user" }));

    // Assert
    expect(screen.getByRole("alert")).toHaveTextContent("All fields (Name, Email, Role) are required.");
  });

  it("says in English that the email is taken and keeps the typed email as written", async () => {
    // Arrange
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, "EMAIL_TAKEN"));
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/^Name/), "Budi Author");
    await userEvent.type(screen.getByLabelText(/^Email/), "budi@veritask.ai");
    await userEvent.selectOptions(screen.getByLabelText(/^Role/), "contributor");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Add user" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("The email 'budi@veritask.ai' is already registered.");
  });
});

describe("confirm modals in English", () => {
  it("asks to deactivate in English and keeps the member name and email as written", () => {
    // Arrange / Act
    render(<DeactivateConfirmModal user={MEMBER} isOpen onClose={vi.fn()} onConfirm={vi.fn()} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Deactivate User?" })).toBeInTheDocument();
    expect(screen.getByText(/^Are you sure you want to deactivate the account/)).toHaveTextContent(
      "Are you sure you want to deactivate the account Budi Author (budi@veritask.ai)?",
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deactivate" })).toBeInTheDocument();
  });

  it("shows the English failure sentence when deactivating fails for an unknown reason", async () => {
    // Arrange
    const onConfirm = vi.fn().mockRejectedValue(new ApiError(500, "SOMETHING_ELSE"));
    render(<DeactivateConfirmModal user={MEMBER} isOpen onClose={vi.fn()} onConfirm={onConfirm} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Deactivate" }));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not deactivate the account.");
  });

  it("asks to reactivate in English", () => {
    // Arrange / Act
    render(<ActivateConfirmModal user={MEMBER} isOpen onClose={vi.fn()} onConfirm={vi.fn()} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Reactivate this account?" })).toBeInTheDocument();
    expect(screen.getByText(/will be able to sign in again\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reactivate" })).toBeInTheDocument();
  });

  it("shows the English processing label while the confirmation runs", async () => {
    // Arrange
    render(<ActivateConfirmModal user={MEMBER} isOpen onClose={vi.fn()} onConfirm={() => new Promise(() => undefined)} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Reactivate" }));

    // Assert
    expect(screen.getByRole("button", { name: "Processing…" })).toBeDisabled();
  });

  it("asks the second question in English with the number of waiting cases", () => {
    // Arrange / Act
    render(<PendingReviewsModal pending={{ kind: "deactivate", user: MEMBER, count: 3 }} onConfirm={vi.fn()} onCancel={vi.fn()} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Cases waiting for grading" })).toBeInTheDocument();
    expect(screen.getByText("3 cases waiting for grading will move to the reassignment list. Continue?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
  });
});

describe("member filter in English", () => {
  it("names the groups, the roles and the status choices in English", () => {
    // Arrange / Act
    render(<FilterPopover isOpen selectedRoles={[]} activeStatus="all" onClose={vi.fn()} onApply={vi.fn()} />);

    // Assert
    expect(screen.getByRole("heading", { name: "Role" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Status" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Contributor" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Active" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Inactive" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
  });
});

describe("admin error sentences in English", () => {
  it.each([
    ["CANNOT_DEACTIVATE_SELF", "You cannot deactivate your own account."],
    ["CANNOT_CHANGE_OWN_ROLE", "You cannot change the role of your own account."],
    ["FORBIDDEN", "You do not have access to this action."],
    ["not_found", "User not found. Reload the list and try again."],
    ["validation_error", "The submitted data is not valid."],
  ])("maps %s to an English sentence", (code, expected) => {
    // Arrange
    const error = new ApiError(400, code);

    // Act / Assert
    expect(adminErrorMessage(error, "fallback")).toBe(expected);
  });

  it("reports a network error in English and keeps the caller fallback for unknown codes", () => {
    // Arrange / Act / Assert
    expect(adminErrorMessage(new Error("offline"), "x")).toBe("A network error occurred.");
    expect(adminErrorMessage(new ApiError(409, "OTHER"), "Could not change the role.")).toBe("Could not change the role.");
  });

  it("uses a singular form for one waiting case", () => {
    // Arrange / Act / Assert
    expect(confirmationQuestion(1)).toBe("1 case waiting for grading will move to the reassignment list. Continue?");
    expect(confirmationQuestion(4)).toBe("4 cases waiting for grading will move to the reassignment list. Continue?");
  });
});
