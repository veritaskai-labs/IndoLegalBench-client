import { getLanguage } from "@/i18n/languageStore";
import { isGradableSession } from "@/lib/grading/gradingRules";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import type { Role } from "@/types";
import type { SessionGradingResponse } from "@/types/grading";
import type { SessionDetail } from "@/types/measurement";
import type { RubricVersionSummary } from "@/types/rubric";
import { latestVersion } from "./rubricVersion";

export type RegradeUnavailableReason =
  | "not_admin"
  | "session_not_gradable"
  | "no_rubric"
  | "never_graded"
  | "grading_in_progress";

export type RegradeAvailability =
  | { available: true; version: RubricVersionSummary }
  | { available: false; reason: RegradeUnavailableReason };

/**
 * Penjelasan di samping tombol yang mati. not_admin tidak ada di sini: peran lain tidak
 * diperlihatkan tombolnya sama sekali, jadi tidak ada yang perlu dijelaskan.
 */
const COPY = messages(
  both({
    session_not_gradable: [
      "Sesi ini belum bisa dinilai ulang. Hanya sesi yang berjalan atau sudah selesai, dan belum diarsipkan.",
      "This session cannot be re-graded yet. Only a session that is running or finished, and not archived, can be re-graded.",
    ],
    no_rubric: [
      "Belum ada versi rubrik. Buat versi rubrik dulu di halaman Rubrik.",
      "There is no rubric version yet. Create a rubric version first on the Rubric page.",
    ],
    never_graded: [
      "Sesi ini belum pernah dinilai. Gunakan tombol Nilai terlebih dahulu.",
      "This session has never been graded. Use the Grade button first.",
    ],
    grading_in_progress: [
      "Penilaian sesi ini sedang berjalan di latar belakang. Nilai ulang bisa dipakai lagi setelah selesai.",
      "Grading of this session is running in the background. Re-grade can be used again once it has finished.",
    ],
  }),
);

/** Alasan Nilai ulang tidak tersedia, dalam bahasa akun. Peran selain Admin tidak diberi alasan. */
export function regradeUnavailableText(
  reason: Exclude<RegradeUnavailableReason, "not_admin">,
  locale: Locale = getLanguage(),
): string {
  return text(COPY, locale)[reason];
}

/** Tabel Indonesia, untuk pemanggil yang belum memakai fungsi di atas. */
export const REGRADE_UNAVAILABLE_TEXT: Record<Exclude<RegradeUnavailableReason, "not_admin">, string> = COPY.id;

export function regradeAvailability(input: {
  role: Role | null;
  session: Pick<SessionDetail, "status" | "archived_at">;
  versions: RubricVersionSummary[];
  latest: SessionGradingResponse | null;
  /** Ada run yang antre atau berjalan di latar belakang (K-13). */
  gradingActive?: boolean;
}): RegradeAvailability {
  const { role, session, versions, latest, gradingActive = false } = input;
  if (role !== "admin") return { available: false, reason: "not_admin" };
  if (!isGradableSession(session)) return { available: false, reason: "session_not_gradable" };

  const newest = latestVersion(versions);
  if (newest === null) return { available: false, reason: "no_rubric" };
  if (latest === null) return { available: false, reason: "never_graded" };
  if (gradingActive) return { available: false, reason: "grading_in_progress" };
  return { available: true, version: newest };
}
