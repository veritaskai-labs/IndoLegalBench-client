"use client";

import Link from "next/link";
import { useId } from "react";

import { GradedSessionList } from "@/components/grading/GradedSessionList";
import { buttonClasses, Icon, PageTitle } from "@/components/ui";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { useGradedSessions } from "@/hooks/useGradedSessions";
import { canSeeGradedSessions } from "@/lib/grading/gradingRules";
import type { IconName } from "@/lib/icons";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const COPY = messages(
  both({
    title: ["Laporan", "Reports"],
    intro: [
      "Bandingkan produk AI, buka laporan yang sudah terbit, dan pantau tren kualitas dari waktu ke waktu.",
      "Compare AI products, open the reports that are published, and follow the quality trend over time.",
    ],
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
 * Kontributor (PBI-14 AC8, PBI-24 AC10), karena server menolaknya untuk Developer AI. Tata letaknya mengikuti frame
 * Figma Laporan (SCRUM-392, PBI-25 AC16): subjudul, tiga kartu sejajar, lalu daftar hasil penilaian.
 */
export function ReportsOverview() {
  const copy = useText(COPY);
  const auth = useAuth();
  if (auth.status === "loading") return <LoadingState />;
  if (auth.status !== "authenticated") return null;

  return (
    <div className="space-y-8">
      <div>
        <PageTitle>{copy.title}</PageTitle>
        <p className="mt-2 text-sm text-muted">{copy.intro}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ReportCard icon="laporan" title={copy.comparisonTitle} body={copy.comparisonBody} href="/reports/comparisons" open={copy.comparisonOpen} />
        {/* Buka laporan terbit hitam (PBI-25 AC11); dua tombol lain berbingkai seperti di Figma. */}
        <ReportCard icon="centang" title={copy.publishedTitle} body={copy.publishedBody} href="/reports/published" open={copy.publishedOpen} primary />
        <ReportCard icon="tren" title={copy.trendTitle} body={copy.trendBody} href="/reports/trend" open={copy.trendOpen} />
      </div>
      {canSeeGradedSessions(auth.user.role) && <GradedSessionsSection />}
    </div>
  );
}

type CardProps = Readonly<{ icon: IconName; title: string; body: string; href: string; open: string; primary?: boolean }>;

/**
 * Satu kartu laporan: ikon, judul, penjelasan, dan tombol buka. Tiga kartu laporan memakai ini, jadi bentuknya
 * satu tempat. Laporan terbit untuk semua pengguna (PBI-17 AC9); tren untuk semua peran, filter jenis kasusnya
 * yang berbeda per peran (PBI-17 AC1, AC12).
 */
function ReportCard({ icon, title, body, href, open, primary = false }: CardProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-control border border-line bg-paper p-5">
      <span className="mb-4 flex size-9 items-center justify-center rounded-control bg-surface text-ink">
        <Icon name={icon} size={18} />
      </span>
      <h2 id={headingId} className="font-serif text-xl font-medium leading-7 text-ink">
        {title}
      </h2>
      <p className="mb-5 mt-1.5 text-sm text-muted">{body}</p>
      <div className="mt-auto">
        <Link href={href} className={buttonClasses({ variant: primary ? "primary" : "ghost" })}>
          {open}
        </Link>
      </div>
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
        <h2 id={headingId} className="font-serif text-[22px] font-medium leading-7 text-ink">
          {copy.gradedTitle}
        </h2>
        <p className="mt-1.5 text-sm text-muted">{copy.gradedBody}</p>
      </div>
      <GradedSessionList sessions={sessions} />
    </section>
  );
}
