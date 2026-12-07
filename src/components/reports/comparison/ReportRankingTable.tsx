"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { formatScore } from "@/lib/grading/scoreFormat";
import { failureRateText, productSubline, rankText } from "@/lib/reports/reportCells";
import { both, fill, messages, text } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { columnGuide, type GuideKey } from "@/lib/reports/reportGuide";
import { REPORT_LABELS, sessionMarkerList } from "@/lib/reports/reportLabels";
import type { ReportRow } from "@/lib/reports/reportSections";
import type { ProductLabelMode, ReportLanguage } from "@/types/reports";

import { InfoTip, type InfoTipAlign } from "./InfoTip";

/** Every body cell carries the row line, so the divider runs across the whole row (review #125). */
const CELL = "border-t border-line-soft px-3 py-2.5 align-middle";
const NUMBER = `${CELL} text-right tabular-nums`;
const HEAD = "h-9 whitespace-nowrap bg-surface px-3 py-2 font-medium text-ink-soft";

/** Membuat tautan penelusuran untuk satu angka (PBI-16 AC1); tanpa ini, misalnya di pratinjau, angka hanya teks. */
export type ScoreHref = (resultId: string) => string;

const COPY = messages(
  both({
    drillInto: [", telusuri kasus di balik {label}", ", drill into the cases behind {label}"],
    deterministicOf: ["skor deterministik {product}", "deterministic score {product}"],
    llmOf: ["skor penilai LLM {product}", "LLM judge score {product}"],
    fewer: ["Ringkas kolom", "Fewer columns"],
    more: ["Tampilkan kolom lengkap", "Show all columns"],
    casesBehind: ["Kasus di balik angka", "Cases behind the number"],
    viewCases: ["Lihat kasus", "View cases"],
  }),
);

/**
 * Satu sel skor. Dengan href, angkanya menjadi tautan ke kasus di balik angka itu (PBI-16 AC1, D6 langkah 1).
 * Skor kosong tampil sebagai tanda pisah (D1) dan tidak ditautkan: tidak ada angka yang bisa ditelusuri.
 * Nama tautan diawali angka yang terlihat (WCAG 2.5.3 Label in Name), lalu petunjuk sr-only berbahasa Indonesia
 * dengan lang="id", supaya tidak dibaca suara Inggris di laporan berbahasa Inggris (review #104).
 */
export function ScoreCell({
  score,
  language,
  href,
  label,
}: Readonly<{ score: string | null; language: ReportLanguage; href?: string; label?: string }>) {
  const locale = useLocale();
  const shown = formatScore(score, language);
  if (!href || score === null) return <td className={NUMBER}>{shown}</td>;
  return (
    <td className={NUMBER}>
      {/* relative: keeps the sr-only hint inside the scroll box, or it widens the whole page on a phone. */}
      <Link
        href={href}
        className="relative text-accent-ink underline decoration-dotted underline-offset-2 hover:decoration-solid"
      >
        {shown}
        {label && (
          <span className="sr-only" lang={locale}>
            {fill(text(COPY, locale).drillInto, { label })}
          </span>
        )}
      </Link>
    </td>
  );
}

/** Kolom header: indeks label di REPORT_LABELS.columns (urutan PDF), penjelasan, dan apakah dilipat. */
type Column = { index: number; guide?: GuideKey; number?: boolean; extra?: boolean };

const COLUMNS: readonly Column[] = [
  { index: 3, guide: "deterministic", number: true },
  { index: 4, guide: "llm", number: true },
  { index: 5, guide: "graded", number: true },
  { index: 6, number: true, extra: true },
  { index: 7, guide: "failureRate", number: true },
  { index: 8, number: true, extra: true },
  { index: 10, guide: "markers" },
];

function HeaderLabel({ label, guide, align }: Readonly<{ label: string; guide?: GuideKey; align?: InfoTipAlign }>) {
  const locale = useLocale();
  return (
    <span className="inline-flex items-center gap-1">
      <span data-column-label>{label}</span>
      {guide && <InfoTip label={columnGuide(guide, locale).term} text={columnGuide(guide, locale).text} align={align} />}
    </span>
  );
}

function MarkerBadges({ row, language }: Readonly<{ row: ReportRow; language: ReportLanguage }>) {
  return (
    <span className="flex flex-wrap gap-1">
      {row.session.is_trial && <Badge tone="amber">{REPORT_LABELS[language].trial}</Badge>}
      {sessionMarkerList(row.session, language).map((marker) => (
        <Badge key={marker}>{marker}</Badge>
      ))}
    </span>
  );
}

/**
 * Tabel peringkat satu bagian laporan (SCRUM-346 A1/A6, disetujui PO 25 Nov). Kolom inti yang selalu tampil
 * menurut PRD PBI-15: kedua skor terpisah, kasus dinilai, tingkat kegagalan, penanda; jenis pengukuran dan versi
 * model di bawah nama produk. Kasus dasar (juga tertulis di bawah judul) dan Percobaan dilipat di balik "Tampilkan
 * kolom lengkap". Ikon info di header menjelaskan kolomnya. Baris sudah diurutkan reportSections. Di layar sempit
 * tabel digeser di dalam wilayahnya sendiri; kolom peringkat dan produk tetap terlihat. PDF tetap sebelas kolom.
 */
export function ReportRankingTable({
  rows,
  language,
  labelMode,
  caption,
  scoreHref,
}: Readonly<{
  rows: readonly ReportRow[];
  language: ReportLanguage;
  labelMode: ProductLabelMode;
  caption: string;
  scoreHref?: ScoreHref;
}>) {
  const labels = REPORT_LABELS[language];
  const locale = useLocale();
  const copy = text(COPY, locale);
  const tableId = useId();
  const [full, setFull] = useState(false);
  const columns = COLUMNS.filter((column) => full || !column.extra);

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" aria-expanded={full} aria-controls={tableId} onClick={() => setFull((current) => !current)}>
          {full ? copy.fewer : copy.more}
        </Button>
      </div>
      {/* shortcut: no tabIndex (Sonar S6845); Chrome, Edge and Firefox focus a scroll box by keyboard, Safari does not, add a focusable wrapper if Safari users report it. */}
      <section aria-label={caption} className="relative overflow-x-auto rounded-control border border-line bg-paper">
        <table id={tableId} className="w-full min-w-[760px] border-separate border-spacing-0 text-[13px] text-ink">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {/* z-20 above the sticky body cells (z-10), or they paint over the rank tooltip (review #125). */}
              <th scope="col" className={`${HEAD} sticky left-0 z-20 w-24 text-left`}>
                <HeaderLabel label={labels.columns[0]} guide="rank" align="start" />
              </th>
              <th scope="col" className={`${HEAD} sticky left-24 z-20 min-w-36 text-left`}>
                <HeaderLabel label={labels.columns[1]} />
              </th>
              {columns.map((column) => (
                <th key={column.index} scope="col" className={`${HEAD} ${column.number ? "text-right" : "text-left"}`}>
                  <HeaderLabel label={labels.columns[column.index]} guide={column.guide} />
                </th>
              ))}
              {scoreHref && (
                <th scope="col" className={HEAD}>
                  <span className="sr-only">{copy.casesBehind}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { session, result } = row;
              const href = scoreHref?.(result.id);
              return (
                <tr key={result.id}>
                  <td className={`${CELL} sticky left-0 z-10 bg-paper tabular-nums`}>
                    {rankText(result.rank)}
                  </td>
                  <th scope="row" className={`${CELL} sticky left-24 z-10 bg-paper text-left`}>
                    <span data-product className="block font-semibold">
                      {session.product_label}
                    </span>
                    <span className="block text-xs font-normal text-muted">
                      {productSubline(session.measurement_kind, result.product_model_version, labelMode, language)}
                    </span>
                  </th>
                  <ScoreCell
                    score={result.det_score}
                    language={language}
                    href={href}
                    label={fill(copy.deterministicOf, { product: session.product_label })}
                  />
                  <ScoreCell
                    score={result.llm_score}
                    language={language}
                    href={href}
                    label={fill(copy.llmOf, { product: session.product_label })}
                  />
                  <td className={NUMBER}>{result.cases_graded_count}</td>
                  {full && <td className={NUMBER}>{result.cases_basis_count}</td>}
                  <td className={NUMBER}>{failureRateText(session.measurement_kind, result.failure_rate, language)}</td>
                  {full && <td className={NUMBER}>{result.repetitions}</td>}
                  <td className={CELL}>
                    <MarkerBadges row={row} language={language} />
                  </td>
                  {href && (
                    <td className={`${CELL} text-right`}>
                      <Link
                        href={href}
                        className={`${buttonClasses({ variant: "ghost", size: "sm" })} relative`}
                      >
                        {copy.viewCases} <span className="sr-only">{session.product_label}</span>
                        <span aria-hidden="true"> ›</span>
                      </Link>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
