"use client";

import { useId, useState } from "react";
import { Button, FormField, Icon, Input } from "@/components/ui";
import { openAsModal } from "@/components/ui/ConfirmDialog";
import type { Role } from "@/types";
import { CHROME } from "@/lib/i18n/chrome";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { roleOptions } from "@/lib/members/roleOptions";
import type { UserCreateRequest } from "@/types/user-management";
import { ApiError } from "@/lib/apiClient";
import { adminErrorMessage, adminText } from "./errorMessage";

const COPY = messages(both({
  title: ["Tambah Pengguna Baru", "Add New User"],
  name: ["Nama", "Name"],
  namePlaceholder: ["Nama lengkap", "Full name"],
  email: ["Email", "Email"],
  role: ["Peran", "Role"],
  choose: ["Pilih peran", "Select a role"],
  required: ["Semua kolom (Nama, Email, Peran) wajib diisi.", "All fields (Name, Email, Role) are required."],
  duplicate: ["Email '{email}' sudah terdaftar dalam sistem.", "The email '{email}' is already registered."],
  saving: ["Menyimpan…", "Saving…"],
  add: ["Tambah pengguna", "Add user"],
}));

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: UserCreateRequest) => Promise<void>;
}

export function CreateUserModal({ isOpen, onClose, onSubmit }: Readonly<CreateUserModalProps>) {
  const copy = useText(COPY);
  const chrome = useText(CHROME);
  const locale = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const titleId = useId();

  if (!isOpen) return null;

  const handleClose = () => {
    setName("");
    setEmail("");
    setRole("");
    setErrorMessage(null);
    setEmailError(null);
    onClose();
  };

  const handleSave = async () => {
    if (!name.trim() || !email.trim() || !role) {
      setErrorMessage(copy.required);
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      setEmailError(null);
      await onSubmit({ name: name.trim(), email: email.trim(), role: role as Role });
      handleClose();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 409) {
        setEmailError(fill(copy.duplicate, { email: email.trim() }));
      } else {
        setErrorMessage(adminErrorMessage(err, adminText("createFailed")));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={openAsModal}
      onCancel={(event) => {
        // Escape is handled here so the form resets through state; it is ignored while a save is running.
        event.preventDefault();
        if (!isSubmitting) handleClose();
      }}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[520px] overflow-y-auto rounded-dialog bg-paper p-6 text-ink shadow-dialog backdrop:bg-ink/40"
    >
      <h2 id={titleId} className="font-serif text-[22px] font-medium leading-7 text-ink">
        {copy.title}
      </h2>

      {errorMessage && (
        <div role="alert" className="mt-4 rounded-control bg-danger-wash px-3 py-2 text-xs text-danger">
          {errorMessage}
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} className="mt-4 space-y-4">
        {/* Locked while saving, so a server answer always refers to the values on screen. */}
        <fieldset disabled={isSubmitting} className="m-0 min-w-0 space-y-4 border-0 p-0">
          <FormField label={copy.name} required>
            {(control) => (
              <Input
                {...control}
                type="text"
                placeholder={copy.namePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
          </FormField>

          <FormField label={copy.email} error={emailError ?? undefined} required>
            {(control) => (
              <Input
                {...control}
                type="email"
                placeholder={copy.email}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError(null);
                }}
              />
            )}
          </FormField>

          <FormField label={copy.role} required>
            {(control) => (
              <span className="relative block">
                <select
                  {...control}
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="h-9 w-full cursor-pointer appearance-none rounded-control border border-line bg-paper pr-9 pl-3 text-sm text-ink"
                >
                  <option value="" disabled>{copy.choose}</option>
                  {roleOptions(locale).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <Icon
                  name="bawah"
                  className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink"
                />
              </span>
            )}
          </FormField>
        </fieldset>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={handleClose} disabled={isSubmitting}>
            {chrome.cancel}
          </Button>
          <Button onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? copy.saving : copy.add}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
