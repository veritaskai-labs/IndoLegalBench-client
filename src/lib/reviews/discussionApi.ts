import { getLanguage } from "@/i18n/languageStore";
import { ApiError, apiFetch } from '@/lib/apiClient';
import type { components } from '@/lib/generated/api';
import { both, messages, text, type Locale } from '@/lib/i18n/locale';

export type CommentDiscussion = components['schemas']['CommentDiscussion'];
export type CommentReply = components['schemas']['CommentReplyRead'];
export type CommentReplyWrite = components['schemas']['CommentReplyWrite'];

export function getDiscussion(assignmentId: string): Promise<CommentDiscussion> {
  return apiFetch(`/reviews/${encodeURIComponent(assignmentId)}/discussion`);
}

export function sendReply(assignmentId: string, payload: CommentReplyWrite): Promise<CommentReply> {
  return apiFetch(`/reviews/${encodeURIComponent(assignmentId)}/replies`, {
    method: 'POST', body: JSON.stringify(payload),
  });
}

const DISCUSSION_ERROR = messages(both({
  forbidden: ['Anda tidak memiliki izin untuk membuka atau membalas diskusi ini.', 'You do not have permission to open or reply to this discussion.'],
  missing: ['Komentar peninjau tidak ditemukan atau belum tersedia.', 'The reviewer comment was not found or is not available yet.'],
  readOnly: ['Kasus sudah disetujui, diskusi ini hanya dapat dibaca.', 'The case is approved, so this discussion is read-only.'],
  changed: ['Penugasan telah berubah. Muat ulang diskusi sebelum membalas.', 'The assignment has changed. Reload the discussion before replying.'],
  invalid: ['Balasan wajib diisi, maksimal 5.000 karakter.', 'A reply is required, with a maximum of 5,000 characters.'],
  fallback: ['Diskusi gagal dimuat atau balasan belum berhasil dikirim. Coba lagi.', 'The discussion could not be loaded, or the reply was not sent. Try again.'],
}));

export function discussionError(error: unknown, locale: Locale = getLanguage()): string {
  const copy = text(DISCUSSION_ERROR, locale);
  if (error instanceof ApiError) {
    if (error.status === 403) return copy.forbidden;
    if (error.status === 404) return copy.missing;
    if (error.code === 'THREAD_READ_ONLY') return copy.readOnly;
    if (error.status === 409) return copy.changed;
    if (error.status === 422) return copy.invalid;
  }
  return copy.fallback;
}
