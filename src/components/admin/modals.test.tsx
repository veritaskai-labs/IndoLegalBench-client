import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/apiClient";
import type { User } from "@/types/user-management";
import { CreateUserModal } from "./CreateUserModal";
import { DeactivateConfirmModal } from "./DeactivateConfirmModal";

const MEMBER: User = {
  id: "22222222-2222-2222-2222-222222222222",
  name: "Budi Author",
  email: "budi@veritask.ai",
  role: "contributor",
  is_active: true,
};

async function fillCreateForm() {
  await userEvent.type(screen.getByLabelText(/^Nama/), "Budi Author");
  await userEvent.type(screen.getByLabelText(/^Email/), "budi@veritask.ai");
  await userEvent.selectOptions(screen.getByLabelText(/^Peran/), "contributor");
  await userEvent.click(screen.getByRole("button", { name: "Tambah pengguna" }));
}

describe("CreateUserModal", () => {
  // PBI-24 AC1: Author and Reviewer are one role now.
  it("offers Admin, Kontributor, Viewer and Developer AI as the role", () => {
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    const options = within(screen.getByLabelText(/^Peran/))
      .getAllByRole("option")
      .map((option) => option.textContent);

    expect(options).toEqual(["Pilih peran", "Admin", "Kontributor", "Viewer", "Developer AI"]);
  });

  it("sends the contributor role to the server", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);

    await fillCreateForm();

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Budi Author",
      email: "budi@veritask.ai",
      role: "contributor",
    });
  });

  it("shows the duplicate email message on 409 under the Email field", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, "conflict"));
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);

    await fillCreateForm();

    const message = "Email 'budi@veritask.ai' sudah terdaftar dalam sistem.";
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    const email = screen.getByLabelText(/^Email/);
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(message);
  });

  it("shows a readable fallback instead of the raw code", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(500, "UNKNOWN_ERROR"));
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);

    await fillCreateForm();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Gagal menambahkan pengguna.");
    expect(alert).not.toHaveTextContent("UNKNOWN_ERROR");
  });
});

describe("CreateUserModal, restyled design (SCRUM-398)", () => {
  it("shows the design system dialog: serif title, required labelled fields and a black primary button", () => {
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    const dialog = screen.getByRole("dialog", { name: "Tambah Pengguna Baru" });
    expect(dialog).toHaveClass("rounded-dialog", "bg-paper", "shadow-dialog");
    expect(within(dialog).getByRole("heading", { name: "Tambah Pengguna Baru" })).toHaveClass("font-serif");
    for (const label of [/^Nama/, /^Email/, /^Peran/]) {
      expect(screen.getByLabelText(label)).toHaveAttribute("aria-required", "true");
    }
    expect(screen.getByRole("button", { name: "Tambah pengguna" })).toHaveClass("bg-ink", "text-paper");
    expect(screen.getByRole("button", { name: "Batal" })).toHaveClass("border-line");
  });

  it("draws the role chevron inside the select, like the other dropdowns", () => {
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    const select = screen.getByLabelText(/^Peran/);
    expect(select).toHaveClass("appearance-none", "pl-3", "pr-9");
    expect(select.nextElementSibling).toHaveClass("right-3");
    expect(select.nextElementSibling).toHaveAttribute("aria-hidden", "true");
  });

  it("asks for every field and sends nothing when the form is empty", async () => {
    const onSubmit = vi.fn();
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: "Tambah pengguna" }));

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Semua kolom (Nama, Email, Peran) wajib diisi.");
    expect(alert).toHaveClass("bg-danger-wash", "text-danger");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("locks both buttons and says it is saving while the request runs", async () => {
    let finish: () => void = () => undefined;
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const onClose = vi.fn();
    render(<CreateUserModal isOpen onClose={onClose} onSubmit={onSubmit} />);

    await fillCreateForm();

    expect(screen.getByRole("button", { name: "Menyimpan…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
    await act(async () => finish());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the typed values and lets the admin try again after a failed save", async () => {
    const onSubmit = vi.fn().mockRejectedValueOnce(new ApiError(500, "UNKNOWN_ERROR")).mockResolvedValueOnce(undefined);
    const onClose = vi.fn();
    render(<CreateUserModal isOpen onClose={onClose} onSubmit={onSubmit} />);

    await fillCreateForm();

    expect(await screen.findByRole("alert")).toHaveTextContent("Gagal menambahkan pengguna.");
    expect(screen.getByLabelText(/^Nama/)).toHaveValue("Budi Author");
    await userEvent.click(screen.getByRole("button", { name: "Tambah pengguna" }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes without saving and opens empty the next time", async () => {
    const onSubmit = vi.fn();
    const onClose = vi.fn();
    const { rerender } = render(<CreateUserModal isOpen onClose={onClose} onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/^Nama/), "Budi Author");

    await userEvent.click(screen.getByRole("button", { name: "Batal" }));
    rerender(<CreateUserModal isOpen={false} onClose={onClose} onSubmit={onSubmit} />);
    rerender(<CreateUserModal isOpen onClose={onClose} onSubmit={onSubmit} />);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Nama/)).toHaveValue("");
  });

  it("fits a phone screen: a 1 rem margin up to 520 px wide and buttons stacked under 640 px", () => {
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: "Tambah Pengguna Baru" })).toHaveClass(
      "w-[calc(100%-2rem)]",
      "max-w-[520px]",
      "max-h-[calc(100dvh-2rem)]",
      "overflow-y-auto",
    );
    expect(screen.getByRole("button", { name: "Tambah pengguna" }).parentElement).toHaveClass(
      "flex-col-reverse",
      "sm:flex-row",
    );
  });
});

describe("CreateUserModal, modal keyboard behaviour", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function cancel(dialog: HTMLElement) {
    const event = new Event("cancel", { cancelable: true });
    act(() => {
      dialog.dispatchEvent(event);
    });
    return event;
  }

  // Positive
  it("opens with showModal, so focus stays in the dialog and the page behind cannot be reached", () => {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { value: showModal, configurable: true, writable: true });
    try {
      render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

      const dialog = screen.getByRole("dialog", { name: "Tambah Pengguna Baru" });
      expect(showModal).toHaveBeenCalledTimes(1);
      expect(showModal.mock.contexts[0]).toBe(dialog);
    } finally {
      delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
    }
  });

  it("dims the page with the native backdrop instead of a separate overlay element", () => {
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={vi.fn()} />);

    const dialog = screen.getByRole("dialog", { name: "Tambah Pengguna Baru" });
    expect(dialog).toHaveClass("backdrop:bg-ink/40", "m-auto");
    expect(dialog.parentElement).not.toHaveClass("fixed");
  });

  it("closes and clears the form on Escape", async () => {
    const onClose = vi.fn();
    const { rerender } = render(<CreateUserModal isOpen onClose={onClose} onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText(/^Nama/), "Budi Author");

    const event = cancel(screen.getByRole("dialog", { name: "Tambah Pengguna Baru" }));
    rerender(<CreateUserModal isOpen onClose={onClose} onSubmit={vi.fn()} />);

    expect(event.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/^Nama/)).toHaveValue("");
  });

  // Negative
  it("clears the duplicate email message as soon as the email is changed", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, "conflict"));
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);
    await fillCreateForm();
    await screen.findByRole("alert");

    await userEvent.type(screen.getByLabelText(/^Email/), "x");

    const email = screen.getByLabelText(/^Email/);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(email).not.toHaveAttribute("aria-invalid", "true");
    expect(email).not.toHaveAccessibleDescription(/sudah terdaftar/);
  });

  it("keeps the duplicate email message when only the name is changed", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, "conflict"));
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);
    await fillCreateForm();
    await screen.findByRole("alert");

    await userEvent.type(screen.getByLabelText(/^Nama/), "x");

    expect(screen.getByRole("alert")).toHaveTextContent("sudah terdaftar");
  });

  it("locks Nama, Email and Peran while saving, so a 409 always names the email on screen", async () => {
    let fail: (error: unknown) => void = () => undefined;
    const onSubmit = vi.fn(() => new Promise<void>((_, reject) => { fail = reject; }));
    render(<CreateUserModal isOpen onClose={vi.fn()} onSubmit={onSubmit} />);
    await fillCreateForm();

    for (const label of [/^Nama/, /^Email/, /^Peran/]) {
      expect(screen.getByLabelText(label)).toBeDisabled();
    }
    await userEvent.type(screen.getByLabelText(/^Email/), "x");
    expect(screen.getByLabelText(/^Email/)).toHaveValue("budi@veritask.ai");

    await act(async () => fail(new ApiError(409, "conflict")));

    const email = screen.getByLabelText(/^Email/);
    expect(email).toBeEnabled();
    expect(email).toHaveValue("budi@veritask.ai");
    expect(email).toHaveAccessibleDescription("Email 'budi@veritask.ai' sudah terdaftar dalam sistem.");
  });

  // Corner
  it("ignores Escape while the user is being saved, so the result is not lost", async () => {
    let finish: () => void = () => undefined;
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const onClose = vi.fn();
    render(<CreateUserModal isOpen onClose={onClose} onSubmit={onSubmit} />);
    await fillCreateForm();

    const event = cancel(screen.getByRole("dialog", { name: "Tambah Pengguna Baru" }));

    expect(event.defaultPrevented).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => finish());
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("DeactivateConfirmModal", () => {
  it("explains CANNOT_DEACTIVATE_SELF", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new ApiError(422, "CANNOT_DEACTIVATE_SELF"));
    render(<DeactivateConfirmModal user={MEMBER} isOpen onClose={vi.fn()} onConfirm={onConfirm} />);

    await userEvent.click(screen.getByRole("button", { name: /nonaktifkan/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    );
  });

  it("closes after a successful deactivate", async () => {
    const onClose = vi.fn();
    render(
      <DeactivateConfirmModal
        user={MEMBER}
        isOpen
        onClose={onClose}
        onConfirm={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /nonaktifkan/i }));

    expect(onClose).toHaveBeenCalled();
  });
});
