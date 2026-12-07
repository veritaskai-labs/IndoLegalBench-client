"use client";

import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { adminText } from "./errorMessage";
import { MemberConfirmModal, type MemberConfirmModalProps } from "./MemberConfirmModal";

const COPY = messages(both({
  title: ["Nonaktifkan Pengguna?", "Deactivate User?"],
  before: ["Apakah Anda yakin ingin menonaktifkan akun ", "Are you sure you want to deactivate the account "],
  after: ["?", "?"],
  note: [
    "Akun tidak akan dapat masuk kembali dan seluruh sesi aktifnya akan dihapus. Riwayat kontribusi kasus dan tinjauan tetap tercatat atas nama pengguna ini.",
    "The account will not be able to sign in again and all its active sessions will be deleted. The history of case contributions and reviews stays recorded under this user's name.",
  ],
  confirm: ["Nonaktifkan", "Deactivate"],
}));

export function DeactivateConfirmModal(props: Readonly<MemberConfirmModalProps>) {
  const copy = useText(COPY);
  return (
    <MemberConfirmModal
      {...props}
      title={copy.title}
      questionBefore={copy.before}
      questionAfter={copy.after}
      note={copy.note}
      confirmLabel={copy.confirm}
      failureMessage={adminText("deactivateFailed")}
      confirmClassName="bg-red-600 hover:bg-red-700"
    />
  );
}
