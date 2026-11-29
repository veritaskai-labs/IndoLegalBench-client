"use client";

import Link from "next/link";
import { useId } from "react";

import { GradedSessionList } from "@/components/grading/GradedSessionList";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { useGradedSessions } from "@/hooks/useGradedSessions";
import { canSeeGradedSessions } from "@/lib/grading/gradingRules";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import { PageTitle } from "@/components/ui/PageTitle";

const COPY = messages(
  both({
    title: ["Laporan", "Reports"],
    comparisonTitle: ["Laporan perbandingan", "Comparison reports"],
    comparisonBody: [
      "Laporan tersimpan yang membandingkan beberapa produk dari hasil beku, lengkap dengan PDF-nya.",
      "Saved reports that compare several products from frozen results, with their PDF.",
    ],
    comparisonOpen: ["Buka laporan perbandingan", "Open comparison reports"],
    publishedTitle: ["Laporan terbit", "Published reports"],
    publishedBody: [
      "Laporan perbandingan yang sudah diterbitkan Admin, versi yang sedang berlaku.",
      "Comparison reports an Admin has published, the version that is in force.",
    ],
    publishedOpen: ["Buka laporan terbit", "Open published reports"],
    trendTitle: ["Tren kualitas produk", "Product quality trend"],
    trendBody: [
      "Perkembangan skor satu produk AI dari bulan ke bulan, lengkap dengan PDF-nya.",
      "How the score of one AI product develops from month to month, with its PDF.",
    ],
    trendOpen: ["Buka tren kualitas", "Open the quality trend"],
    gradedTitle: ["Hasil penilaian sesi", "Session grading results"],
    gradedBody: [
      "Satu baris per penilaian dari sesi yang sudah selesai, lengkap dengan LLM judge dan versi rubriknya. Pilih satu untuk melihat skornya.",
      "One row per grading of a finished session, with the LLM judge and the rubric version. Choose one to see its scores.",
    ],
  }),
);

/**
 * Semua peran membuka laporan perbandingan (PBI-15, D9). Hasil penilaian sesi hanya untuk Admin, Viewer, dan
 * Kontributor (PBI-14 AC8, PBI-24 AC10), karena server menolaknya untuk Developer AI.
 */
export function ReportsOverview() {
  const copy = useText(COPY);
  const auth = useAuth();
  if (auth.status === "loading") return <LoadingState />;
  if (auth.status !== "authenticated") return null;

  return (
    <div className="space-y-6">
      <PageTitle>{copy.title}</PageTitle>
      <ComparisonReportsSection />
      <PublishedReportsSection />
      <TrendSection />
      {canSeeGradedSessions(auth.user.role) && <GradedSessionsSection />}
    </div>
  );
}

function ComparisonReportsSection() {
  const copy = useText(COPY);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div>
        <h2 id={headingId} className="text-base font-semibold text-slate-900">
          {copy.comparisonTitle}
        </h2>
        <p className="text-sm text-slate-600">{copy.comparisonBody}</p>
      </div>
      <Link
        href="/reports/comparisons"
        className="inline-block rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
      >
        {copy.comparisonOpen}
      </Link>
    </section>
  );
}

/** Laporan terbit untuk semua pengguna yang login (PBI-17 AC9). */
function PublishedReportsSection() {
  const copy = useText(COPY);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div>
        <h2 id={headingId} className="text-base font-semibold text-slate-900">
          {copy.publishedTitle}
        </h2>
        <p className="text-sm text-slate-600">{copy.publishedBody}</p>
      </div>
      <Link
        href="/reports/published"
        className="inline-block rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
      >
        {copy.publishedOpen}
      </Link>
    </section>
  );
}

/** Semua peran membuka tren; filter jenis kasus di halamannya yang berbeda per peran (PBI-17 AC1, AC12). */
function TrendSection() {
  const copy = useText(COPY);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div>
        <h2 id={headingId} className="text-base font-semibold text-slate-900">
          {copy.trendTitle}
        </h2>
        <p className="text-sm text-slate-600">{copy.trendBody}</p>
      </div>
      <Link
        href="/reports/trend"
        className="inline-block rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
      >
        {copy.trendOpen}
      </Link>
    </section>
  );
}

/** Komponen terpisah supaya hook-nya hanya berjalan, dan request hanya terkirim, untuk peran yang boleh. */
function GradedSessionsSection() {
  const copy = useText(COPY);
  const headingId = useId();
  const sessions = useGradedSessions();

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div>
        <h2 id={headingId} className="text-base font-semibold text-slate-900">
          {copy.gradedTitle}
        </h2>
        <p className="text-sm text-slate-600">{copy.gradedBody}</p>
      </div>
      <GradedSessionList sessions={sessions} />
    </section>
  );
}
