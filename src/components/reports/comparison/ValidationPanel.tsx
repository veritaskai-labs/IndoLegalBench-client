import type { ReportBuilder } from "@/hooks/useReportBuilder";
import { both, fill, messages, type Locale } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { sessionLines, sessionName } from "@/lib/reports/builder/checkLines";
import type { CreateOutcome } from "@/lib/reports/builder/createOutcome";
import { reasonText } from "@/lib/reports/builder/reasonText";
import { generalToShow } from "@/lib/reports/builder/validationView";

import { ValidationMessage, type MessageLevel } from "./ValidationMessage";

const COPY = messages(
  both({
    checking: ["Memeriksa pilihan…", "Checking the choice…"],
    retry: ["Periksa lagi", "Check again"],
    missingRow: ["Sesi ini sudah tidak tersedia.", "This session is no longer available."],
    dropped: [
      "{n} sesi terpilih tidak ikut karena filter: {names}.",
      "{n} chosen sessions are left out because of the filter: {names}.",
    ],
    complete: ["Lengkapi pilihan di atas untuk membuat laporan.", "Complete the choices above to create the report."],
  }),
);

interface Line {
  level: MessageLevel;
  text: string;
}

/** Reasons the last Create gave for one picked session (409 ineligible, 404 missing). */
function createProblems(outcome: CreateOutcome | null, sessionId: string, locale: Locale): string[] {
  if (outcome?.kind === "not_comparable") return (outcome.ineligible[sessionId] ?? []).map((code) => reasonText(code, locale));
  if (outcome?.kind === "sessions_missing" && outcome.sessionIds.includes(sessionId)) return [COPY[locale].missingRow];
  return [];
}

/** What the live check says about this session now, then what the last Create said. */
function sessionProblems(builder: ReportBuilder, sessionId: string, locale: Locale): string[] {
  const live = (builder.view.bySession.get(sessionId) ?? []).map((violation) => violation.message);
  return [...live, ...createProblems(builder.outcome, sessionId, locale)];
}

const sessionWarnings = (builder: ReportBuilder, sessionId: string): string[] =>
  (builder.view.sessionWarnings.get(sessionId) ?? []).map((warning) => warning.message);

/** Errors first, then warnings; a message several sessions share is one line naming them all (Figma SCRUM-401). */
function checkLines(builder: ReportBuilder, locale: Locale): Line[] {
  const rows = [...builder.picked, ...builder.dropped];
  const errors = [
    ...generalToShow(builder.view.general, rows.length).map((violation) => violation.message),
    ...sessionLines(rows.map((session) => [sessionName(session), sessionProblems(builder, session.session_id, locale)])),
  ];
  const warnings = [
    ...builder.view.warnings.map((warning) => warning.message),
    ...sessionLines(rows.map((session) => [sessionName(session), sessionWarnings(builder, session.session_id)])),
    ...(builder.dropped.length > 0
      ? [fill(COPY[locale].dropped, { n: builder.dropped.length, names: builder.dropped.map(sessionName).join(", ") })]
      : []),
  ];
  return [
    ...[...new Set(errors)].map((text) => ({ level: "error" as const, text })),
    ...[...new Set(warnings)].map((text) => ({ level: "warning" as const, text })),
  ];
}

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
