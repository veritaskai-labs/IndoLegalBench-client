"use client";

import { useState } from "react";

import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import type { AsyncResource } from "@/hooks/useAsyncResource";
import { useGradingRuns } from "@/hooks/useGradingRuns";
import type { JudgeOptionsApi } from "@/hooks/useJudgeOptions";
import { useRubricVersions } from "@/hooks/useRubricVersions";
import { httpGradingGateway, type GradingGateway } from "@/lib/grading/gradingApi";
import { regradeAvailability, regradeUnavailableText, type RegradeUnavailableReason } from "@/lib/rubrics/regradeRules";
import { httpRubricsGateway, type RubricsGateway } from "@/lib/rubrics/rubricsApi";
import type { Role } from "@/types";
import type { GradingRunQueued, SessionGradingResponse } from "@/types/grading";
import type { SessionDetail } from "@/types/measurement";
import { GradingHistoryList } from "./GradingHistoryList";
import { RegradeDialog } from "./RegradeDialog";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

type RegradeSession = Pick<SessionDetail, "id" | "status" | "archived_at">;

type Props = Readonly<{
  session: RegradeSession;
  role: Role | null;
  /** Hasil terbaru sesi ini; null bila sesi belum pernah dinilai. */
  latest: SessionGradingResponse | null;
  gradingGateway?: GradingGateway;
  rubricsGateway?: RubricsGateway;
  judgeApi?: JudgeOptionsApi;
  /** Run yang skornya sedang tampil; null berarti hasil terbaru. */
  selectedRunId?: string | null;
  /** Admin membuka satu run dari riwayat (K-17/K-18). */
  onSelectRun?: (runId: string) => void;
  /** Hasil di halaman perlu dimuat ulang: dialog ditutup karena error. */
  onChanged: () => void;
  /** Ada run yang antre atau berjalan di latar belakang: tombol dimatikan dengan alasannya (K-13). */
  gradingActive?: boolean;
  /** Server membalas 202: halaman mengikuti progres run ini dan memuat ulang hasil saat selesai. */
  onQueued?: (queued: GradingRunQueued) => void;
}>;

/**
 * Nilai ulang dengan versi rubrik dan LLM judge pilihan, plus riwayat penilaian, di halaman detail
 * sesi (PBI-14 AC7, K-17/K-18). Hanya Admin: data dimuat di komponen dalam, supaya peran lain tidak
 * memanggil GET /admin/rubrics yang menjawab 403 dan mengalihkan mereka ke /forbidden. Kapan tombol
 * boleh aktif ditentukan regradeAvailability.
 */
export function RegradeSection(props: Props) {
  if (props.role !== "admin") return null;
  return <AdminRegrade {...props} />;
}

/** Pesan dari sumber data pertama yang gagal dimuat, atau null kalau semuanya baik-baik saja. */
const COPY = messages(
  both({
    regrade: ["Nilai ulang", "Re-grade"],
    history: ["Riwayat penilaian", "Grading history"],
    queued: ["Penilaian ulang berjalan di latar belakang.", "The re-grade is running in the background."],
  }),
);

function firstError(...resources: AsyncResource<unknown>[]): string | null {
  for (const resource of resources) {
    if (resource.status === "error") return resource.message;
  }
  return null;
}

function AdminRegrade({
  session,
  role,
  latest,
  gradingGateway = httpGradingGateway,
  rubricsGateway = httpRubricsGateway,
  judgeApi,
  selectedRunId = null,
  onSelectRun,
  onChanged,
  gradingActive = false,
  onQueued,
}: Props) {
  const locale = useLocale();
  const copy = COPY[locale];
  const { showToast } = useToast();
  const versions = useRubricVersions(rubricsGateway);
  const runs = useGradingRuns(session.id, gradingGateway);
  const [open, setOpen] = useState(false);

  const failureMessage = firstError(versions, runs);
  if (failureMessage !== null) {
    return (
      <ErrorState
        message={failureMessage}
        onRetry={() => {
          versions.reload();
          runs.reload();
        }}
      />
    );
  }
  // Tidak menampilkan apa pun saat memuat, supaya tombol tidak berkedip hidup lalu mati.
  if (versions.status !== "ready" || runs.status !== "ready") return null;

  const availability = regradeAvailability({ role, session, versions: versions.data, latest, gradingActive });
  // not_admin tidak mungkin di sini: komponen luar sudah menyaring peran.
  const reason = availability.available ? null : (availability.reason as Exclude<RegradeUnavailableReason, "not_admin">);

  return (
    <section aria-label={copy.regrade} className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!availability.available}
        className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 disabled:opacity-50"
      >
        {copy.regrade}
      </button>
      {reason !== null && <p className="text-sm text-slate-500">{regradeUnavailableText(reason, locale)}</p>}
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-slate-900">{copy.history}</h3>
        <GradingHistoryList runs={runs.data} selectedId={selectedRunId ?? latest?.grading_run_id ?? null} onSelect={onSelectRun} />
      </div>
      {open && availability.available && (
        <RegradeDialog
          session={session}
          versions={versions.data}
          defaultVersion={availability.version}
          defaultJudgeId={latest?.judge?.judge_provider_id ?? ""}
          gateway={gradingGateway}
          judgeApi={judgeApi}
          onQueued={(queued) => {
            setOpen(false);
            onQueued?.(queued);
            showToast(copy.queued);
          }}
          onClose={(afterError) => {
            setOpen(false);
            // Setelah penolakan, hasil yang tampil mungkin sudah tidak sama dengan server.
            if (afterError) {
              runs.reload();
              onChanged();
            }
          }}
        />
      )}
    </section>
  );
}
