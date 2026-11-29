import Image from "next/image";

import { reportInfoLine } from "@/lib/reports/reportCells";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { REPORT_LABELS } from "@/lib/reports/reportLabels";
import { reportSections } from "@/lib/reports/reportSections";
import type { ReportDetail, ReportLanguage } from "@/types/reports";

import { ReportGuide } from "./ReportGuide";
import { ReportHighlightCards } from "./ReportHighlightCards";
import { ReportRankingTable, type ScoreHref } from "./ReportRankingTable";
import { ReportScoreCharts } from "./ReportScoreCharts";
import { PageTitle } from "@/components/ui/PageTitle";

/**
 * Isi laporan perbandingan dalam bahasa laporan (Fase 0 K3), urutannya seperti PDF (pdf.py render). Judul diketik
 * pengguna, jadi tidak diterjemahkan. Di web saja (SCRUM-346, disetujui PO 25 Nov): panel cara membaca (A5), kartu
 * sorotan dan grafik per skor (A6); PDF tidak berubah.
 */
const HIGHLIGHT = { id: "Sorotan", en: "Highlights" } as const;
const highlightWord = (language: ReportLanguage) => HIGHLIGHT[language];

export function ReportDocument({
  report,
  scoreHref,
  language: chosen,
}: Readonly<{ report: ReportDetail; scoreHref?: ScoreHref; language?: ReportLanguage }>) {
  const locale = useLocale();
  const language = chosen ?? locale;
  const labels = REPORT_LABELS[language];
  const sections = reportSections(report.sessions);

  return (
    <article lang={language} className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <header className="space-y-1">
        <Image src="/veritask-logo.png" alt="Veritask" width={1022} height={256} className="h-8 w-auto" />
        <PageTitle>{report.title}</PageTitle>
        <p className="text-sm text-slate-600">{reportInfoLine(report, language)}</p>
        <ReportGuide />
      </header>

      {report.has_dev_scores && (
        <p role="note" className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
          {labels.devBanner}
        </p>
      )}

      {sections.length === 0 ? (
        <p className="text-sm text-slate-600">{labels.noResults}</p>
      ) : (
        sections.map((section) => (
          <section key={section.split} className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">{labels.splits[section.split]}</h2>
            <ReportHighlightCards rows={section.rows} label={`${highlightWord(language)} ${labels.splits[section.split]}`} />
            <ReportRankingTable
              rows={section.rows}
              language={language}
              labelMode={report.product_label_mode}
              caption={labels.splits[section.split]}
              scoreHref={scoreHref}
            />
            <ReportScoreCharts rows={section.rows} language={language} />
          </section>
        ))
      )}

      {report.case_basis.length > 0 && (
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer font-medium text-slate-800">
            {labels.caseVersions} ({report.case_basis.length})
          </summary>
          <p className="mt-2 break-words">
            {report.case_basis.map((item) => `${item.case_code} v${item.case_version_no}`).join(", ")}
          </p>
        </details>
      )}

      <p className="text-sm italic text-slate-500">{labels.contact}</p>
    </article>
  );
}
