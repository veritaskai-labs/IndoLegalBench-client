"use client";

import Link from "next/link";
import { useState } from "react";
import { caseEditPath } from "@/lib/cases/casePaths";
import {
  filterLabel,
  importFilters,
  statusLabel,
  defaultFilter,
  emptyFilterMessage,
  filterCount,
  hasCreatedCases,
  rowsForFilter,
  type ImportFilter,
} from "@/lib/cases/importSummary";
import { formatWib } from "@/lib/datetime/formatWib";
import type { ImportRow, ImportRowStatus, ImportSummary } from "@/types/caseImport";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

const COPY = messages(
  both({
    read: ["Dibaca", "Read"],
    created: ["Berhasil", "Created"],
    failed: ["Gagal", "Failed"],
    skipped: ["Dilewati", "Skipped"],
    heading: ["Ringkasan impor", "Import summary"],
    file: ["Berkas", "File"],
    time: ["Waktu", "Time"],
    suite: ["Suite sementara", "Temporary suite"],
    noCases: [
      "Tidak ada kasus yang masuk; suite sementara diarsipkan.",
      "No case came in; the temporary suite is archived.",
    ],
    counts: ["Jumlah baris", "Number of rows"],
    draftNote: [
      "Kasus yang berhasil masuk berstatus draf. Lengkapi field yang kosong, pilih tag dev/test, lalu ajukan review ke dua reviewer.",
      "Cases that came in are drafts. Complete the empty fields, choose the dev/test tag, then submit them for review by two reviewers.",
    ],
    filter: ["Saring baris", "Filter rows"],
    table: ["Hasil per baris", "Result per row"],
    row: ["Baris", "Row"],
    status: ["Status", "Status"],
    code: ["Kode kasus", "Case code"],
    reason: ["Alasan", "Reason"],
  }),
);

const BADGE: Readonly<Record<ImportRowStatus, string>> = {
  created: "bg-emerald-50 text-emerald-800",
  failed: "bg-red-50 text-red-800",
  skipped: "bg-amber-50 text-amber-800",
};

const FILTER_BUTTON = "min-h-9 rounded-md border px-3 py-1 text-sm font-medium";

function CaseCode({ row }: Readonly<{ row: ImportRow }>) {
  if (row.case_id === null || row.case_id === undefined || !row.case_code) return <>–</>;
  return (
    <Link href={caseEditPath(row.case_id)} className="font-mono text-indigo-700 hover:underline">
      {row.case_code}
    </Link>
  );
}

/**
 * Ringkasan hasil impor CSV (PBI-4 AC7, D7): berkas, waktu, suite sementara, jumlah, lalu tabel per baris
 * dengan filter. Semua teks dari server (nama berkas, alasan) dirender sebagai teks React, tidak pernah HTML.
 */
export function ImportSummaryView({ summary }: Readonly<{ summary: ImportSummary }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const [filter, setFilter] = useState<ImportFilter>(() => defaultFilter(summary));
  const rows = rowsForFilter(summary.rows, filter);
  const created = hasCreatedCases(summary);
  const counts = [
    { label: copy.read, value: summary.total_rows },
    { label: copy.created, value: summary.success_count },
    { label: copy.failed, value: summary.failed_count },
    { label: copy.skipped, value: summary.skipped_count },
  ];

  return (
    <section aria-labelledby="ringkasan-impor" className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      <h2 id="ringkasan-impor" className="text-base font-semibold text-slate-900">
        {copy.heading}
      </h2>

      <dl className="grid gap-2 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-4">
        <dt className="text-slate-500">{copy.file}</dt>
        <dd className="break-all text-slate-900">{summary.file_name}</dd>
        <dt className="text-slate-500">{copy.time}</dt>
        <dd className="text-slate-900">{formatWib(summary.imported_at)}</dd>
        <dt className="text-slate-500">{copy.suite}</dt>
        <dd className="break-words text-slate-900">
          {created ? (
            <Link href={`/suites/${encodeURIComponent(summary.suite_id)}`} className="text-indigo-700 hover:underline">
              {summary.suite_name}
            </Link>
          ) : (
            copy.noCases
          )}
        </dd>
      </dl>

      <ul aria-label={copy.counts} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {counts.map((count) => (
          <li key={count.label} className="rounded-md bg-slate-50 p-3">
            <span className="block text-xs text-slate-500">{count.label}</span>
            <span className="block text-lg font-semibold text-slate-900">{count.value}</span>
          </li>
        ))}
      </ul>

      {created && (
        <p className="text-sm text-slate-600">
          {copy.draftNote}
        </p>
      )}

      <fieldset aria-label={copy.filter} className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
        {importFilters().map((value) => {
          const active = value === filter;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(value)}
              className={`${FILTER_BUTTON} ${active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              {filterLabel(value, locale)} ({filterCount(summary.rows, value)})
            </button>
          );
        })}
      </fieldset>

      <div className="overflow-x-auto pt-3">
        <table aria-label={copy.table} className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th scope="col" className="py-2 pr-4">{copy.row}</th>
              <th scope="col" className="py-2 pr-4">{copy.status}</th>
              <th scope="col" className="py-2 pr-4">{copy.code}</th>
              <th scope="col" className="py-2">{copy.reason}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top text-slate-700">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-slate-500">
                  {emptyFilterMessage(filter, locale)}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.row_no}>
                  <td className="py-2 pr-4 tabular-nums">{row.row_no}</td>
                  <td className="py-2 pr-4">
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${BADGE[row.status]}`}>
                      {statusLabel(row.status, locale)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2 pr-4">
                    <CaseCode row={row} />
                  </td>
                  <td className="min-w-64 py-2">{row.reason ?? "–"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
