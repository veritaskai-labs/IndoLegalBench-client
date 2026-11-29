"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ImportGuide } from "@/components/cases/import/ImportGuide";
import { JsonFieldsCallout } from "@/components/cases/import/JsonFieldsCallout";
import { SuiteCaseNav } from "@/components/cases/SuiteCaseNav";
import { ImportSummaryView } from "@/components/cases/import/ImportSummaryView";
import { ImportUploadForm } from "@/components/cases/import/ImportUploadForm";
import { TemplateDownloadButton } from "@/components/cases/import/TemplateDownloadButton";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { useAsyncResource } from "@/hooks/useAsyncResource";
import { useAuth } from "@/hooks/useAuth";
import { importGateway } from "@/lib/cases/importApi";
import { importErrorMessage } from "@/lib/cases/importErrors";
import { jsonListColumns } from "@/lib/cases/importGuide";
import { canImportCases } from "@/lib/cases/permissions";
import type { ImportSummary } from "@/types/caseImport";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const PAGE_PATH = "/cases/import";
const SECONDARY =
  "w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 sm:w-auto";

/**
 * Langkah 2 dan hasilnya. Ringkasan yang baru diterima dipakai langsung; ?batch=<id> di alamat membuat
 * ringkasan bisa dibuka lagi setelah halaman dimuat ulang (GET /case-imports/{batch_id}).
 */
const COPY = messages(
  both({
    another: ["Impor berkas lain", "Import another file"],
    back: ["Kembali ke formulir", "Back to the form"],
    loading: ["Memuat ringkasan impor…", "Loading the import summary…"],
    step1: ["Langkah 1: Unduh template", "Step 1: Download the template"],
    step2: ["Langkah 2: Unggah berkas", "Step 2: Upload the file"],
    emptyTitle: ["Belum ada berkas yang diimpor", "No file has been imported yet"],
    emptyBody: [
      "Ringkasan berhasil, gagal, dan dilewati muncul di sini setelah berkas diunggah.",
      "A summary of created, failed and skipped rows appears here once the file is uploaded.",
    ],
    title: ["Impor kasus dari CSV", "Import cases from CSV"],
    intro: [
      "Untuk migrasi awal kasus lama. Maks. 500 baris per berkas. Kasus masuk sebagai draf ke satu suite sementara, lalu dilengkapi dan diajukan review.",
      "For the first migration of old cases. At most 500 rows per file. Cases come in as drafts in one temporary suite, then are completed and submitted for review.",
    ],
    templateNote: [
      "Template berisi baris judul kolom saja. Isi kasus mulai baris kedua, satu kasus per baris.",
      "The template only holds the column header row. Fill in the cases from the second row, one case per row.",
    ],
  }),
);

function ImportWorkspace() {
  const copy = useText(COPY);
  const router = useRouter();
  const batchInAddress = useSearchParams().get("batch");
  const [imported, setImported] = useState<ImportSummary | null>(null);
  // Batch yang ditinggalkan lewat "Impor berkas lain" atau "Kembali": diabaikan walau alamat belum berganti.
  const [leftBatch, setLeftBatch] = useState<string | null>(null);
  const batchToRead = imported === null && batchInAddress !== leftBatch ? batchInAddress : null;

  const stored = useAsyncResource<ImportSummary | null>(
    batchToRead ?? "",
    () => (batchToRead === null ? Promise.resolve(null) : importGateway.readSummary(batchToRead)),
    importErrorMessage,
  );

  function showImported(summary: ImportSummary) {
    setImported(summary);
    router.replace(`${PAGE_PATH}?batch=${encodeURIComponent(summary.batch_id)}`, { scroll: false });
  }

  function backToForm() {
    setLeftBatch(batchInAddress);
    setImported(null);
    router.replace(PAGE_PATH, { scroll: false });
  }

  const summary = imported ?? (batchToRead !== null && stored.status === "ready" ? stored.data : null);

  if (summary !== null) {
    return (
      <div className="space-y-3">
        <ImportSummaryView key={summary.batch_id} summary={summary} />
        <button type="button" className={SECONDARY} onClick={backToForm}>
          {copy.another}
        </button>
      </div>
    );
  }

  if (batchToRead !== null) {
    if (stored.status === "error") {
      return (
        <div className="space-y-3">
          <ErrorState variant="card" message={stored.message} onRetry={stored.reload} />
          <button type="button" className={SECONDARY} onClick={backToForm}>
            {copy.back}
          </button>
        </div>
      );
    }
    return <LoadingState label={copy.loading} />;
  }

  return (
    <div className="space-y-4">
      <section aria-labelledby="langkah-unggah" className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <h2 id="langkah-unggah" className="text-base font-semibold text-slate-900">
          {copy.step2}
        </h2>
        <ImportUploadForm gateway={importGateway} onImported={showImported} />
      </section>
      <EmptyState
        title={copy.emptyTitle}
        description={copy.emptyBody}
      />
    </div>
  );
}

/**
 * Halaman impor kasus dari CSV (PBI-4 SCRUM-340, D7). Hanya Kontributor dan Admin (D9); peran lain dialihkan ke
 * /forbidden. Ini hanya tampilan: server tetap menjawab 403 untuk peran lain.
 */
export default function CaseImportPage() {
  const copy = useText(COPY);
  const auth = useAuth();
  const router = useRouter();
  const isAuthenticated = auth.status === "authenticated";
  const allowed = canImportCases(isAuthenticated ? auth.user.role : null);

  useEffect(() => {
    if (isAuthenticated && !allowed) router.replace("/forbidden");
  }, [isAuthenticated, allowed, router]);

  if (!isAuthenticated) return <LoadingState />;
  if (!allowed) return null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-4xl leading-10 text-ink">{copy.title}</h1>
        <p className="mt-2 text-sm text-muted">
          {copy.intro}
        </p>
      </header>

      <SuiteCaseNav current="/cases/import" />

      <section aria-labelledby="langkah-template" className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <h2 id="langkah-template" className="text-base font-semibold text-slate-900">
          {copy.step1}
        </h2>
        <p className="text-sm text-slate-600">
          {copy.templateNote}
        </p>
        <TemplateDownloadButton gateway={importGateway} />
      </section>

      <JsonFieldsCallout columns={jsonListColumns()} />

      <ImportGuide />

      {/* useSearchParams butuh Suspense supaya halaman tetap bisa di-prerender saat build. */}
      <Suspense fallback={<LoadingState />}>
        <ImportWorkspace />
      </Suspense>
    </div>
  );
}
