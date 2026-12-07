import { apiFetchBlob } from "@/lib/apiClient";
import type { ReportLanguage } from "@/types/reports";

/**
 * Unduhan skor satu sesi (SCRUM-329). Berkasnya disusun server
 * (GET /reports/sessions/{id}/csv, SCRUM-327). Halaman tidak merakit CSV
 * dari jawaban, skor, atau alasan yang sedang ditampilkan.
 */

export type ScoreFile = {
  blob: Blob;
  fileName: string;
};

export type ScoreDownload = {
  download(sessionId: string, language: ReportLanguage): Promise<ScoreFile>;
};

/** Hanya id yang aman dipakai sebagai nama berkas. Selain itu, nama hanya memuat bahasa. */
const SAFE_SESSION_ID = /^[A-Za-z0-9-]{1,64}$/;

export function scoreFileName(sessionId: string, language: ReportLanguage): string {
  return SAFE_SESSION_ID.test(sessionId) ? `skor-${sessionId}-${language}.csv` : `skor-${language}.csv`;
}

/** Path unduhan. Id dikodekan supaya tidak mengubah segmen rute. Tanpa bahasa, server menulis berkas Inggris. */
export function scoreDownloadPath(sessionId: string, language: ReportLanguage): string {
  return `/reports/sessions/${encodeURIComponent(sessionId)}/csv?language=${language}`;
}

export const httpScoreDownload: ScoreDownload = {
  async download(sessionId, language) {
    const blob = await apiFetchBlob(scoreDownloadPath(sessionId, language), { silentForbidden: true });
    return { blob, fileName: scoreFileName(sessionId, language) };
  },
};
