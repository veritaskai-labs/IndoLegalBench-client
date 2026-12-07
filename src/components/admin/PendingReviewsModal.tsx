"use client";

import type { PendingMemberChange } from "@/hooks/useMemberChange";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { adminText, confirmationQuestion } from "./errorMessage";
import { MemberConfirmModal } from "./MemberConfirmModal";

const COPY = messages(both({
  title: ["Kasus menunggu penilaian", "Cases waiting for grading"],
  before: ["Akun ", "The account "],
  after: [" masih memiliki kasus yang menunggu penilaian.", " still has cases waiting for grading."],
  confirm: ["Lanjutkan", "Continue"],
}));

interface Props {
  pending: PendingMemberChange | null;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

/**
 * Pertanyaan kedua saat anggota masih punya kasus menunggu penilaian (PBI-24 AC8, D11).
 * Dibuka dan ditutup oleh `pending`, bukan oleh dialog ini: setelah Lanjutkan, hook-lah yang
 * memutuskan dialog tertutup atau tampil lagi dengan jumlah terbaru.
 */
export function PendingReviewsModal({ pending, onConfirm, onCancel }: Readonly<Props>) {
  const copy = useText(COPY);
  return (
    <MemberConfirmModal
      user={pending?.user ?? null}
      isOpen={pending !== null}
      onClose={onCancel}
      onConfirm={onConfirm}
      closeAfterConfirm={false}
      title={copy.title}
      questionBefore={copy.before}
      questionAfter={copy.after}
      note={pending === null ? "" : confirmationQuestion(pending.count)}
      confirmLabel={copy.confirm}
      failureMessage={adminText("saveFailed")}
      confirmClassName="bg-indigo-600 hover:bg-indigo-700"
    />
  );
}
