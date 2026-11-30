"use client";

import { useLanguage } from "@/i18n/useLanguage";
import { useParams } from "next/navigation";

import { GradedResultsGuard } from "@/components/grading/GradedResultsGuard";
import { GradingResultsBody } from "@/components/grading/GradingResultsBody";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { useSessionResults } from "@/hooks/useSessionResults";
import { decodeRouteParam } from "@/lib/routeParams";
import { nonBlankText } from "@/lib/text";
import { PageTitle } from "@/components/ui/PageTitle";

const GENERAL_TITLE = "Hasil penilaian sesi";

/**
 * Hasil penilaian satu sesi untuk Viewer di menu Laporan (PBI-14 AC8, keputusan PO): hanya baca,
 * tanpa tombol Nilai, dan tanpa data eksekusi seperti biaya atau progres. Eksekusi tetap khusus
 * Admin dan Developer AI. Server yang menyaring: sesi yang belum berakhir dijawab 403.
 * Viewer murni tidak boleh membukanya (SCRUM-227): GradedResultsGuard mengarahkannya ke /reports.
 * Nama sesi dan produk datang bersama hasilnya (server#114); tanpa keduanya, judul umum dipakai.
 */
export default function SessionResultsReportPage() {
  return (
    <GradedResultsGuard>
      <SessionResults />
    </GradedResultsGuard>
  );
}

/** Komponen terpisah supaya hook fetch hanya berjalan setelah pagar peran meloloskan. */
function SessionResults() {
  useLanguage();
  const sessionId = decodeRouteParam(useParams<{ id: string }>().id);
  const results = useSessionResults(sessionId);

  const graded = results.status === "ready" ? results.data : null;
  const title = nonBlankText(graded?.session_label) ?? GENERAL_TITLE;
  const productName = nonBlankText(graded?.product_name);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[{ label: "Laporan", href: "/reports" }, { label: results.status === "loading" ? null : title }]}
      />
      <div>
        <PageTitle>{title}</PageTitle>
        {productName && <p className="text-sm text-slate-600">Produk: {productName}</p>}
      </div>
      <GradingResultsBody results={results} />
    </div>
  );
}
