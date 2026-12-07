import { both, messages } from "@/lib/i18n/locale";

/**
 * Words the report screens share: the breadcrumb steps and the contact sentence for a closed case.
 * One table, so the drill-down, the publication screens and the report pages do not each spell them again.
 */
export const REPORTS_COPY = messages(
  both({
    reports: ["Laporan", "Reports"],
    comparisonReports: ["Laporan perbandingan", "Comparison reports"],
    publishedReports: ["Laporan terbit", "Published reports"],
    reportDetails: ["Detail laporan", "Report details"],
    notGraded: ["Tidak dinilai", "Not graded"],
    noProducts: ["Tidak ada produk", "No products"],
    version: ["Versi {n}", "Version {n}"],
  }),
);
