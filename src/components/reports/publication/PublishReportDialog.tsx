"use client";

import { useId, useState } from "react";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { type AsyncResource, useAsyncResource } from "@/hooks/useAsyncResource";
import { both, messages, type Locale } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { httpPublicationGateway, type PublicationGateway } from "@/lib/reports/publicationApi";
import { publishErrorMessage, replaceCandidateLabel, replaceCandidatesErrorMessage } from "@/lib/reports/publicationRules";
import type { PublicationRead, ReplaceCandidate, ReplaceCandidates } from "@/types/reports";

type Mode = "new" | "replace";

const COPY = messages(
  both({
    title: ["Terbitkan laporan?", "Publish report?"],
    confirm: ["Terbitkan", "Publish"],
    busy: ["Menerbitkan…", "Publishing…"],
    summary: [
      "” akan muncul di daftar Laporan terbit dan bisa dibuka semua pengguna yang login. Tidak ada tautan publik, jadwal, atau notifikasi.",
      "” will appear in the Published reports list and can be opened by every signed-in user. There is no public link, schedule, or notification.",
    ],
    how: ["Cara terbit", "How to publish"],
    asNew: ["Terbitkan sebagai laporan baru", "Publish as a new report"],
    replaceCurrent: ["Ganti versi yang sedang terbit", "Replace the version that is published"],
    loadingVersions: [
      "Memuat versi terbit dengan produk yang sama…",
      "Loading published versions with the same products…",
    ],
    noneToReplace: [
      "Belum ada laporan terbit yang membandingkan produk yang sama.",
      "No published report compares the same products yet.",
    ],
    oldStays: [
      "Versi lama tetap tersimpan dan masih bisa dibuka, tetapi tidak lagi ada di daftar terbit.",
      "The old version stays saved and can still be opened, but is no longer in the published list.",
    ],
    versionToReplace: ["Versi yang diganti", "Version to replace"],
    chooseVersion: ["Pilih versi…", "Choose a version…"],
  }),
);

/** Kenapa opsi Ganti versi belum bisa dipilih; null berarti bisa dipilih (SCRUM-373). */
function replaceBlockedReason(replaceable: AsyncResource<ReplaceCandidates>, locale: Locale): string | null {
  const copy = COPY[locale];
  if (replaceable.status === "loading") return copy.loadingVersions;
  if (replaceable.status === "error") return replaceable.message;
  if (replaceable.data.items.length === 0) return copy.noneToReplace;
  return null;
}

/**
 * Konfirmasi Terbitkan (PBI-17 AC9). Admin memilih menerbitkan sebagai laporan baru, atau mengganti satu versi
 * yang sedang terbit; versi lama tetap tersimpan (server menandainya superseded). Penerbitan hanya menaruh laporan
 * di daftar Laporan terbit untuk pengguna yang login: tanpa tautan publik, jadwal, atau notifikasi.
 *
 * SCRUM-373 (feedback UAT sprint 4): versi yang bisa diganti hanya yang membandingkan produk yang sama, supaya
 * laporan A vs B tidak menggantikan laporan C vs D. Daftarnya dimuat saat dialog dibuka, karena opsi Ganti versi
 * harus nonaktif beserta alasannya bila tidak ada kandidat.
 */
export function PublishReportDialog({
  report,
  gateway = httpPublicationGateway,
  onPublished,
  onClose,
}: Readonly<{
  report: { id: string; title: string };
  gateway?: PublicationGateway;
  onPublished: (publication: PublicationRead) => void;
  onClose: (afterError: boolean) => void;
}>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const [mode, setMode] = useState<Mode>("new");
  const [replaced, setReplaced] = useState("");
  const name = useId();
  const reasonId = useId();
  const replaceable = useAsyncResource<ReplaceCandidates>(
    `replace-candidates|${report.id}`,
    () => gateway.replaceCandidates(report.id),
    () => replaceCandidatesErrorMessage(),
  );
  const blocked = replaceBlockedReason(replaceable, locale);

  return (
    <ConfirmDialog
      title={copy.title}
      confirmLabel={copy.confirm}
      busyLabel={copy.busy}
      confirmDisabled={mode === "replace" && replaced === ""}
      onConfirm={() => gateway.publish(report.id, mode === "replace" ? replaced : undefined)}
      errorMessage={publishErrorMessage}
      onDone={onPublished}
      onClose={onClose}
    >
      <p className="mt-2 text-sm text-slate-600">
        “{report.title}
        {copy.summary}
      </p>
      <fieldset className="mt-4 space-y-2 text-sm text-slate-900">
        <legend className="font-medium">{copy.how}</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name={name} checked={mode === "new"} onChange={() => setMode("new")} />
          <span>{copy.asNew}</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={name}
            checked={mode === "replace"}
            disabled={blocked !== null}
            aria-describedby={blocked === null ? undefined : reasonId}
            onChange={() => setMode("replace")}
          />
          <span className={blocked === null ? undefined : "text-slate-500"}>{copy.replaceCurrent}</span>
        </label>
        {blocked !== null && (
          <div id={reasonId} className="ml-6">
            {replaceable.status === "error" ? (
              <ErrorState message={blocked} onRetry={replaceable.reload} />
            ) : (
              <p className="text-slate-600">{blocked}</p>
            )}
          </div>
        )}
      </fieldset>
      {mode === "replace" && replaceable.status === "ready" && (
        <ReplaceChoice candidates={replaceable.data.items} value={replaced} onChange={setReplaced} />
      )}
    </ConfirmDialog>
  );
}

/**
 * Pilihan versi terbit; server sudah menyaringnya ke produk yang sama (SCRUM-371, mode replace_published), dan
 * publication_id tiap pilihan dikirim sebagai supersedes_id.
 */
function ReplaceChoice({
  candidates,
  value,
  onChange,
}: Readonly<{ candidates: ReplaceCandidate[]; value: string; onChange: (publicationId: string) => void }>) {
  const selectId = useId();
  const copy = useText(COPY);

  return (
    <div className="mt-3 text-sm">
      <p className="text-slate-600">{copy.oldStays}</p>
      <label htmlFor={selectId} className="mt-2 block font-medium text-slate-900">
        {copy.versionToReplace}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
      >
        <option value="">{copy.chooseVersion}</option>
        {candidates.map((candidate) => (
          <option key={candidate.report_id} value={candidate.publication_id ?? ""}>
            {replaceCandidateLabel(candidate)}
          </option>
        ))}
      </select>
    </div>
  );
}
