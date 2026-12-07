"use client";

import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { adminText } from "./errorMessage";
import { MemberConfirmModal, type MemberConfirmModalProps } from "./MemberConfirmModal";

const COPY = messages(both({
  title: ["Aktifkan kembali akun ini?", "Reactivate this account?"],
  before: ["Akun ", "The account "],
  after: [" akan dapat masuk kembali.", " will be able to sign in again."],
  note: [
    "Peran akun tetap seperti sebelum dinonaktifkan. Penugasan reviewer yang dibatalkan saat penonaktifan tidak dipulihkan; tugaskan ulang dari halaman pemantauan review bila perlu.",
    "The account role stays as it was before deactivation. Reviewer assignments cancelled at deactivation are not restored; reassign them from the review monitoring page if needed.",
  ],
  confirm: ["Aktifkan", "Reactivate"],
}));

export function ActivateConfirmModal(props: Readonly<MemberConfirmModalProps>) {
  const copy = useText(COPY);
  return (
    <MemberConfirmModal
      {...props}
      title={copy.title}
      questionBefore={copy.before}
      questionAfter={copy.after}
      note={copy.note}
      confirmLabel={copy.confirm}
      failureMessage={adminText("activateFailed")}
      confirmClassName="bg-indigo-600 hover:bg-indigo-700"
    />
  );
}
