import type { AsyncResource } from "@/hooks/useAsyncResource";
import { ErrorState } from "@/components/ui/ErrorState";
import { budgetShortText, noAttemptsText, type EstimateView } from "@/lib/grading/gradeEstimate";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

/**
 * Tabel perkiraan biaya di dialog Nilai, Nilai ulang, dan Kirim untuk Dinilai (PBI-14 AC6).
 * Hanya menampilkan: isi baris dan aturan anggaran datang dari toEstimateView, dan keputusan
 * tombol mulai dari canStartGrading, jadi komponen ini tidak menghitung apa pun.
 */
const COPY = messages(
  both({
    loading: ["Memuat perkiraan biaya…", "Loading the cost estimate…"],
    table: ["Perkiraan biaya penilaian", "Grading cost estimate"],
  }),
);

export function GradeEstimateTable({
  estimate,
}: Readonly<{ estimate: AsyncResource<EstimateView | null> & { reload: () => void } }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  if (estimate.status === "loading") {
    return (
      <output className="mt-3 flex items-center gap-2 text-sm text-muted">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
        <span>{copy.loading}</span>
      </output>
    );
  }
  if (estimate.status === "error") {
    return <ErrorState message={estimate.message} onRetry={estimate.reload} className="mt-3" />;
  }
  if (estimate.data === null) return null;

  const { rows, budgetSufficient, hasAttempts } = estimate.data;
  return (
    <div className="mt-3 space-y-2">
      <table aria-label={copy.table} className="w-full text-left text-sm">
        <tbody className="divide-y divide-line-soft">
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="py-2 pr-3 font-normal text-muted">
                {row.label}
              </th>
              <td className="py-2 text-right break-words text-ink">{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!hasAttempts && <p className="text-sm text-muted">{noAttemptsText(locale)}</p>}
      {!budgetSufficient && (
        <p role="alert" className="rounded-control bg-warning-wash px-3 py-2 text-[13px] text-warning-ink">
          {budgetShortText(locale)}
        </p>
      )}
    </div>
  );
}
