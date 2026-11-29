import { ErrorState } from "@/components/ui/ErrorState";
import type { GradingProgressResource } from "@/hooks/useGradingProgress";
import { canRetryGrading, gradingFailureMessage, isGradingActive } from "@/lib/grading/gradingRules";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

const BAR =
  "h-2 w-full appearance-none overflow-hidden rounded-full bg-slate-100 [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-indigo-600 [&::-moz-progress-bar]:bg-indigo-600";

/**
 * Progres penilaian di latar belakang (K-13, SCRUM-285): antre, berjalan "X dari N percobaan", atau
 * alasan gagal. Tidak menampilkan apa pun saat memuat, sebelum dinilai, atau setelah selesai: hasil
 * penilaian sudah tampil di tempatnya sendiri. Dipakai halaman sesi otomatis dan manual.
 *
 * Run yang gagal membawa tombol "Coba Nilai Ulang" (K-19, SCRUM-290) bila pemanggil memberi onRetry:
 * pemanggil yang tidak boleh menilai (bukan Admin, sesi diarsipkan) tidak memberinya. Tombol hilang
 * sendiri begitu run baru antre karena tampilan beralih ke progres.
 */
const COPY = messages(
  both({
    running: ["Penilaian berjalan", "Grading is running"],
    background: ["Penilaian berjalan di latar belakang", "Grading is running in the background"],
    progress: ["Progres penilaian", "Grading progress"],
    graded: ["{graded} dari {total} percobaan dinilai ({percent}%)", "{graded} of {total} attempts graded ({percent}%)"],
    waiting: ["Menunggu giliran penilaian", "Waiting for its turn to be graded"],
    counts: [" · {graded} dari {total} percobaan ({percent}%)", " · {graded} of {total} attempts ({percent}%)"],
    lastFailed: ["Penilaian terakhir gagal.", "The last grading failed."],
    retry: ["Coba Nilai Ulang", "Retry grading"],
  }),
);

export function GradingProgressBar({
  progress,
  onRetry,
}: Readonly<{ progress: GradingProgressResource; onRetry?: () => void }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  if (progress.status === "error") return <ErrorState message={progress.message} onRetry={progress.reload} />;
  if (progress.status === "loading") return null;

  const data = progress.data;
  if (progress.active) {
    // Baru dibalas 202: bacaan terakhir masih run lama, jadi run baru ditampilkan sebagai antre.
    const current = isGradingActive(data) ? data : null;
    const percent = current?.percent ?? 0;
    const graded = current?.attempts_graded ?? 0;
    const numbers = { graded, total: current?.attempts_total ?? 0, percent };
    const counts = current === null ? "" : fill(copy.counts, numbers);
    return (
      <section aria-label={copy.running} className="space-y-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3">
        <p className="text-sm font-medium text-indigo-900">{copy.background}</p>
        <progress value={percent} max={100} aria-label={copy.progress} className={BAR} />
        <p className="text-sm text-indigo-900">
          {current?.status === "running"
            ? fill(copy.graded, numbers)
            : `${copy.waiting}${counts}`}
        </p>
      </section>
    );
  }

  if (data?.status === "failed") {
    return (
      <div
        role="alert"
        className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
      >
        <p>{copy.lastFailed} {gradingFailureMessage(data.error_code, locale)}</p>
        {onRetry && canRetryGrading(data.error_code) && (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 self-start rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 sm:self-auto"
          >
            {copy.retry}
          </button>
        )}
      </div>
    );
  }
  return null;
}
