import { getLanguage } from "@/i18n/languageStore";
import { formatWibDate } from "@/lib/datetime/formatWib";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import type { RubricVersion, RubricVersionSummary } from "@/types/rubric";

/** Satu baris daftar versi rubrik (PBI-14 AC7), siap tampil tanpa logika di komponen. */
export interface VersionRow {
  id: string;
  title: string;
  effectiveDate: string;
  createdBy: string;
  /** Kolom "Disetujui oleh" (A2). */
  approverName: string;
  /** Kolom "Tanggal persetujuan" (A2); tanpa nama tidak ditampilkan. */
  approvedAt: string;
  /** Nama dan tanggal dalam satu baris, untuk kartu di ponsel (A3). */
  approver: string;
  statusLabel: string;
  isActive: boolean;
}

const COPY = messages(
  both({
    version: ["Versi {n}", "Version {n}"],
    active: ["Aktif", "Active"],
    inactive: ["Tidak aktif", "Inactive"],
    deterministic: ["Otomatis (aturan)", "Automatic (rules)"],
    llm: ["Penilai LLM", "LLM judge"],
    passing: ["Lulus", "Passing"],
    notPassing: ["Tidak lulus", "Not passing"],
    range: ["Menampilkan {from}–{to} dari {total} versi · terbaru di atas", "Showing {from}–{to} of {total} versions · newest on top"],
  }),
);

const EMPTY = "-";

/**
 * Penyetuju versi baru masih TBA dari klien, jadi kosong itu wajar. Tanggal tanpa nama tidak
 * menyebut siapa pun, jadi tidak ditampilkan sendirian.
 */
function approverParts(name: string | null, approvedAt: string | null): { name: string; date: string } {
  const trimmed = name?.trim();
  if (!trimmed) return { name: EMPTY, date: EMPTY };
  return { name: trimmed, date: approvedAt === null ? EMPTY : formatWibDate(approvedAt) };
}

export function toVersionRow(version: RubricVersionSummary, locale: Locale = getLanguage()): VersionRow {
  const words = text(COPY, locale);
  const approval = approverParts(version.approved_by_name, version.approved_at);
  return {
    id: version.id,
    title: fill(words.version, { n: version.version_no }),
    effectiveDate: formatWibDate(version.effective_date),
    createdBy: version.created_by_name ?? EMPTY,
    approverName: approval.name,
    approvedAt: approval.date,
    approver: approval.date === EMPTY ? approval.name : `${approval.name} · ${approval.date}`,
    statusLabel: version.is_active ? words.active : words.inactive,
    isActive: version.is_active,
  };
}

/** Label versi seperti yang dikirim dan dibaca server, mis. "v2" (rubric_version di POST /grade). */
export function versionLabel(versionNo: number): string {
  return `v${versionNo}`;
}

/** Nomor tertinggi di atas. Salinan, supaya urutan array milik pemanggil tidak berubah. */
export function sortNewestFirst<T extends { version_no: number }>(versions: T[]): T[] {
  return [...versions].sort((a, b) => b.version_no - a.version_no);
}

/**
 * Versi terbaru untuk Nilai ulang (AC7): nomor tertinggi, bukan yang aktif dan bukan urutan dari
 * server. Null selama v1 belum dibuat, saat belum ada rubrik untuk menilai ulang.
 */
export function latestVersion<T extends { version_no: number }>(versions: T[]): T | null {
  return sortNewestFirst(versions)[0] ?? null;
}

/** Footer tabel versi (A1): baris yang tampil, jumlah semua versi, dan urutannya. */
export function versionRangeText(
  { from, to, total }: Readonly<{ from: number; to: number; total: number }>,
  locale: Locale = getLanguage(),
): string {
  return fill(text(COPY, locale).range, { from, to, total });
}

/**
 * Nomor yang akan didapat versi baru. Server memberi max(version_no) + 1 (grading/service.py),
 * jadi judul form memakai aturan yang sama; 1 bila belum ada versi.
 */
export function nextVersionNo(versions: readonly { version_no: number }[]): number {
  return versions.reduce((highest, version) => Math.max(highest, version.version_no), 0) + 1;
}

export interface AspectView {
  id: string;
  name: string;
  /** Jalur penilaian: aturan deterministik atau penilai LLM. */
  pathLabel: string;
  weightLabel: string;
  definition: string;
}

export interface LevelView {
  id: string;
  /** Skor dan nama level dalam satu baris, mis. "5 · Sempurna". */
  heading: string;
  passingLabel: string;
  isPassing: boolean;
  descriptors: { aspectName: string; text: string }[];
}

/** Isi sidebar detail versi (SCRUM-389), siap tampil: komponen hanya menggambar, tanpa logika. */
export interface VersionDetail extends Pick<VersionRow, "title" | "effectiveDate" | "createdBy" | "approverName" | "approvedAt" | "statusLabel" | "isActive"> {
  aspects: AspectView[];
  levels: LevelView[];
  judgePrompts: { quality: string; format: string };
}

/** Bobot dari server berupa teks ("40.00"); kosong atau bukan angka tampil sebagai "-", bukan "NaN%". */
function weightLabel(weight: string | null): string {
  const value = weight === null ? Number.NaN : Number(weight);
  return Number.isFinite(value) ? `${value}%` : EMPTY;
}

/**
 * Kepala versi memakai toVersionRow supaya sama persis dengan baris daftar. Aspek menurut sort_order,
 * level dari skor tertinggi, dan array milik pemanggil tidak diubah urutannya.
 */
export function toVersionDetail(version: RubricVersion, locale: Locale = getLanguage()): VersionDetail {
  const words = text(COPY, locale);
  const row = toVersionRow(version, locale);
  return {
    title: row.title,
    effectiveDate: row.effectiveDate,
    createdBy: row.createdBy,
    approverName: row.approverName,
    approvedAt: row.approvedAt,
    statusLabel: row.statusLabel,
    isActive: row.isActive,
    aspects: [...version.aspects]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((aspect) => ({
        id: aspect.id,
        name: aspect.name,
        pathLabel: aspect.grader_path === "llm" ? words.llm : words.deterministic,
        weightLabel: weightLabel(aspect.weight),
        definition: aspect.definition,
      })),
    levels: [...version.levels]
      .sort((a, b) => b.score - a.score)
      .map((level) => ({
        id: level.id,
        heading: `${level.score} · ${level.label}`,
        passingLabel: level.is_passing ? words.passing : words.notPassing,
        isPassing: level.is_passing,
        descriptors: level.descriptors.map((item) => ({ aspectName: item.aspect_name, text: item.descriptor })),
      })),
    judgePrompts: { quality: version.judge_prompt_quality, format: version.judge_prompt_format },
  };
}
