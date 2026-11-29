"use client";

import { useId } from "react";

import { GradingResultsBody } from "@/components/grading/GradingResultsBody";
import { GradingHistoryList } from "@/components/rubrics/GradingHistoryList";
import { ErrorState } from "@/components/ui/ErrorState";
import type { AsyncResource } from "@/hooks/useAsyncResource";
import { useGradingRuns } from "@/hooks/useGradingRuns";
import { httpGradingGateway, type GradingGateway } from "@/lib/grading/gradingApi";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import type { Role } from "@/types";
import type { SessionGradingResponse } from "@/types/grading";

const COPY = messages(
  both({
    heading: ["Hasil penilaian", "Grading results"],
    history: ["Riwayat penilaian", "Grading history"],
  }),
);

type Results = AsyncResource<SessionGradingResponse | null> & { reload: () => void };

/**
 * Hasil penilaian di halaman detail sesi manual (SCRUM-397): ringkasan, rata-rata skor, skor per kasus
 * dan riwayat penilaian, dengan komponen yang sama seperti detail sesi otomatis. Hanya dibaca: tombol
 * Nilai sudah ada di header halaman. Bagian ini tidak tampil sebelum sesi dinilai, dan hasil yang
 * dimuat dari header dipakai ulang, jadi tidak ada permintaan kedua. Riwayat hanya untuk Admin karena
 * endpoint-nya Admin saja.
 */
export function ManualGradingResults({
  sessionId,
  role,
  results,
  gateway = httpGradingGateway,
}: Readonly<{ sessionId: string; role: Role | null; results: Results; gateway?: GradingGateway }>) {
  const copy = useText(COPY);
  const headingId = useId();
  if (results.status === "loading" || (results.status === "ready" && results.data === null)) return null;

  const admin = role === "admin";
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="text-base font-semibold text-slate-900">
        {copy.heading}
      </h2>
      <GradingResultsBody results={results} rubricHref={admin ? "/admin/rubrics" : undefined} />
      {admin && results.status === "ready" && (
        <GradingRunHistory sessionId={sessionId} latestRunId={results.data?.grading_run_id ?? null} gateway={gateway} />
      )}
    </section>
  );
}

function GradingRunHistory({
  sessionId,
  latestRunId,
  gateway,
}: Readonly<{ sessionId: string; latestRunId: string | null; gateway: GradingGateway }>) {
  const copy = useText(COPY);
  const runs = useGradingRuns(sessionId, gateway);
  if (runs.status === "loading") return null;
  if (runs.status === "error") return <ErrorState message={runs.message} onRetry={runs.reload} />;
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold text-slate-900">{copy.history}</h3>
      <GradingHistoryList runs={runs.data} selectedId={latestRunId} />
    </div>
  );
}
