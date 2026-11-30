"use client";

import { useLanguage } from "@/i18n/useLanguage";
import { useParams } from "next/navigation";

import { GradedResultsGuard } from "@/components/grading/GradedResultsGuard";
import { GradingResultsBody } from "@/components/grading/GradingResultsBody";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { useSessionRun } from "@/hooks/useSessionRun";
import { decodeRouteParam } from "@/lib/routeParams";
import { nonBlankText } from "@/lib/text";
import { PageTitle } from "@/components/ui/PageTitle";

const GENERAL_TITLE = "Hasil penilaian";

/**
 * Hasil satu grading run yang dibuka dari baris Laporan (PBI-22 AC9, K-21), hanya baca. Run bisa
 * yang lama atau dari judge lain; LLM judge-nya tampil di ringkasan GradingResultsBody (K-11), sama
 * seperti di halaman hasil lain. Server yang menyaring peran dan menyamarkan soal serta jawaban
 * mentah untuk Viewer dan Kontributor. Viewer murni tidak boleh membukanya (SCRUM-227): GradedResultsGuard
 * mengarahkannya ke /reports; sesi yang masih berjalan hanya untuk Admin.
 */
export default function ReportRunPage() {
  return (
    <GradedResultsGuard>
      <ReportRun />
    </GradedResultsGuard>
  );
}

/** Komponen terpisah supaya hook fetch hanya berjalan setelah pagar peran meloloskan. */
function ReportRun() {
  useLanguage();
  const routeParams = useParams<{ id: string; runId: string }>();
  const run = useSessionRun(decodeRouteParam(routeParams.id), decodeRouteParam(routeParams.runId));

  const graded = run.status === "ready" ? run.data : null;
  const title = nonBlankText(graded?.session_label) ?? GENERAL_TITLE;
  const productName = nonBlankText(graded?.product_name);

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: "Laporan", href: "/reports" }, { label: run.status === "loading" ? null : title }]} />
      <div>
        <PageTitle>{title}</PageTitle>
        {productName && <p className="text-sm text-slate-600">Produk: {productName}</p>}
      </div>
      <GradingResultsBody results={run} />
    </div>
  );
}
