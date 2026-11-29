import { getLanguage } from "@/i18n/languageStore";
import { formatWib } from "@/lib/datetime/formatWib";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import { formatRupiah } from "@/lib/providers/format";
import type { GradingJudge, SessionGradingResponse } from "@/types/grading";

/**
 * Yang dibutuhkan satu baris: hasil penuh (GET /results) maupun ringkasan riwayat
 * (GET /grading-runs) memenuhinya, jadi daftar riwayat memakai pembuat baris yang sama.
 */
export type RunSource = Pick<
  SessionGradingResponse,
  "grading_run_id" | "kind" | "status" | "rubric_version" | "triggered_at" | "is_latest" | "judge"
>;

/** Satu baris hasil penilaian sesi (PBI-14 AC7), siap tampil tanpa logika di komponen. */
export interface RunRow {
  id: string;
  kindLabel: string;
  statusLabel: string;
  versionLabel: string;
  triggeredAt: string;
  isLatest: boolean;
  /** Judge yang menilai run ini (K-17), mis. "DeepSeek · deepseek-chat". */
  judgeLabel: string;
  /** Total biaya panggilan judge yang tercatat, mis. "Rp 1.166"; null bila tidak ada yang tercatat. */
  cost: string | null;
  /** "Penilaian N" (SCRUM-375 C5): urutan menurut waktu, yang pertama 1. */
  number: number;
  /** Hanya "completed" yang dianggap selesai; status lain tidak boleh tampil hijau. */
  isCompleted: boolean;
}

const COPY = messages(
  both({
    initial: ["Nilai pertama", "First grading"],
    regrade: ["Nilai ulang", "Re-grade"],
    completed: ["Selesai", "Completed"],
    version: ["Versi {n}", "Version {n}"],
    judgeNone: ["Penilai tidak tercatat", "Judge not recorded"],
    judgeNoName: ["Penilai tanpa nama", "Unnamed judge"],
    older: ["Menampilkan hasil penilaian {time}, bukan yang terbaru.", "Showing the grading of {time}, not the latest one."],
  }),
);

export function versionText(label: string, locale: Locale = getLanguage()): string {
  const match = /^v(\d+)$/.exec(label);
  return match === null ? label : fill(text(COPY, locale).version, { n: match[1] });
}

/** Run sebelum server#134 tidak membawa judge; nama bisa hilang bila produknya dihapus. */
function judgeText(judge: GradingJudge | null | undefined, locale: Locale): string {
  const words = text(COPY, locale);
  if (judge === null || judge === undefined) return words.judgeNone;
  const name = judge.name ?? words.judgeNoName;
  return judge.model_version ? `${name} · ${judge.model_version}` : name;
}

/**
 * Jumlah biaya yang tercatat, bukan total pasti: server menjumlahkan hanya panggilan yang punya biaya
 * (review server#134), jadi panggilan judge yang gagal tanpa biaya tidak ikut.
 */
function costText(judge: GradingJudge | null | undefined): string | null {
  const cost = judge?.cost_idr;
  return cost === null || cost === undefined ? null : formatRupiah(cost);
}

/** number hanya diketahui dari seluruh riwayat; satu run tanpa riwayat dianggap yang pertama. */
export function toRunRow(run: RunSource, number = 1, locale: Locale = getLanguage()): RunRow {
  const words = text(COPY, locale);
  return {
    id: run.grading_run_id,
    kindLabel: words[run.kind],
    statusLabel: run.status === "completed" ? words.completed : run.status,
    versionLabel: versionText(run.rubric_version, locale),
    triggeredAt: formatWib(run.triggered_at),
    isLatest: run.is_latest ?? true,
    judgeLabel: judgeText(run.judge, locale),
    cost: costText(run.judge),
    number,
    isCompleted: run.status === "completed",
  };
}

/** Waktu yang tidak terbaca diurutkan paling akhir, supaya tidak merusak urutan yang lain. */
function startedAt(run: RunSource): number {
  const time = new Date(run.triggered_at).getTime();
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

function newestFirst(a: RunSource, b: RunSource): number {
  const first = startedAt(a);
  const second = startedAt(b);
  if (first === second) return 0;
  return second > first ? 1 : -1;
}

/** Terbaru di atas, bernomor menurut umur (yang terlama 1). Salinan dan sort yang stabil. */
export function toRunRows(runs: RunSource[], locale: Locale = getLanguage()): RunRow[] {
  return [...runs].sort(newestFirst).map((run, index) => toRunRow(run, runs.length - index, locale));
}

/** Keterangan di atas skor saat yang tampil adalah run lama, supaya tidak dikira hasil terbaru. */
export function olderRunNote(triggeredAt: string, locale: Locale = getLanguage()): string {
  return fill(text(COPY, locale).older, { time: formatWib(triggeredAt) });
}
