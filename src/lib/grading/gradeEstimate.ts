import type { AsyncResource } from "@/hooks/useAsyncResource";
import { getLanguage } from "@/i18n/languageStore";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import { formatRupiah, formatRupiahDown } from "@/lib/providers/format";
import { versionText } from "@/lib/rubrics/gradingRun";
import type { GradeEstimate } from "@/types/grading";

/** Satu baris tabel perkiraan, siap tampil tanpa logika di komponen. */
export interface EstimateRow {
  label: string;
  value: string;
}

export interface EstimateView {
  rows: EstimateRow[];
  /** Dari server (budget_sufficient): FE tidak membandingkan angka sendiri. */
  budgetSufficient: boolean;
  hasAttempts: boolean;
}

const COPY = messages(
  both({
    budgetShort: [
      "Perkiraan biaya melebihi sisa anggaran bulanan penilai ini. Penilaian belum bisa dimulai. Tambah anggaran produk ini di halaman Produk AI atau pilih penilai lain.",
      "The estimated cost is above the remaining monthly budget of this judge. Grading cannot start yet. Add budget for this product on the AI Products page or choose another judge.",
    ],
    noAttempts: [
      "Tidak ada percobaan yang perlu dikirim ke penilai LLM, jadi penilaian ini tidak memakai anggaran.",
      "No attempt needs to go to the LLM judge, so this grading does not use any budget.",
    ],
    rubricVersion: ["Versi rubrik", "Rubric version"],
    active: ["aktif", "active"],
    attempts: ["Jumlah percobaan", "Number of attempts"],
    cost: ["Perkiraan biaya", "Estimated cost"],
    remaining: ["Sisa anggaran bulanan penilai", "Remaining monthly judge budget"],
  }),
);

export function budgetShortText(locale: Locale = getLanguage()): string {
  return text(COPY, locale).budgetShort;
}

export function noAttemptsText(locale: Locale = getLanguage()): string {
  return text(COPY, locale).noAttempts;
}

export function toEstimateView(
  estimate: GradeEstimate,
  { activeVersion = false }: Readonly<{ activeVersion?: boolean }> = {},
  locale: Locale = getLanguage(),
): EstimateView {
  const words = text(COPY, locale);
  const version = versionText(estimate.rubric_version);
  return {
    rows: [
      { label: words.rubricVersion, value: activeVersion ? `${version} · ${words.active}` : version },
      { label: words.attempts, value: String(estimate.attempts_to_grade) },
      { label: words.cost, value: formatRupiah(estimate.estimated_cost_idr) },
      { label: words.remaining, value: formatRupiahDown(estimate.remaining_budget_idr) },
    ],
    budgetSufficient: estimate.budget_sufficient,
    hasAttempts: estimate.attempts_to_grade > 0,
  };
}

/**
 * Tombol mulai hanya hidup bila perkiraan sudah ada dan anggaran cukup. Selagi dimuat, gagal, atau
 * belum diminta (null), Admin belum tahu biayanya, jadi tombol tetap mati. Tanpa percobaan biayanya
 * nol dan anggaran cukup, jadi server yang memutuskan langkah berikutnya.
 */
export function canStartGrading(resource: AsyncResource<EstimateView | null>): boolean {
  return resource.status === "ready" && resource.data?.budgetSufficient === true;
}
