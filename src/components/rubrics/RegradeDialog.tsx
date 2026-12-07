"use client";

import { useId, useState } from "react";

import { GradeEstimateTable } from "@/components/grading/GradeEstimateTable";
import { JudgeProviderSelect } from "@/components/providers/JudgeProviderSelect";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useGradeEstimate } from "@/hooks/useGradeEstimate";
import type { JudgeOptionsApi } from "@/hooks/useJudgeOptions";
import { canStartGrading } from "@/lib/grading/gradeEstimate";
import { httpGradingGateway, type GradingGateway } from "@/lib/grading/gradingApi";
import { gradeErrorMessage } from "@/lib/grading/gradingRules";
import { versionLabel } from "@/lib/rubrics/rubricVersion";
import type { GradingRunQueued } from "@/types/grading";
import type { RubricVersionSummary } from "@/types/rubric";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const BOX = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

/**
 * Nilai ulang (PBI-14 AC7, K-17/K-18): Admin memilih versi rubrik dan LLM judge. Jawaban sama bisa
 * dinilai judge lain; hasil lama tetap tersimpan dengan rubrik dan judge-nya sendiri. Perkiraan biaya
 * dimuat ulang setiap judge atau versi diganti, dan tombol baru hidup bila anggaran cukup. Pending,
 * kunci tombol, dan pesan error datang dari ConfirmDialog; gateway dan daftar judge disuntikkan.
 * Nilai ulang hanya mengantre run (K-13, SCRUM-285): server membalas 202 dan halaman mengikuti progresnya.
 */
const COPY = messages(
  both({
    title: ["Nilai ulang sesi ini?", "Re-grade this session?"],
    confirm: ["Nilai ulang", "Re-grade"],
    busy: ["Mengirim…", "Sending…"],
    rubric: ["Versi rubrik", "Rubric version"],
    version: ["Versi {n}", "Version {n}"],
    note: [
      "Hasil lama tetap tersimpan dengan rubrik dan penilainya sendiri. Hasil baru ditandai Terbaru.",
      "Old results stay saved with their own rubric and judge. The new result is marked Latest.",
    ],
  }),
);

export function RegradeDialog({
  session,
  versions,
  defaultVersion,
  defaultJudgeId,
  gateway = httpGradingGateway,
  judgeApi,
  onQueued,
  onClose,
}: Readonly<{
  session: { id: string };
  versions: RubricVersionSummary[];
  /** Versi terbaru dari regradeAvailability. */
  defaultVersion: RubricVersionSummary;
  /** Judge hasil terbaru; kosong bila run itu belum mencatat judge. */
  defaultJudgeId: string;
  gateway?: GradingGateway;
  judgeApi?: JudgeOptionsApi;
  onQueued: (queued: GradingRunQueued) => void;
  onClose: (afterError: boolean) => void;
}>) {
  const copy = useText(COPY);
  const versionId = useId();
  const [version, setVersion] = useState(versionLabel(defaultVersion.version_no));
  const [judgeId, setJudgeId] = useState(defaultJudgeId);
  const newestFirst = [...versions].sort((a, b) => b.version_no - a.version_no);
  // Tanpa judge belum ada yang diperkirakan: perkiraan untuk judge sesi yang lama akan menyesatkan.
  const estimate = useGradeEstimate(
    session.id,
    judgeId === "" ? null : { rubricVersion: version, judgeProviderId: judgeId },
    gateway,
  );

  return (
    <ConfirmDialog
      title={copy.title}
      confirmLabel={copy.confirm}
      busyLabel={copy.busy}
      confirmDisabled={judgeId === "" || !canStartGrading(estimate)}
      onConfirm={() => gateway.enqueue(session.id, { rubricVersion: version, judgeProviderId: judgeId })}
      errorMessage={gradeErrorMessage}
      onDone={onQueued}
      onClose={onClose}
    >
      <div className="mt-3 space-y-3">
        <div>
          <label htmlFor={versionId} className="block text-sm font-medium text-slate-700">
            {copy.rubric}
          </label>
          <select id={versionId} value={version} onChange={(event) => setVersion(event.target.value)} className={BOX}>
            {newestFirst.map((item) => (
              <option key={item.id} value={versionLabel(item.version_no)}>
                {fill(copy.version, { n: item.version_no })}
              </option>
            ))}
          </select>
        </div>
        <JudgeProviderSelect value={judgeId} onChange={setJudgeId} api={judgeApi} />
        <GradeEstimateTable estimate={estimate} />
        <p className="text-sm text-slate-600">
          {copy.note}
        </p>
      </div>
    </ConfirmDialog>
  );
}
