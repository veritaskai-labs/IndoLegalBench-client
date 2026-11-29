"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { buttonClasses } from "@/components/ui/Button";
import { type Column, DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { tabElementId, tabPanelId, Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/hooks/useAuth";
import { useReportBuilder, type ReportBuilder } from "@/hooks/useReportBuilder";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { REPORT_TITLE_MAX, type TitleProblem } from "@/lib/reports/builder/builderRules";
import type { CreateOutcome, ForbiddenCode } from "@/lib/reports/builder/createOutcome";
import { reasonText } from "@/lib/reports/builder/reasonText";
import { sessionColumns, type SessionColumn } from "@/lib/reports/builder/sessionColumns";
import { productFilterLabel, type SessionTab } from "@/lib/reports/builder/sessionSearch";
import type { ScopeOption } from "@/lib/reports/builder/validationView";
import { labelModeText } from "@/lib/reports/labelPreview";
import { scoreScopeLabel } from "@/lib/reports/reportRules";
import { REPORTS_COPY } from "@/lib/reports/reportsCopy";
import { httpReportsGateway, type ReportsGateway } from "@/lib/reports/reportsApi";
import type { Role } from "@/types";
import type { EligibleSession, MeasurementFilter, ProductLabelMode } from "@/types/reports";

import { ProductLabelPreview } from "./ProductLabelPreview";
import { ValidationMessage } from "./ValidationMessage";
import { ValidationPanel } from "./ValidationPanel";
import { PageTitle } from "@/components/ui/PageTitle";

const COPY = messages(
  both({
    all: ["Semua", "All"],
    automatic: ["Otomatis", "Automatic"],
    manual: ["Manual", "Manual"],
    titleRequired: ["Isi judul laporan.", "Enter a report title."],
    titleTooLong: ["Judul paling panjang {max} karakter.", "The title can be at most {max} characters."],
    scopeForbidden: [
      "Peran Anda tidak boleh membuat laporan dengan jenis nilai ini. Pilih Test.",
      "Your role is not allowed to create a report with this score type. Choose Test.",
    ],
    labelForbidden: [
      "Hanya Admin yang boleh memakai kode produk sebagai label. Pilih nama asli.",
      "Only Admins may use product codes as labels. Choose the real name.",
    ],
    failed: ["Laporan gagal dibuat. Coba lagi.", "The report could not be created. Try again."],
    missingRow: ["Sesi ini sudah tidak tersedia.", "This session is no longer available."],
    tabValid: ["Valid", "Valid"],
    tabInvalid: ["Tidak valid", "Invalid"],
    emptyValid: ["Belum ada sesi valid untuk jenis pengukuran ini.", "No valid session for this measurement type yet."],
    emptyInvalid: ["Tidak ada sesi yang tidak valid.", "There are no invalid sessions."],
    filterLegend: ["Filter produk", "Product filter"],
    noMatch: [
      "Tidak ada sesi yang cocok dengan pencarian atau filter produk ini.",
      "No session matches this search or product filter.",
    ],
    elsewhere: ["Ada {n} sesi yang cocok di tab {tab}.", "{n} matching sessions are in the {tab} tab."],
    clearSearch: ["Hapus pencarian", "Clear search"],
    trial: ["Uji Coba", "Trial"],
    allTrial: ["Semua sesi di daftar ini sesi uji coba.", "All sessions in this list are trial sessions."],
    sessionLegend: ["Sesi", "Session"],
    tableCaption: ["Sesi yang bisa dipilih", "Sessions to choose from"],
    colPick: ["Pilih", "Pick"],
    colSession: ["Sesi", "Session"],
    colProduct: ["Produk AI", "AI product"],
    colJudge: ["LLM judge", "LLM judge"],
    colRubric: ["Rubrik", "Rubric"],
    colSuites: ["Suite", "Suite"],
    colTotal: ["Jumlah kasus", "Cases"],
    colDev: ["Kasus dev", "Dev cases"],
    colTest: ["Kasus test", "Test cases"],
    searchLabel: ["Cari sesi", "Search sessions"],
    searchPlaceholder: ["Cari nama sesi, id sesi, atau produk", "Search session name, session id, or product"],
    eligibility: ["Kelayakan sesi", "Session eligibility"],
    picked: ["Sesi terpilih", "Selected sessions"],
    release: ["Lepas", "Remove"],
    saved: ["Laporan tersimpan. Membuka laporan…", "Report saved. Opening the report…"],
    noShared: [
      "Sesi yang dipilih tidak punya kasus uji yang sama, jadi tidak ada yang bisa dibandingkan. Laporan tidak disimpan. Pilih sesi lain.",
      "The chosen sessions share no test cases, so there is nothing to compare. The report was not saved. Choose other sessions.",
    ],
    notComparable: ["Laporan belum bisa dibuat.", "The report cannot be created yet."],
    someIneligible: [
      "Sebagian sesi belum memenuhi syarat. Alasannya ada di daftar Sesi terpilih.",
      "Some sessions do not meet the requirements yet. The reasons are in the Selected sessions list.",
    ],
    missing: [
      "Sebagian sesi sudah tidak tersedia (dihapus atau diarsipkan setelah daftar dimuat). Lepas sesi yang ditandai, lalu muat ulang daftar.",
      "Some sessions are no longer available (deleted or archived after the list was loaded). Remove the marked sessions, then reload the list.",
    ],
    reload: ["Muat ulang daftar", "Reload the list"],
    invalid: [
      "Isian belum lengkap. Periksa judul dan sesi yang dipilih.",
      "The form is incomplete. Check the title and the chosen sessions.",
    ],
    titleLabel: ["Judul laporan", "Report title"],
    measurementLegend: ["Jenis pengukuran", "Measurement type"],
    dropped: [
      "{n} sesi terpilih tidak ikut karena filter: {names}.",
      "{n} chosen sessions are left out because of the filter: {names}.",
    ],
    scopeLegend: ["Jenis nilai", "Score type"],
    labelLegend: ["Label produk", "Product label"],
    creating: ["Membuat laporan…", "Creating the report…"],
    create: ["Buat laporan", "Create report"],
    complete: ["Lengkapi pilihan di atas untuk membuat laporan.", "Complete the choices above to create the report."],
    pageTitle: ["Buat laporan perbandingan", "Create comparison report"],
    pageIntro: [
      "Pilih satu sesi untuk setiap produk yang ingin dibandingkan. Laporan langsung tersimpan saat dibuat.",
      "Choose one session for each product you want to compare. The report is saved as soon as it is created.",
    ],
    loadingAccount: ["Memuat akun Anda…", "Loading your account…"],
    loadingSessions: ["Memuat daftar sesi…", "Loading the session list…"],
    noSessionsTitle: ["Belum ada sesi yang bisa dipilih", "No sessions to choose yet"],
    noSessionsBody: [
      "Laporan dibuat dari sesi pengukuran. Sesi akan muncul di sini setelah ada yang dijalankan.",
      "Reports are built from measurement sessions. Sessions will appear here once one has run.",
    ],
  }),
);

const filterOptions = (locale: Locale): ReadonlyArray<readonly [MeasurementFilter, string]> => [
  ["all", COPY[locale].all],
  ["automatic", COPY[locale].automatic],
  ["manual", COPY[locale].manual],
];

const kindLabel = (kind: EligibleSession["session_type"], locale: Locale): string => COPY[locale][kind];

const labelOptions = (locale: Locale): ReadonlyArray<RadioOption<ProductLabelMode>> =>
  (["real_name", "code"] as const).map((mode) => ({
    value: mode,
    label: labelModeText(mode, locale).label,
    reason: labelModeText(mode, locale).help,
  }));

const titleText = (problem: TitleProblem, locale: Locale): string =>
  problem === "TITLE_REQUIRED"
    ? COPY[locale].titleRequired
    : fill(COPY[locale].titleTooLong, { max: REPORT_TITLE_MAX });

const forbiddenText = (code: ForbiddenCode, locale: Locale): string =>
  code === "REPORT_SCOPE_FORBIDDEN" ? COPY[locale].scopeForbidden : COPY[locale].labelForbidden;

const sessionName = (s: EligibleSession) => `${s.product_name} · ${s.label}`;

const SESSION_TABS = "report-builder-sessions";
/** Sesi per halaman di daftar pilihan (SCRUM-346 A4): daftar panjang tidak lagi memanjangkan halaman. */
const SESSION_PAGE_SIZE = 5;
const SESSION_TAB_ORDER: readonly SessionTab[] = ["valid", "invalid"];
const tabLabel = (tab: SessionTab, locale: Locale): string =>
  tab === "valid" ? COPY[locale].tabValid : COPY[locale].tabInvalid;

/** Tab kosong tanpa pencarian: tab Valid kosong berarti belum ada sesi yang bisa dipilih dengan filter ini. */
const emptyTabText = (tab: SessionTab, locale: Locale): string =>
  tab === "valid" ? COPY[locale].emptyValid : COPY[locale].emptyInvalid;

const CARD = "space-y-3 rounded-lg border border-slate-200 bg-white p-4";
const LEGEND = "text-sm font-semibold text-slate-900";
const NOTE = "text-sm text-amber-800";

function Badge({ children, tone }: Readonly<{ children: string; tone: "slate" | "amber" }>) {
  const colors = tone === "amber" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${colors}`}>{children}</span>;
}

interface RadioOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
  /** Keterangan untuk opsi yang nonaktif; dibacakan sebagai deskripsi radio. */
  reason?: string | null;
}

const plain = <T extends string>(options: ReadonlyArray<readonly [T, string]>): RadioOption<T>[] =>
  options.map(([value, label]) => ({ value, label }));

function RadioGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: Readonly<{
  legend: string;
  name: string;
  options: ReadonlyArray<RadioOption<T>>;
  value: T;
  onChange: (value: T) => void;
}>) {
  return (
    <fieldset className="space-y-2">
      <legend className={LEGEND}>{legend}</legend>
      <div className="flex flex-wrap gap-4">
        {options.map((option) => {
          const reasonId = `${name}-${option.value}-reason`;
          return (
            <div key={option.value} className="space-y-0.5">
              <label
                className={`flex items-center gap-2 text-sm ${option.disabled ? "text-slate-400" : "text-slate-800"}`}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.value}
                  checked={value === option.value}
                  disabled={option.disabled}
                  aria-describedby={option.reason ? reasonId : undefined}
                  onChange={() => onChange(option.value)}
                />
                {option.label}
              </label>
              {option.reason && (
                <p id={reasonId} className="pl-6 text-xs text-slate-500">
                  {option.reason}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

const scopeRadio = (option: ScopeOption, locale: Locale): RadioOption<ScopeOption["scope"]> => ({
  value: option.scope,
  label: scoreScopeLabel(option.scope, locale),
  disabled: option.disabled,
  reason: option.reason,
});

/** Ikon corong (filter), digambar sendiri; hiasan saja, nama tombol tetap dari teksnya. */
function FilterIcon() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0">
      <path d="M3 4.5a.5.5 0 0 1 .5-.5h13a.5.5 0 0 1 .38.82L12 10.6v4.4a.5.5 0 0 1-.28.45l-3 1.5A.5.5 0 0 1 8 16.5v-5.9L3.12 4.82A.5.5 0 0 1 3 4.5Z" />
    </svg>
  );
}

/** Panah kecil ke bawah, berputar saat panel terbuka; menandai bahwa tombol ini membuka daftar. */
function ChevronIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
    >
      <path d="M5.5 8 10 12.5 14.5 8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Dropdown filter produk (SCRUM-365): bisa memilih lebih dari satu; tidak memilih apa pun berarti semua produk.
 * SCRUM-368 (UAT): diberi ikon filter dan tampilan aktif saat ada produk dipilih, diletakkan di kiri kotak cari,
 * dan panelnya terbuka dari tepi kiri tombol supaya tidak terpotong di layar HP.
 */
function ProductFilter({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const chosen = builder.productIds.length;
  const look = chosen > 0 ? "border-accent text-accent-ink" : "border-slate-300 text-slate-800";
  return (
    <details className="group relative shrink-0">
      <summary
        className={`flex cursor-pointer list-none items-center gap-2 whitespace-nowrap rounded-md border bg-white px-3 py-2 text-sm [&::-webkit-details-marker]:hidden ${look}`}
      >
        <FilterIcon />
        {productFilterLabel(chosen, locale)}
        <ChevronIcon />
      </summary>
      <fieldset className="absolute left-0 z-10 mt-1 max-h-64 w-64 space-y-1 overflow-y-auto rounded-md border border-slate-200 bg-white p-3 shadow-md">
        <legend className="sr-only">{COPY[locale].filterLegend}</legend>
        {builder.productOptions.map((product) => (
          <label key={product.id} className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={builder.productIds.includes(product.id)}
              onChange={() => builder.toggleProduct(product.id)}
            />
            {product.name}
          </label>
        ))}
      </fieldset>
    </details>
  );
}

/**
 * Isi tab yang kosong. Dengan pencarian atau filter produk aktif, jelaskan bahwa tidak ada yang cocok, sebut bila
 * tab lain punya hasil, dan beri jalan untuk menghapus pencarian (state empty SCRUM-365).
 */
function EmptyTab({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const searching = builder.query.trim() !== "" || builder.productIds.length > 0;
  if (!searching) return <p className="px-3 py-4 text-sm text-slate-600">{emptyTabText(builder.tab, locale)}</p>;
  const other: SessionTab = builder.tab === "valid" ? "invalid" : "valid";
  const elsewhere = builder.tabCounts[other];
  return (
    <div className="space-y-1 px-3 py-4 text-sm text-slate-600">
      <p>{copy.noMatch}</p>
      {elsewhere > 0 && <p>{fill(copy.elsewhere, { n: elsewhere, tab: tabLabel(other, locale) })}</p>}
      <button type="button" className="font-medium text-accent-ink hover:underline" onClick={builder.clearSearch}>
        {copy.clearSearch}
      </button>
    </div>
  );
}

/** Shown for a judge, rubric, suite or count the session does not have (yet). */
const DASH = "–";
const countText = (count: number | undefined): string => (count === undefined ? DASH : String(count));

const HEADER: Readonly<Record<SessionColumn, "colSession" | "colProduct" | "colJudge" | "colRubric" | "colSuites" | "colTotal" | "colDev" | "colTest">> = {
  session: "colSession",
  product: "colProduct",
  judge: "colJudge",
  rubric: "colRubric",
  suites: "colSuites",
  total: "colTotal",
  dev: "colDev",
  test: "colTest",
};

type TableContext = Readonly<{
  locale: Locale;
  builder: ReportBuilder;
  pickedIds: ReadonlySet<string>;
  /** Semua sesi di daftar uji coba dan sudah disebut sekali di atas daftar, jadi baris tidak perlu badge lagi. */
  trialNoted: boolean;
}>;

/** Isi satu sel data; kolom sesi punya sel sendiri di tableColumns (jenis, uji coba, alasan). */
function cellFor(column: Exclude<SessionColumn, "session">, session: EligibleSession): string {
  switch (column) {
    case "product":
      return session.product_name;
    case "judge":
      return session.judge_model_version ?? DASH;
    case "rubric":
      return session.rubric_label ?? DASH;
    case "suites":
      return session.suite_labels.length > 0 ? session.suite_labels.join(", ") : DASH;
    case "total":
      return countText(session.total_case_count);
    case "dev":
      return countText(session.dev_case_count);
    case "test":
      return countText(session.test_case_count);
  }
}

/**
 * Kolom tabel sesi (SCRUM-393): kolom Pilih, lalu kolom dari sessionColumns untuk peran ini, supaya pengguna melihat
 * sejak awal apa yang membuat dua sesi bisa dibandingkan (judge, rubrik, suite) tanpa harus memilih dulu.
 */
function tableColumns(columns: readonly SessionColumn[], context: TableContext): Column<EligibleSession>[] {
  const { locale, builder, pickedIds, trialNoted } = context;
  const copy = COPY[locale];
  const pick: Column<EligibleSession> = {
    key: "pick",
    header: copy.colPick,
    cell: (session) => (
      <input
        type="checkbox"
        aria-label={sessionName(session)}
        checked={pickedIds.has(session.session_id)}
        disabled={!session.eligible}
        onChange={() => builder.toggle(session)}
      />
    ),
  };
  const session: Column<EligibleSession> = {
    key: "session",
    header: copy.colSession,
    cell: (row) => (
      <div className="min-w-44 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-ink">{row.label}</span>
          <Badge tone="slate">{kindLabel(row.session_type, locale)}</Badge>
          {row.purpose === "trial" && !trialNoted && <Badge tone="amber">{copy.trial}</Badge>}
        </div>
        {row.reasons.map((reason) => (
          <p key={reason.code} className="text-sm text-red-700">
            {reason.message}
          </p>
        ))}
      </div>
    ),
  };
  return [
    pick,
    ...columns.map((column) =>
      column === "session"
        ? session
        : { key: column, header: copy[HEADER[column]], cell: (row: EligibleSession) => cellFor(column, row) },
    ),
  ];
}

/**
 * Tabel sesi satu tab, lima per halaman lewat DataTable bersama (SCRUM-393, sebelumnya daftar checkbox SCRUM-346 A4).
 * Semua sesi tetap bisa dicapai (AC1) dan pilihan tidak hilang saat pindah halaman karena tersimpan di builder; tabel
 * kembali ke halaman 1 saat daftarnya berganti. Bila semua sesi di daftar uji coba, tandanya disebut sekali di atas
 * tabel; daftar campuran tetap memberi badge di setiap baris uji coba (PRD PBI-15). Di ponsel tabel bergulir di dalam
 * kotaknya sendiri (AC5).
 */
function PagedSessions({
  builder,
  pickedIds,
  role,
}: Readonly<{ builder: ReportBuilder; pickedIds: ReadonlySet<string>; role: Role | null }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const allTrial = builder.visibleSessions.every((session) => session.purpose === "trial");
  const columns = useMemo(
    () => tableColumns(sessionColumns(role), { locale, builder, pickedIds, trialNoted: allTrial }),
    [role, locale, builder, pickedIds, allTrial],
  );
  return (
    <div className="space-y-2">
      {allTrial && (
        <p role="note" className="flex flex-wrap items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Badge tone="amber">{copy.trial}</Badge>
          {copy.allTrial}
        </p>
      )}
      <DataTable
        caption={copy.tableCaption}
        columns={columns}
        rows={builder.visibleSessions}
        rowKey={(session) => session.session_id}
        pageSize={SESSION_PAGE_SIZE}
      />
    </div>
  );
}

/**
 * Field sesi (SCRUM-321, diperluas SCRUM-365): pencarian, filter produk, dan tab Valid / Tidak valid. Sesi tidak
 * valid tetap terlihat di tabnya, nonaktif, dengan alasan dari server (AC4). Pencarian, tab, dan filter produk
 * hanya mengubah yang tampil; sesi terpilih tetap ada di daftar Sesi terpilih di bawahnya.
 */
function SessionPicker({ builder, role }: Readonly<{ builder: ReportBuilder; role: Role | null }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const pickedIds = new Set([...builder.picked, ...builder.dropped].map((s) => s.session_id));
  return (
    <fieldset className="space-y-2">
      <legend className={LEGEND}>{copy.sessionLegend}</legend>
      <div className="flex flex-wrap items-start gap-2">
        <ProductFilter builder={builder} />
        <input
          type="search"
          aria-label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          maxLength={200}
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          value={builder.query}
          onChange={(event) => builder.setQuery(event.target.value)}
        />
      </div>
      <Tabs
        label={copy.eligibility}
        idPrefix={SESSION_TABS}
        active={builder.tab}
        onChange={builder.setTab}
        tabs={SESSION_TAB_ORDER.map((tab) => ({ id: tab, label: `${tabLabel(tab, locale)} (${builder.tabCounts[tab]})` }))}
      />
      <div role="tabpanel" id={tabPanelId(SESSION_TABS, builder.tab)} aria-labelledby={tabElementId(SESSION_TABS, builder.tab)}>
        {builder.visibleSessions.length === 0 ? (
          <EmptyTab builder={builder} />
        ) : (
          <PagedSessions
            key={`${builder.tab}|${builder.filter}|${builder.query}|${builder.productIds.join(",")}`}
            builder={builder}
            pickedIds={pickedIds}
            role={role}
          />
        )}
      </div>
    </fieldset>
  );
}

/** Reasons the last Create gave for one picked session (409 ineligible, 404 missing). */
function createProblems(outcome: CreateOutcome | null, sessionId: string, locale: Locale): string[] {
  if (outcome?.kind === "not_comparable") return (outcome.ineligible[sessionId] ?? []).map((code) => reasonText(code, locale));
  if (outcome?.kind === "sessions_missing" && outcome.sessionIds.includes(sessionId)) return [COPY[locale].missingRow];
  return [];
}

/** What the live check said about this session now, then what the last Create said (no repeats). */
function sessionProblems(builder: ReportBuilder, sessionId: string, locale: Locale): string[] {
  const live = (builder.view.bySession.get(sessionId) ?? []).map((violation) => violation.message);
  return [...new Set([...live, ...createProblems(builder.outcome, sessionId, locale)])];
}

/** Penanda yang tidak memblokir untuk sesi ini, misalnya sesi uji coba. */
function sessionWarnings(builder: ReportBuilder, sessionId: string): string[] {
  return [...new Set((builder.view.sessionWarnings.get(sessionId) ?? []).map((warning) => warning.message))];
}

function PickedList({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const rows = [...builder.picked, ...builder.dropped];
  if (rows.length === 0) return null;
  return (
    <ul aria-label={copy.picked} className="space-y-1">
      {rows.map((session) => (
        <li key={session.session_id} className="space-y-1 rounded-md bg-slate-50 px-3 py-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-900">{sessionName(session)}</span>
            <button
              type="button"
              className="text-accent-ink hover:underline"
              onClick={() => builder.toggle(session)}
            >
              {copy.release} <span className="sr-only">{sessionName(session)}</span>
            </button>
          </div>
          {/* Selalu ada sejak baris muncul, supaya pesan yang datang kemudian ikut dibacakan. */}
          <div aria-live="polite" className="space-y-1">
            {sessionProblems(builder, session.session_id, locale).map((text) => (
              <ValidationMessage key={text} level="error">
                {text}
              </ValidationMessage>
            ))}
            {sessionWarnings(builder, session.session_id).map((text) => (
              <ValidationMessage key={text} level="warning">
                {text}
              </ValidationMessage>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

function OutcomeMessage({ outcome, onReload }: Readonly<{ outcome: CreateOutcome; onReload: () => void }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  if (outcome.kind === "saved") {
    // <output> has the status role built in (Sonar S6819), so no role attribute is needed.
    return <output className="block text-sm text-green-800">{copy.saved}</output>;
  }
  const box = "space-y-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800";
  switch (outcome.kind) {
    case "no_shared_cases":
      return (
        <div role="alert" className={box}>
          {copy.noShared}
        </div>
      );
    case "not_comparable": {
      const lines = [
        ...outcome.selectionErrors.map((code) => reasonText(code, locale)),
        ...outcome.rejections.map((r) => r.message),
        ...(Object.keys(outcome.ineligible).length > 0
          ? [copy.someIneligible]
          : []),
      ];
      return (
        <div role="alert" className={box}>
          <p className="font-semibold">{copy.notComparable}</p>
          <ul className="list-disc pl-5">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      );
    }
    case "sessions_missing":
      return (
        <div role="alert" className={box}>
          <p>{copy.missing}</p>
          <button type="button" className="font-semibold underline" onClick={onReload}>
            {copy.reload}
          </button>
        </div>
      );
    case "forbidden":
      return (
        <div role="alert" className={box}>
          {forbiddenText(outcome.code, locale)}
        </div>
      );
    case "invalid":
      return (
        <div role="alert" className={box}>
          {outcome.message ?? copy.invalid}
        </div>
      );
    case "failed":
      return (
        <div role="alert" className={box}>
          {outcome.message ?? copy.failed}
        </div>
      );
  }
}

function BuilderForm({ builder, role }: Readonly<{ builder: ReportBuilder; role: Role | null }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const [titleTouched, setTitleTouched] = useState(false);
  const titleMessage =
    builder.titleProblem === "TITLE_TOO_LONG" || (builder.titleProblem !== null && titleTouched)
      ? titleText(builder.titleProblem, locale)
      : null;

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void builder.submit();
      }}
    >
      <div className={CARD}>
        <label className="block space-y-1">
          <span className={LEGEND}>{copy.titleLabel}</span>
          <input
            type="text"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            value={builder.title}
            onChange={(event) => builder.setTitle(event.target.value)}
            onBlur={() => setTitleTouched(true)}
          />
        </label>
        {titleMessage && <p className="text-sm text-red-700">{titleMessage}</p>}
      </div>

      <div className={CARD}>
        <RadioGroup
          legend={copy.measurementLegend}
          name="measurement-filter"
          options={plain(filterOptions(locale))}
          value={builder.filter}
          onChange={builder.setFilter}
        />
        <SessionPicker builder={builder} role={role} />
        <PickedList builder={builder} />
        {builder.dropped.length > 0 && (
          <p className={NOTE}>
            {fill(copy.dropped, { n: builder.dropped.length, names: builder.dropped.map(sessionName).join(", ") })}
          </p>
        )}
        <ValidationPanel builder={builder} />
      </div>

      <div className={CARD}>
        <RadioGroup
          legend={copy.scopeLegend}
          name="score-scope"
          options={builder.scopeOptions.map((option) => scopeRadio(option, locale))}
          value={builder.scoreScope}
          onChange={builder.setScoreScope}
        />
        {builder.canChooseLabel && (
          <RadioGroup
            legend={copy.labelLegend}
            name="product-label"
            options={labelOptions(locale)}
            value={builder.productLabelMode}
            onChange={builder.setProductLabelMode}
          />
        )}
        {builder.canChooseLabel && (
          <ProductLabelPreview
            mode={builder.productLabelMode}
            productNames={builder.picked.map((session) => session.product_name)}
          />
        )}
      </div>

      {builder.outcome && <OutcomeMessage outcome={builder.outcome} onReload={builder.sessions.reload} />}

      {/* SCRUM-346 A4 (AC5): on a phone the bar stays at the bottom of the screen, so Create and the reason it is
          off are always in view; from the sm breakpoint it is a normal row at the end of the form. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-paper px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <button
          type="submit"
          disabled={!builder.canSubmit}
          className={buttonClasses()}
        >
          {builder.submitting ? copy.creating : copy.create}
        </button>
        {!builder.canSubmit && !builder.submitting && (
          <p className="text-sm text-slate-600">{copy.complete}</p>
        )}
      </div>
    </form>
  );
}

/**
 * Halaman pembuat laporan perbandingan (SCRUM-321, PBI-15). Aturan dan state ada di useReportBuilder dan
 * lib/reports/builder; komponen ini hanya menampilkan. Opsi yang tidak boleh untuk peran ini disembunyikan,
 * tapi server tetap penjaganya (403 tetap ditampilkan dengan kalimat biasa).
 */
export function ReportBuilderForm({ gateway = httpReportsGateway }: Readonly<{ gateway?: ReportsGateway }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const words = text(REPORTS_COPY, locale);
  const auth = useAuth();
  const role = auth.status === "authenticated" ? auth.user.role : null;
  const builder = useReportBuilder(role, gateway);
  const router = useRouter();
  const savedId = builder.outcome?.kind === "saved" ? builder.outcome.reportId : null;

  useEffect(() => {
    if (savedId !== null) router.push(`/reports/comparisons/${encodeURIComponent(savedId)}`);
  }, [savedId, router]);

  const { sessions } = builder;
  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: words.reports, href: "/reports" },
          { label: words.comparisonReports, href: "/reports/comparisons" },
          { label: copy.create },
        ]}
      />
      <div>
        <PageTitle>{copy.pageTitle}</PageTitle>
        <p className="text-sm text-slate-600">{copy.pageIntro}</p>
      </div>
      {/* Peran belum diketahui berarti belum ada jenis nilai yang boleh ditawarkan (allowedScoreScopes). */}
      {role === null && <LoadingState label={copy.loadingAccount} />}
      {role !== null && sessions.status === "loading" && <LoadingState label={copy.loadingSessions} />}
      {sessions.status === "error" && <ErrorState variant="card" message={sessions.message} onRetry={sessions.reload} />}
      {role !== null &&
        sessions.status === "ready" &&
        (sessions.data.length === 0 ? (
          <EmptyState
            title={copy.noSessionsTitle}
            description={copy.noSessionsBody}
          />
        ) : (
          <BuilderForm builder={builder} role={role} />
        ))}
    </div>
  );
}
