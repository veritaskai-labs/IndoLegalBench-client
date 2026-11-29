import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { CaseStatus } from "@/types/case";

export type FeedbackPresentation = {
  /** Teks komentar tidak ditulis di halaman; komentar dan thread dibuka lewat tombol. */
  commentInDrawer: boolean;
  launcherLabel: string;
  /** Bila ada, panel diskusi hanya dibaca: keterangan ini menggantikan form balasan. */
  readOnlyNotice: string | null;
  /** Whether the editor invites this reader to discuss the note: never for an Admin, who only reads (SCRUM-395). */
  invitesReply: boolean;
};

const COPY = messages(both({
  open: ["Buka diskusi komentar", "Open comment discussion"],
  reply: ["Balas komentar", "Reply to comment"],
  view: ["Lihat komentar", "View comment"],
  approvedNotice: ["Kasus sudah disetujui. Komentar dan thread hanya dapat dibaca.", "The case is approved. Comments and the thread are read-only."],
}));

/**
 * status null berarti kasus belum dimuat. readOnly: pembaca yang tidak pernah bisa membalas (Admin, lihat
 * readsFeedbackOnly) mendapat "Lihat komentar" tanpa ajakan berdiskusi; server tetap memutuskan can_reply.
 */
export function feedbackPresentation(
  status: CaseStatus | null,
  locale: Locale = getLanguage(),
  { readOnly = false }: Readonly<{ readOnly?: boolean }> = {},
): FeedbackPresentation {
  const copy = text(COPY, locale);
  if (status === "approved") {
    return { commentInDrawer: true, launcherLabel: copy.view, readOnlyNotice: copy.approvedNotice, invitesReply: false };
  }
  if (status === "needs_revision") {
    return { commentInDrawer: false, launcherLabel: readOnly ? copy.view : copy.reply, readOnlyNotice: null, invitesReply: !readOnly };
  }
  return { commentInDrawer: false, launcherLabel: copy.open, readOnlyNotice: null, invitesReply: !readOnly };
}
