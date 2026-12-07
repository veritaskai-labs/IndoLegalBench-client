"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { sessionStatusLabel } from "@/lib/runs/sessionRules";
import type { SessionStatus, StopReason } from "@/types/measurement";

const STATUS_BADGE: Record<SessionStatus, string> = {
  queued: "bg-slate-100 text-slate-700",
  running: "bg-accent-wash text-accent-ink",
  finished: "bg-emerald-50 text-emerald-800",
  finished_with_failures: "bg-amber-50 text-amber-800",
  failed: "bg-red-50 text-red-800",
  // Warna sendiri: amber sudah dipakai Selesai dengan kegagalan, slate-100 sudah dipakai Menunggu.
  paused: "bg-sky-50 text-sky-800",
  cancelled: "bg-slate-200 text-slate-800",
  // server#116 sesi manual: warna mengikuti tahap yang setara di sesi otomatis (belum ada, sedang
  // diisi, lengkap); Dinilai hitam karena tidak ada padanannya dan harus beda dari Sedang diisi
  // (biru) dan Lengkap/Final (hijau). Tanpa ungu (SCRUM-390).
  not_filled: "bg-slate-100 text-slate-700",
  partially_filled: "bg-accent-wash text-accent-ink",
  complete: "bg-emerald-50 text-emerald-800",
  graded: "bg-ink text-paper",
  finalized: "bg-emerald-100 text-emerald-900",
};

/**
 * Status sesi dengan warnanya, sama di daftar dan detail sesi. stopReason hanya dikirim detail
 * sesi; tanpanya sesi paused tetap terbaca "Dijeda".
 */
export function SessionStatusBadge({
  status,
  stopReason,
}: Readonly<{ status: SessionStatus; stopReason?: StopReason | null }>) {
  const locale = useLocale();
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_BADGE[status]}`}>
      {sessionStatusLabel(status, stopReason, locale)}
    </span>
  );
}
