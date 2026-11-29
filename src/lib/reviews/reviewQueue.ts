import { getLanguage } from "@/i18n/languageStore";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import type {
  ReassignmentAssignment,
  ReassignmentRow,
} from "@/types/reviewAdmin";

const REQUIRED_REVIEWERS = 2;

const REASONS = messages(both({
  deactivated: ["Reviewer dinonaktifkan", "Reviewer deactivated"],
  role_changed: ["Peran reviewer diubah", "Reviewer role changed"],
  unknown: ["Reviewer tidak lagi bertugas", "Reviewer is no longer assigned"],
  noneYet: ["Belum ada reviewer", "No reviewer yet"],
  noneActive: ["Tidak ada reviewer aktif", "No active reviewer"],
  partial: ["Baru {count} dari {required} reviewer", "Only {count} of {required} reviewers"],
  fallback: ["Perlu penugasan ulang", "Needs reassignment"],
  unknownReviewer: ["Reviewer tidak diketahui", "Unknown reviewer"],
}));

/** Kode void yang belum dikenal atau null memakai alasan netral (AC8). */
export function voidReason(assignment: ReassignmentAssignment, locale: Locale = getLanguage()): string {
  const copy = text(REASONS, locale);
  const reason = assignment.void_reason ?? "";
  if (reason === "deactivated" || reason === "role_changed") return copy[reason];
  return copy.unknown;
}

/** Penugasan yang masih berlaku. Hanya ini yang boleh diganti (AC7). */
export function activeAssignments(
  row: ReassignmentRow,
): ReassignmentAssignment[] {
  return row.assignments.filter((item) => item.status === "active");
}

/**
 * Kenapa baris ini masuk antrean (AC8). Server yang menentukan isi antrean,
 * fungsi ini hanya menamai alasannya untuk admin. Urutannya dari yang paling
 * informatif: reviewer yang hilang dulu, baru kekurangan jumlahnya. Bila
 * beberapa penugasan void beralasan beda, alasan penugasan void pertama dipakai.
 */
export function reassignmentReason(row: ReassignmentRow, locale: Locale = getLanguage()): string {
  const copy = text(REASONS, locale);
  const [firstVoid] = row.void_assignments;
  if (firstVoid) return voidReason(firstVoid, locale);
  if (row.round_status === "awaiting_assignment") return copy.noneYet;
  if (row.active_reviewers_count === 0) return copy.noneActive;
  if (row.active_reviewers_count < REQUIRED_REVIEWERS) {
    return fill(copy.partial, { count: row.active_reviewers_count, required: REQUIRED_REVIEWERS });
  }
  return copy.fallback;
}

/** reviewer_name boleh null di kontrak, jadi tabel tidak pernah menampilkan sel kosong. */
export function reviewerName(assignment: ReassignmentAssignment, locale: Locale = getLanguage()): string {
  return assignment.reviewer_name ?? text(REASONS, locale).unknownReviewer;
}
