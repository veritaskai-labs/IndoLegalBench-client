"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type InputHTMLAttributes, useEffect, useId, useMemo, useState } from "react";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { buttonClasses } from "@/components/ui/Button";
import { type Column, DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FormCard } from "@/components/ui/FormCard";
import { FormField } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { LoadingState } from "@/components/ui/LoadingState";
import { PageTitle } from "@/components/ui/PageTitle";
import { tabElementId, tabPanelId, Tabs } from "@/components/ui/Tabs";
import { useAuth } from "@/hooks/useAuth";
import { useReportBuilder, type ReportBuilder } from "@/hooks/useReportBuilder";
import { CHROME } from "@/lib/i18n/chrome";
import { both, fill, messages, text, type Locale } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { REPORT_TITLE_MAX, type TitleProblem } from "@/lib/reports/builder/builderRules";
import { sessionName } from "@/lib/reports/builder/checkLines";
import type { CreateOutcome, ForbiddenCode } from "@/lib/reports/builder/createOutcome";
import { reasonText } from "@/lib/reports/builder/reasonText";
import { sessionColumns, type SessionColumn } from "@/lib/reports/builder/sessionColumns";
import { productFilterLabel, type SessionTab } from "@/lib/reports/builder/sessionSearch";
import { labelModeText } from "@/lib/reports/labelPreview";
import { scoreScopeLabel } from "@/lib/reports/reportRules";
import { REPORTS_COPY } from "@/lib/reports/reportsCopy";
import { httpReportsGateway, type ReportsGateway } from "@/lib/reports/reportsApi";
import type { Role } from "@/types";
import type { EligibleSession, MeasurementFilter, ProductLabelMode } from "@/types/reports";

import { ProductLabelPreview } from "./ProductLabelPreview";
import { ValidationPanel } from "./ValidationPanel";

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
    saved: ["Laporan tersimpan. Membuka laporan…", "Report saved. Opening the report…"],
    noShared: [
      "Sesi yang dipilih tidak punya kasus uji yang sama, jadi tidak ada yang bisa dibandingkan. Laporan tidak disimpan. Pilih sesi lain.",
      "The chosen sessions share no test cases, so there is nothing to compare. The report was not saved. Choose other sessions.",
    ],
    notComparable: ["Laporan belum bisa dibuat.", "The report cannot be created yet."],
    someIneligible: [
      "Sebagian sesi belum memenuhi syarat. Alasannya ada di daftar Pemeriksaan.",
      "Some sessions do not meet the requirements yet. The reasons are in the Checks list.",
    ],
    missing: [
      "Sebagian sesi sudah tidak tersedia (dihapus atau diarsipkan setelah daftar dimuat). Hapus centang sesi yang disebut di Pemeriksaan, lalu muat ulang daftar.",
      "Some sessions are no longer available (deleted or archived after the list was loaded). Untick the sessions named under Checks, then reload the list.",
    ],
    reload: ["Muat ulang daftar", "Reload the list"],
    invalid: [
      "Isian belum lengkap. Periksa judul dan sesi yang dipilih.",
      "The form is incomplete. Check the title and the chosen sessions.",
    ],
    sectionTitle: ["1. Judul laporan", "1. Report title"],
    sectionSessions: ["2. Pilih sesi", "2. Choose sessions"],
    sectionScopeLabel: ["3. Jenis nilai dan label produk", "3. Score type and product label"],
    sectionScope: ["3. Jenis nilai", "3. Score type"],
    titleLabel: ["Judul", "Title"],
    titleHint: ["Nama laporan di daftar dan di berkas PDF.", "The report name in the list and in the PDF file."],
    titlePlaceholder: [
      "Contoh: Perbandingan Veritask dan DeepSeek November",
      "Example: Veritask and DeepSeek comparison, November",
    ],
    measurementLegend: ["Jenis pengukuran", "Measurement type"],
    scopeLegend: ["Jenis nilai", "Score type"],
    scopeHint: [
      "Skor kasus mana yang dimasukkan ke laporan. Pilihan yang tidak cocok dengan sesi terpilih dinonaktifkan.",
      "Which case scores go into the report. Choices that do not fit the chosen sessions are turned off.",
    ],
    labelLegend: ["Label produk", "Product label"],
    labelHint: ["Cara nama produk ditulis di laporan.", "How product names are written in the report."],
    checks: ["Pemeriksaan", "Checks"],
    creating: ["Membuat laporan…", "Creating the report…"],
    create: ["Buat laporan", "Create report"],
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

const titleText = (problem: TitleProblem, locale: Locale): string =>
  problem === "TITLE_REQUIRED"
    ? COPY[locale].titleRequired
    : fill(COPY[locale].titleTooLong, { max: REPORT_TITLE_MAX });

const forbiddenText = (code: ForbiddenCode, locale: Locale): string =>
  code === "REPORT_SCOPE_FORBIDDEN" ? COPY[locale].scopeForbidden : COPY[locale].labelForbidden;

const SESSION_TABS = "report-builder-sessions";
/** Sesi per halaman di daftar pilihan (SCRUM-346 A4): daftar panjang tidak lagi memanjangkan halaman. */
const SESSION_PAGE_SIZE = 5;
const SESSION_TAB_ORDER: readonly SessionTab[] = ["valid", "invalid"];
const tabLabel = (tab: SessionTab, locale: Locale): string =>
  tab === "valid" ? COPY[locale].tabValid : COPY[locale].tabInvalid;

/** Tab kosong tanpa pencarian: tab Valid kosong berarti belum ada sesi yang bisa dipilih dengan filter ini. */
const emptyTabText = (tab: SessionTab, locale: Locale): string =>
  tab === "valid" ? COPY[locale].emptyValid : COPY[locale].emptyInvalid;

/** Gerak halus bersama: mati untuk pengguna yang meminta gerakan dikurangi. */
const SMOOTH = "duration-200 ease-out motion-reduce:transition-none";
/** Kartu dan panel muncul berurutan sekali saat form siap (SCRUM-401). */
const ENTER = "animate-fade-up motion-reduce:animate-none";

function Pill({ children, tone }: Readonly<{ children: string; tone: "gray" | "amber" }>) {
  const colors = tone === "amber" ? "bg-warning-wash text-warning-ink" : "bg-surface text-ink-soft";
  return <span className={`rounded-full px-2 py-0.5 text-[11px] leading-5 font-semibold ${colors}`}>{children}</span>;
}

/** Radio bulat sesuai Figma: titik hitam muncul membesar saat dipilih. Input aslinya tetap, jadi papan ketik dan pembaca layar bekerja seperti biasa. */
function RadioDot(props: Readonly<Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">>) {
  return (
    <span className="inline-grid size-[18px] shrink-0 place-items-center">
      <input
        type="radio"
        className={`peer col-start-1 row-start-1 size-[18px] cursor-pointer appearance-none rounded-full border border-subtle bg-paper transition-colors checked:border-ink disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-hover ${SMOOTH}`}
        {...props}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none col-start-1 row-start-1 size-2.5 scale-0 rounded-full bg-ink transition-transform peer-checked:scale-100 ${SMOOTH}`}
      />
    </span>
  );
}

interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
  /** Keterangan di bawah nama opsi, mis. alasan opsi nonaktif; dibacakan sebagai deskripsi radio. */
  reason?: string | null;
}

/**
 * Pilihan berbentuk kartu (Jenis nilai, Label produk) seperti di Figma. Seluruh kartu bisa diklik; nama radio hanya
 * nama opsinya, keterangannya menjadi deskripsi. Bingkai menghitam saat dipilih dan kartu sedikit mengecil saat ditekan.
 */
function ChoiceCards<T extends string>({
  legend,
  hint,
  name,
  options,
  value,
  onChange,
  grid = "",
}: Readonly<{
  legend: string;
  hint: string;
  name: string;
  options: ReadonlyArray<ChoiceOption<T>>;
  value: T;
  onChange: (value: T) => void;
  grid?: string;
}>) {
  const baseId = useId();
  return (
    <fieldset aria-describedby={`${baseId}-hint`}>
      <legend className="text-sm font-medium text-ink">{legend}</legend>
      <p id={`${baseId}-hint`} className="mt-0.5 text-xs leading-4 text-muted">
        {hint}
      </p>
      <div className={`mt-2 grid gap-3 ${grid}`}>
        {options.map((option) => {
          const id = `${baseId}-${option.value}`;
          const checked = value === option.value;
          const look = option.disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:bg-surface-hover active:scale-[0.99]";
          return (
            <label
              key={option.value}
              htmlFor={id}
              className={`flex flex-col gap-1 rounded-control border p-3 transition-[background-color,border-color,scale] ${SMOOTH} ${checked ? "border-ink" : "border-line"} ${look}`}
            >
              <span className="flex items-center gap-2">
                <RadioDot
                  id={id}
                  name={name}
                  value={option.value}
                  checked={checked}
                  disabled={option.disabled}
                  aria-labelledby={`${id}-label`}
                  aria-describedby={option.reason ? `${id}-reason` : undefined}
                  onChange={() => onChange(option.value)}
                />
                <span id={`${id}-label`} className="text-sm font-medium text-ink">
                  {option.label}
                </span>
              </span>
              {option.reason && (
                <span id={`${id}-reason`} className="text-xs leading-4 text-muted">
                  {option.reason}
                </span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Jenis pengukuran sebaris dengan opsinya (Figma). Nama grup dari legend; teks yang terlihat disembunyikan dari pembaca layar agar tidak terbaca dua kali. */
function MeasurementFilterRow({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const legend = COPY[locale].measurementLegend;
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span aria-hidden="true" className="text-sm font-medium text-ink">
          {legend}
        </span>
        {filterOptions(locale).map(([value, label]) => (
          <label key={value} className="flex cursor-pointer items-center gap-1.5 text-sm text-ink">
            <RadioDot
              name="measurement-filter"
              value={value}
              checked={builder.filter === value}
              onChange={() => builder.setFilter(value)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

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
      className={`h-4 w-4 shrink-0 transition-transform group-open:rotate-180 ${SMOOTH}`}
    >
      <path d="M5.5 8 10 12.5 14.5 8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Dropdown filter produk (SCRUM-365): bisa memilih lebih dari satu; tidak memilih apa pun berarti semua produk.
 * SCRUM-368 (UAT): diberi ikon filter dan tampilan aktif saat ada produk dipilih, diletakkan di kiri kotak cari,
 * dan panelnya terbuka dari tepi kiri tombol supaya tidak terpotong di layar HP. Panelnya muncul pelan (SCRUM-401).
 */
function ProductFilter({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const chosen = builder.productIds.length;
  const look = chosen > 0 ? "border-accent text-accent-ink" : "border-line text-ink hover:bg-surface-hover";
  return (
    <details className="group relative shrink-0">
      <summary
        className={`flex h-[34px] cursor-pointer list-none items-center gap-1.5 whitespace-nowrap rounded-control border bg-paper px-3.5 text-sm transition-colors [&::-webkit-details-marker]:hidden ${SMOOTH} ${look}`}
      >
        <FilterIcon />
        {productFilterLabel(chosen, locale)}
        <ChevronIcon />
      </summary>
      <fieldset className="absolute left-0 z-10 mt-1 max-h-64 w-64 origin-top-left space-y-1 overflow-y-auto rounded-control border border-line bg-paper p-3 shadow-menu group-open:animate-pop-in motion-reduce:group-open:animate-none">
        <legend className="sr-only">{COPY[locale].filterLegend}</legend>
        {builder.productOptions.map((product) => (
          <label key={product.id} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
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
  if (!searching) return <p className="px-3 py-4 text-sm text-muted">{emptyTabText(builder.tab, locale)}</p>;
  const other: SessionTab = builder.tab === "valid" ? "invalid" : "valid";
  const elsewhere = builder.tabCounts[other];
  return (
    <div className="space-y-1 px-3 py-4 text-sm text-muted">
      <p>{copy.noMatch}</p>
      {elsewhere > 0 && <p>{fill(copy.elsewhere, { n: elsewhere, tab: tabLabel(other, locale) })}</p>}
      <button type="button" className="cursor-pointer font-medium text-accent-ink hover:underline" onClick={builder.clearSearch}>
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
        className="cursor-pointer disabled:cursor-not-allowed"
      />
    ),
  };
  const session: Column<EligibleSession> = {
    key: "session",
    header: copy.colSession,
    cell: (row) => (
      <div className="min-w-44 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">{row.label}</span>
          <Pill tone="gray">{kindLabel(row.session_type, locale)}</Pill>
          {row.purpose === "trial" && !trialNoted && <Pill tone="amber">{copy.trial}</Pill>}
        </div>
        {row.reasons.map((reason) => (
          <p key={reason.code} className="text-[13px] text-danger-strong">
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

const rowMotion = () => `transition-colors ${SMOOTH}`;

/**
 * Tabel sesi satu tab, lima per halaman lewat DataTable bersama (SCRUM-393, sebelumnya daftar checkbox SCRUM-346 A4).
 * Semua sesi tetap bisa dicapai (AC1) dan pilihan tidak hilang saat pindah halaman karena tersimpan di builder; tabel
 * kembali ke halaman 1 saat daftarnya berganti. Bila semua sesi di daftar uji coba, tandanya disebut sekali di atas
 * tabel; daftar campuran tetap memberi badge di setiap baris uji coba (PRD PBI-15). Di ponsel tabel bergulir di dalam
 * kotaknya sendiri (AC5). Isi tab muncul pelan setiap tab, filter atau pencarian berganti (SCRUM-401).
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
    <div className="animate-fade-in space-y-3 motion-reduce:animate-none">
      {allTrial && (
        <p role="note" className="flex flex-wrap items-center gap-2 rounded-control bg-warning-wash/50 px-3 py-2.5 text-[13px] text-warning-ink">
          <Pill tone="amber">{copy.trial}</Pill>
          {copy.allTrial}
        </p>
      )}
      <DataTable
        caption={copy.tableCaption}
        columns={columns}
        rows={builder.visibleSessions}
        rowKey={(session) => session.session_id}
        rowClassName={rowMotion}
        pageSize={SESSION_PAGE_SIZE}
      />
    </div>
  );
}

/**
 * Field sesi (SCRUM-321, diperluas SCRUM-365): pencarian, filter produk, dan tab Valid / Tidak valid. Sesi tidak
 * valid tetap terlihat di tabnya, nonaktif, dengan alasan dari server (AC4). Pencarian, tab, dan filter produk
 * hanya mengubah yang tampil; sesi terpilih tetap ikut dan disebut di panel Pemeriksaan bila ada pesannya.
 */
function SessionPicker({ builder, role }: Readonly<{ builder: ReportBuilder; role: Role | null }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const pickedIds = new Set([...builder.picked, ...builder.dropped].map((s) => s.session_id));
  return (
    // min-w-0: a fieldset is min-content wide by default, so the wide table would push the card off a phone screen.
    <fieldset className="min-w-0 space-y-4">
      <legend className="sr-only">{copy.sessionLegend}</legend>
      <div className="flex flex-wrap items-start gap-2.5">
        <ProductFilter builder={builder} />
        {/* min-w-48: on a phone the search drops below the filter instead of shrinking to a few letters. */}
        <div className="relative min-w-48 flex-1">
          <Icon name="cari" size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label={copy.searchLabel}
            placeholder={copy.searchPlaceholder}
            maxLength={200}
            className={`h-[34px] w-full rounded-control border border-line bg-paper pr-3 pl-8 text-[13px] text-ink transition-colors placeholder:text-muted focus:border-ink ${SMOOTH}`}
            value={builder.query}
            onChange={(event) => builder.setQuery(event.target.value)}
          />
        </div>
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

function OutcomeMessage({ outcome, onReload }: Readonly<{ outcome: CreateOutcome; onReload: () => void }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  if (outcome.kind === "saved") {
    // <output> has the status role built in (Sonar S6819), so no role attribute is needed.
    return (
      <output className="flex animate-fade-up items-center gap-1.5 text-[13px] text-success-ink motion-reduce:animate-none">
        <Icon name="centang" size={14} />
        {copy.saved}
      </output>
    );
  }
  const box =
    "animate-fade-up space-y-2 rounded-control border border-danger/30 bg-danger-wash p-3 text-[13px] text-danger-strong motion-reduce:animate-none";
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
        ...(Object.keys(outcome.ineligible).length > 0 ? [copy.someIneligible] : []),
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
          <button type="button" className="cursor-pointer font-semibold underline" onClick={onReload}>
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

/**
 * Panel kanan Figma: Pemeriksaan, hasil Buat laporan, lalu tombol aksi. Di bawah xl pembungkusnya `contents`, jadi
 * kartu Pemeriksaan dan bilah tombol menjadi anak grid form; bilah tombol tetap menempel di bawah layar ponsel
 * sepanjang form (SCRUM-346 A4, AC5). Mulai xl panel menjadi satu kartu yang ikut menempel saat digulir.
 */
function CheckPanel({ builder }: Readonly<{ builder: ReportBuilder }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const headingId = useId();
  const actionWidth = "flex-1 sm:flex-none";
  return (
    <div className="contents xl:sticky xl:top-20 xl:block xl:rounded-control xl:border xl:border-line xl:bg-paper xl:p-5">
      <section
        aria-labelledby={headingId}
        className={`space-y-3 rounded-control border border-line bg-paper p-4 [animation-delay:180ms] sm:p-5 xl:rounded-none xl:border-0 xl:p-0 ${ENTER}`}
      >
        <h2 id={headingId} className="text-base font-semibold text-ink">
          {copy.checks}
        </h2>
        <ValidationPanel builder={builder} />
        {builder.outcome && <OutcomeMessage outcome={builder.outcome} onReload={builder.sessions.reload} />}
      </section>
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-row-reverse gap-2 border-t border-line bg-paper px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 xl:flex-col xl:pt-4">
        <button
          type="submit"
          disabled={!builder.canSubmit}
          className={`${buttonClasses()} ${actionWidth} active:enabled:scale-[0.98]`}
        >
          {builder.submitting && (
            <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          )}
          {builder.submitting ? copy.creating : copy.create}
        </button>
        <Link href="/reports/comparisons" className={`${buttonClasses({ variant: "ghost" })} ${actionWidth}`}>
          {text(CHROME, locale).cancel}
        </Link>
      </div>
    </div>
  );
}

function BuilderForm({ builder, role }: Readonly<{ builder: ReportBuilder; role: Role | null }>) {
  const locale = useLocale();
  const copy = COPY[locale];
  const [titleTouched, setTitleTouched] = useState(false);
  const titleMessage =
    builder.titleProblem === "TITLE_TOO_LONG" || (builder.titleProblem !== null && titleTouched)
      ? titleText(builder.titleProblem, locale)
      : undefined;
  const labelOptions = (["real_name", "code"] as const).map((mode): ChoiceOption<ProductLabelMode> => {
    const words = labelModeText(mode, locale);
    return { value: mode, label: words.label, reason: words.help };
  });

  return (
    <form
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start"
      onSubmit={(event) => {
        event.preventDefault();
        void builder.submit();
      }}
    >
      <div className="min-w-0 space-y-5">
        <FormCard id="laporan-judul" title={copy.sectionTitle} className={ENTER}>
          <FormField label={copy.titleLabel} hint={copy.titleHint} error={titleMessage} required>
            {(control) => (
              <Input
                {...control}
                type="text"
                placeholder={copy.titlePlaceholder}
                value={builder.title}
                onChange={(event) => builder.setTitle(event.target.value)}
                onBlur={() => setTitleTouched(true)}
                className={`transition-colors focus:border-ink ${SMOOTH}`}
              />
            )}
          </FormField>
        </FormCard>

        <FormCard id="laporan-sesi" title={copy.sectionSessions} className={`[animation-delay:60ms] ${ENTER}`}>
          <MeasurementFilterRow builder={builder} />
          <SessionPicker builder={builder} role={role} />
        </FormCard>

        <FormCard
          id="laporan-nilai"
          title={builder.canChooseLabel ? copy.sectionScopeLabel : copy.sectionScope}
          className={`[animation-delay:120ms] ${ENTER}`}
        >
          <ChoiceCards
            legend={copy.scopeLegend}
            hint={copy.scopeHint}
            name="score-scope"
            grid="sm:grid-cols-3"
            options={builder.scopeOptions.map((option) => ({
              value: option.scope,
              label: scoreScopeLabel(option.scope, locale),
              disabled: option.disabled,
              reason: option.reason,
            }))}
            value={builder.scoreScope}
            onChange={builder.setScoreScope}
          />
          {builder.canChooseLabel && (
            <div className="pt-2">
              <ChoiceCards
                legend={copy.labelLegend}
                hint={copy.labelHint}
                name="product-label"
                options={labelOptions}
                value={builder.productLabelMode}
                onChange={builder.setProductLabelMode}
              />
              <ProductLabelPreview
                mode={builder.productLabelMode}
                productNames={builder.picked.map((session) => session.product_name)}
              />
            </div>
          )}
        </FormCard>
      </div>

      <CheckPanel builder={builder} />
    </form>
  );
}

/**
 * Halaman pembuat laporan perbandingan (SCRUM-321, PBI-15; tata letak Figma SCRUM-401). Aturan dan state ada di
 * useReportBuilder dan lib/reports/builder; komponen ini hanya menampilkan. Opsi yang tidak boleh untuk peran ini
 * disembunyikan, tapi server tetap penjaganya (403 tetap ditampilkan dengan kalimat biasa).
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
        <p className="mt-1 text-sm text-muted">{copy.pageIntro}</p>
      </div>
      {/* Peran belum diketahui berarti belum ada jenis nilai yang boleh ditawarkan (allowedScoreScopes). */}
      {role === null && <LoadingState label={copy.loadingAccount} />}
      {role !== null && sessions.status === "loading" && <LoadingState label={copy.loadingSessions} />}
      {sessions.status === "error" && <ErrorState variant="card" message={sessions.message} onRetry={sessions.reload} />}
      {role !== null &&
        sessions.status === "ready" &&
        (sessions.data.length === 0 ? (
          <EmptyState title={copy.noSessionsTitle} description={copy.noSessionsBody} />
        ) : (
          <BuilderForm builder={builder} role={role} />
        ))}
    </div>
  );
}
