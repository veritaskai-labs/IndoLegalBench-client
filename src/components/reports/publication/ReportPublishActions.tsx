"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { httpPublicationGateway, type PublicationGateway } from "@/lib/reports/publicationApi";
import { canPublish, devScoresMessage, publishState } from "@/lib/reports/publicationRules";
import type { PublicationRead, ReportSummary } from "@/types/reports";

import { PublishReportDialog } from "./PublishReportDialog";
import { ReplaceVersionDialog } from "./ReplaceVersionDialog";

const PRIMARY =
  "rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50";
// Jalan ke daftar laporan terbit adalah tombol hitam, bukan teks ungu (SCRUM-392, PBI-25 AC11).
const LINK = buttonClasses({ variant: "primary", size: "sm" });

const COPY = messages(
  both({
    publish: ["Terbitkan", "Publish"],
    replace: ["Ganti versi", "Replace version"],
    seeList: ["Lihat daftar laporan terbit", "See the published reports"],
    superseded: [
      "Laporan ini sudah digantikan versi yang lebih baru. Versi ini tetap tersimpan.",
      "This report has been replaced by a newer version. This version stays saved.",
    ],
  }),
);

type Report = Pick<ReportSummary, "id" | "title" | "status" | "has_dev_scores" | "score_scope">;

/**
 * Bagian penerbitan di halaman satu laporan (PBI-17 SCRUM-335). Tombol Terbitkan hanya untuk Admin (AC9);
 * laporan dengan skor dev tidak bisa diterbitkan dan alasannya tampil sebelum diklik (AC12). Versi yang sudah
 * digantikan tetap bisa dibuka semua peran dan ditandai jelas. Di laporan yang sedang terbit, Admin mendapat tombol
 * Ganti versi. onChanged meminta halaman memuat ulang laporan; setelah terbit atau ganti versi, versi barunya ikut
 * diserahkan supaya halaman yang menampilkannya (bagian ini hilang sebentar saat laporan dimuat ulang).
 */
export function ReportPublishActions({
  report,
  gateway = httpPublicationGateway,
  onChanged,
}: Readonly<{
  report: Report;
  gateway?: PublicationGateway;
  onChanged: (publication?: PublicationRead) => void;
}>) {
  const auth = useAuth();
  const locale = useLocale();
  const copy = useText(COPY);
  const reasonId = useId();
  const [open, setOpen] = useState(false);
  const [replacing, setReplacing] = useState(false);

  if (auth.status !== "authenticated") return null;
  const admin = canPublish(auth.user.role);
  const state = publishState(report);

  if (state === "superseded") {
    return (
      <div role="note" className="w-full rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        {copy.superseded}{" "}
        <Link href="/reports/published" className={LINK}>
          {copy.seeList}
        </Link>
      </div>
    );
  }

  if (state === "already_published") {
    return (
      <div className="space-y-1 text-sm">
        <Link href="/reports/published" className={LINK}>
          {copy.seeList}
        </Link>
        {admin && (
          <div>
            <button type="button" className={SECONDARY} onClick={() => setReplacing(true)}>
              {copy.replace}
            </button>
          </div>
        )}
        {replacing && (
          <ReplaceVersionDialog
            report={report}
            gateway={gateway}
            onReplaced={(publication) => {
              setReplacing(false);
              onChanged(publication);
            }}
            onClose={(afterError) => {
              setReplacing(false);
              if (afterError) onChanged();
            }}
          />
        )}
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="space-y-1">
      <button
        type="button"
        className={PRIMARY}
        disabled={state === "dev_scores"}
        aria-describedby={state === "dev_scores" ? reasonId : undefined}
        onClick={() => setOpen(true)}
      >
        {copy.publish}
      </button>
      {state === "dev_scores" && (
        <p id={reasonId} className="text-sm text-slate-600">
          {devScoresMessage(locale)}
        </p>
      )}
      {open && (
        <PublishReportDialog
          report={report}
          gateway={gateway}
          onPublished={(publication) => {
            setOpen(false);
            onChanged(publication);
          }}
          onClose={(afterError) => {
            setOpen(false);
            if (afterError) onChanged();
          }}
        />
      )}
    </div>
  );
}
