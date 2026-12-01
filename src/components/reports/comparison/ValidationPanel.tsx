import type { ReportBuilder } from "@/hooks/useReportBuilder";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { checkLines } from "@/lib/reports/builder/checkLines";

import { ValidationMessage } from "./ValidationMessage";

const COPY = messages(
  both({
    checking: ["Memeriksa pilihan…", "Checking the choice…"],
    retry: ["Periksa lagi", "Check again"],
    complete: ["Lengkapi pilihan di atas untuk membuat laporan.", "Complete the choices above to create the report."],
  }),
);

/**
 * Isi panel Pemeriksaan (SCRUM-366, tata letak Figma SCRUM-401): keadaan pemeriksaan, lalu semua pelanggaran yang
 * menahan tombol Buat laporan dan peringatan yang tidak. Hanya menampilkan; aturannya dari server lewat hook.
 */
export function ValidationPanel({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const { validation } = builder;
  const lines = checkLines(builder, locale);
  return (
    <div className="space-y-2">
      {validation.status === "checking" && (
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <span aria-hidden="true" className="size-3 animate-spin rounded-full border-2 border-line border-t-ink" />
          {copy.checking}
        </p>
      )}
      {/* Only the result is announced; the checking note above changes after every click. */}
      <div className="space-y-2" aria-live="polite">
        {validation.status === "error" && (
          <div className="space-y-1 text-[13px] text-danger-strong">
            <p>{validation.message}</p>
            <button type="button" className="cursor-pointer font-semibold underline" onClick={validation.reload}>
              {copy.retry}
            </button>
          </div>
        )}
        {lines.map((line) => (
          <ValidationMessage key={`${line.level}:${line.text}`} level={line.level}>
            {line.text}
          </ValidationMessage>
        ))}
      </div>
      {lines.length === 0 && !builder.canSubmit && !builder.submitting && (
        <p className="text-[13px] text-muted">{copy.complete}</p>
      )}
    </div>
  );
}
