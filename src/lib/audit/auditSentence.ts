import { getLanguage } from "@/i18n/languageStore";
import { both, type Locale } from "@/lib/i18n/locale";
import { entityLabel } from "@/lib/audit/entityLabels";
import type { AuditEntityType, AuditEntry } from "@/types/audit";

/**
 * Aksi audit sebagai kalimat (K-07, TC-36): "Admin mengganti Reviewer", bukan "Reviewer diganti".
 *
 * Server mencatat pelaku sebagai orang yang mengirim request. Untuk akibat otomatis (kasus
 * disetujui setelah penilaian terakhir, reviewer dipilih sistem saat diajukan, dan sejenisnya)
 * orang itu bukan pelakunya, jadi kalimatnya pasif tanpa peran supaya tidak menyebut orang
 * untuk hal yang tidak ia lakukan.
 */

type Entry = Pick<AuditEntry, "action" | "actor_user_id" | "actor_role" | "after">;

const ROLE_SUBJECT = both({
  contributor: ["Kontributor", "Contributor"],
  // Entri sebelum migrasi PBI-24 menyimpan peran saat itu, jadi dua nama lama tetap terbaca.
  author: ["Author", "Author"],
  reviewer: ["Reviewer", "Reviewer"],
  admin: ["Admin", "Admin"],
  viewer: ["Viewer", "Viewer"],
});

/** Kata kerja aktif setelah peran pelaku: "<Peran> <kata kerja>". */
const DONE_BY_ACTOR = both({
  "suite.created": ["membuat suite", "created the suite"],
  "suite.updated": ["mengubah suite", "updated the suite"],
  "suite.deleted": ["menghapus suite", "deleted the suite"],
  "suite.archived": ["mengarsipkan suite", "archived the suite"],
  "suite.unarchived": ["mengeluarkan suite dari arsip", "restored the suite from the archive"],
  "suite.snapshot_created": ["membuat snapshot suite", "created a suite snapshot"],
  "case.created": ["membuat kasus", "created the case"],
  "case.updated": ["mengubah kasus", "updated the case"],
  "case.version_created": ["membuat versi baru kasus", "created a new case version"],
  "case.tag_changed": ["mengubah tag dev/test kasus", "changed the case dev/test tag"],
  "case.submitted": ["mengajukan kasus untuk review", "submitted the case for review"],
  "review.reviewer_replaced": ["mengganti Reviewer", "replaced the reviewer"],
  "review.comment_replied": ["membalas diskusi review", "replied to the review discussion"],
  "review.verdict_submitted": ["mengirim penilaian", "submitted a verdict"],
  "ai_product.registered": ["mendaftarkan produk AI", "registered the AI product"],
  "ai_product.updated": ["mengubah produk AI", "updated the AI product"],
  "ai_product.deleted": ["menghapus produk AI", "deleted the AI product"],
  "ai_product.activated": ["mengaktifkan produk AI", "activated the AI product"],
  "ai_product.deactivated": ["menonaktifkan produk AI", "deactivated the AI product"],
  "ai_product.credential_rotated": ["mengganti kredensial produk AI", "rotated the AI product credentials"],
  "user.added": ["menambahkan pengguna", "added the user"],
  "user.role_changed": ["mengubah peran pengguna", "changed the user role"],
  "user.activated": ["mengaktifkan pengguna", "activated the user"],
  "user.deactivated": ["menonaktifkan pengguna", "deactivated the user"],
});

/** Akibat otomatis, ditulis tanpa pelaku. */
const AUTOMATIC = both({
  "case.approved": ["Kasus disetujui", "Case approved"],
  "case.revision_requested": ["Kasus diminta revisi", "Case revision requested"],
  "case.status_changed": ["Status kasus berubah", "Case status changed"],
  "review.approval_carried": ["Persetujuan Reviewer dibawa ke ronde berikutnya", "Reviewer approval carried over to the next round"],
  "review.assignment_voided": ["Penugasan Reviewer dibatalkan", "Reviewer assignment cancelled"],
});

const ASSIGNED = "review.reviewer_assigned";

/** Semua kode aksi yang punya kalimat. Test menjaga daftar ini sama persis dengan katalog server. */
export const KNOWN_AUDIT_ACTIONS: readonly string[] = [
  ...Object.keys(DONE_BY_ACTOR.id),
  ...Object.keys(AUTOMATIC.id),
  ASSIGNED,
];

const LABELS = both({
  system: ["Sistem", "System"],
  user: ["Pengguna", "User"],
  assigned: ["menugaskan Reviewer", "assigned a reviewer"],
  autoAssigned: ["Reviewer ditugaskan otomatis", "Reviewer assigned automatically"],
});

function lookup(labels: Readonly<Record<string, string>>, key: string): string | undefined {
  return Object.hasOwn(labels, key) ? labels[key] : undefined;
}

function subject(entry: Entry, locale: Locale): string {
  if (entry.actor_user_id === null) return LABELS[locale].system;
  return lookup(ROLE_SUBJECT[locale], entry.actor_role ?? "") ?? LABELS[locale].user;
}

/** Reviewer dipilih Admin hanya bila server mencatat source admin; selain itu dipilih sistem. */
function assignedByAdmin(entry: Entry): boolean {
  return entry.after?.source === "admin";
}

/** Kalimat untuk kolom Aksi dan judul detail. Kode yang belum dikenal tampil apa adanya. */
export function auditActionSentence(entry: Entry, locale: Locale = getLanguage()): string {
  const { action } = entry;
  if (action === ASSIGNED) {
    return assignedByAdmin(entry)
      ? `${subject(entry, locale)} ${LABELS[locale].assigned}`
      : LABELS[locale].autoAssigned;
  }
  const automatic = lookup(AUTOMATIC[locale], action);
  if (automatic) return automatic;
  const verb = lookup(DONE_BY_ACTOR[locale], action);
  return verb ? `${subject(entry, locale)} ${verb}` : action;
}

/** Catatan ini menyangkut satu kasus, dan label dari server memang kode kasusnya. */
const ABOUT_A_CASE: ReadonlySet<string> = new Set<AuditEntityType>(["case", "case_version", "review"]);

/**
 * Isi kolom Objek: "Kasus ILB-PT-0142", "Suite Ketenagakerjaan 2026", "Pengguna Rina".
 * Tanpa nama (objek sudah tidak ada, atau server lama), id-nya yang tampil.
 */
export function auditObjectLabel(entry: Pick<AuditEntry, "entity_type" | "entity_id" | "entity_label">, locale: Locale = getLanguage()): string {
  return `${auditObjectNoun(entry.entity_type, locale)} ${entry.entity_label ?? entry.entity_id}`;
}

/** Kata benda di depan nama objek. Catatan kasus, versi, dan review semuanya "Kasus". */
export function auditObjectNoun(type: string, locale: Locale = getLanguage()): string {
  return entityLabel(ABOUT_A_CASE.has(type) ? "case" : type, locale);
}
