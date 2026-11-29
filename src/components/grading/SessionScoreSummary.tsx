import { InfoTip } from "@/components/reports/comparison/InfoTip";
import { SCORE_GROUPS, SCORE_PATHS, scoreCells, scoreGroupLabel, scoreHelp, scorePathLabel } from "@/lib/grading/gradingView";
import type { ThreeScores } from "@/types/grading";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";

const COPY = messages(
  both({
    caption: ["Skor sesi", "Session scores"],
    group: ["Kelompok", "Group"],
  }),
);


/**
 * Tiga skor sesi yang terpisah, Dev, Test dan Gabungan (PBI-11 AC9), masing-masing dengan skor
 * deterministik, kualitas dan format yang tidak digabung (PBI-14 AC1). Komponen murni: angka sudah
 * dari server, di sini hanya diformat. SCRUM-375 C4: tiap judul kolom punya ikon info (pola InfoTip
 * A1/A6 yang disetujui PO 25 Nov) yang menyebut versi rubrik hasil ini.
 */
export function SessionScoreSummary({ scores, versionLabel }: Readonly<{ scores: ThreeScores; versionLabel: string }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  return (
    <div className="max-w-xl overflow-x-auto rounded-control border border-line bg-paper">
      <table className="w-full border-separate border-spacing-0 text-[13px]">
        <caption className="sr-only">{copy.caption}</caption>
        <thead className="bg-surface text-ink-soft">
          <tr>
            {/* Judul kolom Dev/Test/Gabungan: hanya untuk pembaca layar, sudutnya tetap tampak kosong. */}
            <th scope="col" className="px-3 py-2 text-left">
              <span className="sr-only">{copy.group}</span>
            </th>
            {SCORE_PATHS.map((path) => (
              <th key={path} scope="col" className="px-3 py-2 text-right font-medium">
                <span className="inline-flex items-center gap-1.5">
                  {scorePathLabel(path, locale)}
                  <InfoTip label={scorePathLabel(path, locale)} text={scoreHelp(path, versionLabel, locale)} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SCORE_GROUPS.map((group) => {
            const cells = scoreCells(scores[group]);
            const combined = group === "combined";
            return (
              <tr key={group}>
                <th scope="row" className={`border-t border-line-soft px-3 py-2.5 text-left text-ink ${combined ? "font-semibold" : "font-normal"}`}>
                  {scoreGroupLabel(group, locale)}
                </th>
                {SCORE_PATHS.map((path) => (
                  <td key={path} className={`border-t border-line-soft px-3 py-2.5 text-right tabular-nums text-ink ${combined ? "font-semibold" : ""}`}>
                    {cells[path]}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
