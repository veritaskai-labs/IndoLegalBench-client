"use client";

import { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ProductSelect } from "@/components/providers/ProductSelect";
import { MeasurementSummaryCard } from "./MeasurementSummaryCard";
import { missingRequirementsText } from "@/lib/ui/disabledReason";
import { useSuites } from "@/hooks/useSuites";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { CHROME } from "@/lib/i18n/chrome";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { both, fill, formatCount, messages } from "@/lib/i18n/locale";
import { caseFilterLabel, measurementPurposeLabel } from "@/lib/runs/sessionDetail";
import {
  extractBudgetExceeded,
  getMeasurementSummary,
  measurementErrorMessage,
  startMeasurement,
} from "@/lib/measurements/measurementApi";
import type {
  CaseFilter,
  MeasurementPurpose,
  StartMeasurementRequest,
  SummaryResponse,
} from "@/types/measurement";

const COPY = messages(both({
  sessionTitle: ["1. Informasi Sesi", "1. Session details"],
  sessionHelp: ["Nama pengenal sesi dan penanda tujuan pengukuran.", "A name for the session and why the measurement is being run."],
  label: ["Nama / Label Sesi", "Session name"],
  labelPlaceholder: ["Contoh: Evaluasi Perdata v1.2", "Example: Civil evaluation v1.2"],
  labelHelp: ["Maksimal 200 karakter.", "200 characters at most."],
  purpose: ["Tujuan Sesi", "Session purpose"],
  purposeHelp: ["Pilih tujuan sesi untuk mengaktifkan tombol mulai.", "Choose a session purpose to enable the start button."],
  suiteTitle: ["2. Pilih Suite Kasus & Filter", "2. Choose case suites and a filter"],
  suiteHelp: ["Pilih satu atau beberapa suite, serta tentukan kumpulan kasus yang diikutsertakan.", "Choose one or more suites, and which cases to include."],
  selectAll: ["Pilih Semua", "Select all"],
  clear: ["Hapus Pilihan", "Clear selection"],
  suiteList: ["Daftar Suite Aktif", "Active suites"],
  suiteSearchLabel: ["Cari suite aktif", "Search active suites"],
  suiteSearchPlaceholder: ["Cari nama suite…", "Search suite name…"],
  suitesLoading: ["Memuat daftar suite…", "Loading suites…"],
  suitesFailed: ["Gagal memuat suite aktif.", "Could not load the active suites."],
  suitesEmpty: ["Tidak ada suite aktif yang tersedia.", "No active suite is available."],
  suitesNoMatchTitle: ["Tidak ada suite yang cocok", "No matching suites"],
  suitesNoMatchDescription: [
    "Ubah atau hapus kata kunci pencarian untuk melihat suite aktif lainnya.",
    "Change or clear the search keyword to see other active suites.",
  ],
  resetSearch: ["Reset pencarian", "Reset search"],
  selectedSuitesLabel: ["Suite terpilih", "Selected suites"],
  deselectSuite: ["Hapus pilihan {name}", "Deselect {name}"],
  selectedOne: ["{count} suite dipilih.", "{count} suite selected."],
  selectedMany: ["{count} suite dipilih.", "{count} suites selected."],
  filter: ["Filter Kasus", "Case filter"],
  filterHelp: ["Hanya kasus yang sudah disetujui (Approved) dan bertag sesuai filter yang akan diuji.", "Only approved cases with a tag that matches this filter will be tested."],
  productTitle: ["3. Pilih Produk AI Otomatis", "3. Choose an automatic AI product"],
  productHelp: ["Hanya produk AI aktif berjenis Otomatis yang dapat diuji (AC1).", "Only an active AI product of type Automatic can be tested."],
  productLabel: ["Pilih Produk AI", "Choose an AI product"],
  repeatTitle: ["4. Pengulangan", "4. Repetitions"],
  repeatHelp: ["Setiap kasus akan dikirim sebanyak jumlah pengulangan sebagai percakapan baru. LLM judge dipilih saat sesi dinilai.", "Each case is sent once per repetition, as a new conversation. The LLM judge is chosen when the session is graded."],
  repeatLabel: ["Jumlah Pengulangan (1–5)", "Repetitions (1–5)"],
  repeatHelpCount: ["Standar 3 kali (rentang 1 sampai 5).", "The usual number is 3 (from 1 to 5)."],
  repeatNote: ["Catatan:", "Note:"],
  repeatOnce: ["1x pengulangan disarankan hanya jika model berjalan dalam mode deterministik (temperature 0).", "One repetition is recommended only when the model runs in deterministic mode (temperature 0)."],
  costTitle: ["5. Ringkasan & Perkiraan Biaya", "5. Summary and cost estimate"],
  costHelp: ["Tinjau perkiraan biaya sebelum menekan Mulai (AC5).", "Review the estimated cost before starting."],
  calculating: ["Menghitung…", "Calculating…"],
  reviewCost: ["Tinjau Ringkasan Biaya", "Review cost summary"],
  start: ["Mulai Pengukuran", "Start measurement"],
  confirmTitle: ["Konfirmasi Mulai Pengukuran", "Confirm starting the measurement"],
  confirmLead: ["Pengukuran", "Measurement"],
  confirmMiddle: ["akan dijalankan sebanyak", "will run"],
  confirmCalls: ["{calls} panggilan", "{calls} AI calls"],
  confirmTail: ["({cases} kasus × {repeat} pengulangan). Sesi akan masuk ke antrean eksekusi sistem.", "({cases} cases × {repeat} repetitions). The session will join the system execution queue."],
  starting: ["Memulai…", "Starting…"],
  confirm: ["Ya, Mulai Pengukuran", "Yes, start the measurement"],
  created: ["Sesi pengukuran berhasil dibuat", "Measurement session created"],
  summaryFailed: ["Gagal memuat ringkasan pengukuran.", "Could not load the measurement summary."],
  startFailed: ["Gagal memulai pengukuran.", "Could not start the measurement."],
  needSuite: ["minimal satu suite", "at least one suite"],
  needProduct: ["produk AI", "an AI product"],
  needRepeat: ["jumlah pengulangan 1 sampai 5", "a repetition count from 1 to 5"],
  needLabel: ["label sesi", "a session label"],
  needPurpose: ["tujuan sesi", "a session purpose"],
  startingNow: ["Pengukuran sedang dimulai.", "The measurement is starting."],
  summaryLoading: ["Ringkasan biaya sedang dihitung.", "The cost summary is being calculated."],
  overBudget: ["Perkiraan biaya melebihi sisa anggaran produk.", "The estimated cost is over the product's remaining budget."],
  reviewFirst: ["Tinjau ringkasan biaya dulu untuk mengaktifkan tombol ini.", "Review the cost summary first to enable this button."],
}));

function openAsModal(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}

export function CreateMeasurementForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const copy = useText(COPY);
  const chrome = useText(CHROME);
  const locale = useLocale();

  const activeSuites = useSuites("active");

  // Step 1: Informasi Sesi
  const labelId = useId();
  const [label, setLabel] = useState("");
  const [purpose, setPurpose] = useState<MeasurementPurpose | "">("");

  // Step 2: Suite & Filter Kasus
  const suiteSearchId = useId();
  const [suiteQuery, setSuiteQuery] = useState("");
  const [selectedSuiteIds, setSelectedSuiteIds] = useState<string[]>([]);
  const [caseFilter, setCaseFilter] = useState<CaseFilter>("both");
  const normalizedSuiteQuery = suiteQuery.trim().toLowerCase();
  const filteredSuites = useMemo(() => {
    if (activeSuites.status !== "ready") return [];
    if (!normalizedSuiteQuery) return activeSuites.suites;
    return activeSuites.suites.filter((suite) =>
      suite.name.toLowerCase().includes(normalizedSuiteQuery),
    );
  }, [activeSuites.status, activeSuites.suites, normalizedSuiteQuery]);
  const selectedSuites = useMemo(() => {
    if (activeSuites.status !== "ready") return [];
    const byId = new Map(activeSuites.suites.map((suite) => [suite.id, suite]));
    return selectedSuiteIds.map((id) => ({
      id,
      name: byId.get(id)?.name ?? id,
    }));
  }, [activeSuites.status, activeSuites.suites, selectedSuiteIds]);

  // Step 3: Produk AI Otomatis
  const [productId, setProductId] = useState("");

  // Step 4: Pengulangan (LLM judge dipilih saat menilai, K-14)
  const [repeatCount, setRepeatCount] = useState<number | "">(3);
  const hasValidRepeat =
    typeof repeatCount === "number" && repeatCount >= 1 && repeatCount <= 5;

  // Step 5: Summary & Error State
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryFailure, setSummaryFailure] = useState<unknown>(null);
  const [budgetExceeded, setBudgetExceeded] = useState<ReturnType<typeof extractBudgetExceeded>>(null);
  const summaryRequestIdRef = useRef(0);

  // Step 6: Confirmation Dialog & Starting
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [startFailure, setStartFailure] = useState<unknown>(null);
  const summaryError =
    summaryFailure === null ? null : measurementErrorMessage(summaryFailure, copy.summaryFailed);
  const startError =
    startFailure === null ? null : measurementErrorMessage(startFailure, copy.startFailed);

  // Invalidate summary if relevant inputs change
  function invalidateSummary() {
    summaryRequestIdRef.current += 1;
    setIsSummaryLoading(false);
    if (summary !== null || budgetExceeded !== null || summaryFailure !== null) {
      setSummary(null);
      setBudgetExceeded(null);
      setSummaryFailure(null);
    }
  }

  function handleSuiteToggle(suiteId: string) {
    invalidateSummary();
    setSelectedSuiteIds((prev) =>
      prev.includes(suiteId) ? prev.filter((id) => id !== suiteId) : [...prev, suiteId],
    );
  }

  function handleSelectAllSuites() {
    /* v8 ignore next */
    if (activeSuites.status !== "ready") return;
    invalidateSummary();
    setSelectedSuiteIds(activeSuites.suites.map((s) => s.id));
  }

  function handleClearSuites() {
    invalidateSummary();
    setSelectedSuiteIds([]);
  }

  function handleResetSuiteSearch() {
    setSuiteQuery("");
    document.getElementById(suiteSearchId)?.focus();
  }

  async function handleFetchSummary() {
    /* v8 ignore next */
    if (selectedSuiteIds.length === 0 || !productId || !hasValidRepeat) return;

    const currentRequestId = ++summaryRequestIdRef.current;
    setIsSummaryLoading(true);
    setSummaryFailure(null);
    setBudgetExceeded(null);

    try {
      const result = await getMeasurementSummary({
        suite_ids: selectedSuiteIds,
        case_filter: caseFilter,
        repeat_count: repeatCount,
        product_id: productId,
      });
      if (summaryRequestIdRef.current === currentRequestId) {
        setSummary(result);
      }
    } catch (err: unknown) {
      if (summaryRequestIdRef.current === currentRequestId) {
        const budgetInfo = extractBudgetExceeded(err);
        if (budgetInfo) {
          setBudgetExceeded(budgetInfo);
        } else {
          setSummaryFailure(err);
        }
      }
    } finally {
      if (summaryRequestIdRef.current === currentRequestId) {
        setIsSummaryLoading(false);
      }
    }
  }

  async function handleStart() {
    /* v8 ignore next */
    if (
      !label.trim() ||
      selectedSuiteIds.length === 0 ||
      !productId ||
      !purpose ||
      !hasValidRepeat
    )
      return;

    setIsStarting(true);
    setStartFailure(null);

    try {
      const payload: StartMeasurementRequest = {
        suite_ids: selectedSuiteIds,
        case_filter: caseFilter,
        repeat_count: repeatCount,
        product_id: productId,
        label: label.trim(),
        purpose,
      };

      const res = await startMeasurement(payload);
      showToast(copy.created);
      setIsConfirmOpen(false);
      router.push(`/runs/${res.session_id}`);
    } catch (err: unknown) {
      const budgetInfo = extractBudgetExceeded(err);
      if (budgetInfo) {
        setBudgetExceeded(budgetInfo);
        setIsConfirmOpen(false);
      } else {
        setStartFailure(err);
      }
    } finally {
      setIsStarting(false);
    }
  }

  const choiceRequirements = [
    [copy.needSuite, selectedSuiteIds.length > 0],
    [copy.needProduct, Boolean(productId)],
    [copy.needRepeat, hasValidRepeat],
  ] as const;
  const missingChoices = missingRequirementsText(choiceRequirements, locale);
  const canRequestSummary = missingChoices === null;
  const summaryBlockedReason = isSummaryLoading ? null : missingChoices;
  const startBlockedReason =
    missingRequirementsText(
      [
        [copy.needLabel, label.trim().length > 0],
        [copy.needPurpose, Boolean(purpose)],
        ...choiceRequirements,
      ],
      locale,
    ) ?? startStateReason();
  const canStart = startBlockedReason === null;
  function startStateReason(): string | null {
    if (isStarting) return copy.startingNow;
    if (isSummaryLoading) return copy.summaryLoading;
    if (budgetExceeded !== null) return copy.overBudget;
    if (summary === null) return copy.reviewFirst;
    return null;
  }
  const summaryReasonId = useId();
  const startReasonId = useId();

  return (
    <div className="space-y-6">
      {/* Langkah 1: Informasi Sesi */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <header className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {copy.sessionTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {copy.sessionHelp}
          </p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={labelId} className="block text-sm font-medium text-slate-700">
              {copy.label} <span className="text-red-500">*</span>
            </label>
            <input
              id={labelId}
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={copy.labelPlaceholder}
              maxLength={200}
              required
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <p className="mt-1 text-xs text-slate-500">{copy.labelHelp}</p>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">
              {copy.purpose} <span className="text-red-500">*</span>
            </span>
            <div className="mt-2 flex flex-wrap gap-3">
              {(["official", "trial"] as const).map((p) => {
                const isSelected = purpose === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPurpose(p)}
                    aria-pressed={isSelected}
                    className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "border-accent bg-accent-wash text-accent-ink font-semibold shadow-xs"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {measurementPurposeLabel(p, locale)}
                  </button>
                );
              })}
            </div>
            {!purpose && (
              <p className="mt-1.5 text-xs text-slate-500">
                {copy.purposeHelp}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Langkah 2: Suite & Filter Kasus */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <header className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {copy.suiteTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {copy.suiteHelp}
            </p>
          </div>
          {activeSuites.status === "ready" && activeSuites.suites.length > 0 && (
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={handleSelectAllSuites}
                className="text-accent-ink hover:text-ink font-medium"
              >
                {copy.selectAll}
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={handleClearSuites}
                className="text-slate-600 hover:text-slate-800 font-medium"
              >
                {copy.clear}
              </button>
            </div>
          )}
        </header>

        <div className="space-y-4">
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">
              {copy.suiteList} <span className="text-red-500">*</span>
            </span>

            {activeSuites.status === "loading" && (
              <div
                data-testid="suites-loading"
                className="rounded-md border border-slate-200 p-4 text-center text-sm text-slate-500"
              >
                <span
                  aria-hidden="true"
                  className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-accent align-middle"
                />
                <span>{copy.suitesLoading}</span>
              </div>
            )}

            {activeSuites.status === "error" && (
              <div
                data-testid="suites-error"
                className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex justify-between items-center"
              >
                <span>{copy.suitesFailed}</span>
                <button
                  type="button"
                  onClick={activeSuites.reload}
                  className="font-medium underline hover:text-red-900"
                >
                  {chrome.retry}
                </button>
              </div>
            )}

            {activeSuites.status === "ready" && activeSuites.suites.length === 0 && (
              <p
                data-testid="suites-empty"
                className="rounded-md border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500"
              >
                {copy.suitesEmpty}
              </p>
            )}

            {activeSuites.status === "ready" && activeSuites.suites.length > 0 && (
              <div className="space-y-2">
                <label htmlFor={suiteSearchId} className="relative block w-full">
                  <span className="sr-only">{copy.suiteSearchLabel}</span>
                  <Icon
                    name="cari"
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
                  />
                  <Input
                    id={suiteSearchId}
                    type="search"
                    value={suiteQuery}
                    onChange={(e) => setSuiteQuery(e.target.value)}
                    placeholder={copy.suiteSearchPlaceholder}
                    maxLength={200}
                    className="pl-9"
                  />
                </label>

                {filteredSuites.length === 0 ? (
                  <div
                    data-testid="suites-search-empty"
                    className="rounded-control border border-line bg-paper"
                  >
                    <EmptyState
                      className="py-6"
                      title={copy.suitesNoMatchTitle}
                      description={copy.suitesNoMatchDescription}
                      action={{
                        label: copy.resetSearch,
                        onClick: handleResetSuiteSearch,
                      }}
                    />
                  </div>
                ) : (
                  <div
                    data-testid="suites-list"
                    className="max-h-48 overflow-y-auto rounded-control border border-line bg-paper divide-y divide-line-soft"
                  >
                    {filteredSuites.map((suite) => {
                      const isChecked = selectedSuiteIds.includes(suite.id);
                      return (
                        <label
                          key={suite.id}
                          className="flex cursor-pointer items-center gap-3 p-3 hover:bg-surface-hover transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleSuiteToggle(suite.id)}
                            className="rounded-tag border-line text-accent-ink accent-ink"
                          />
                          <span className="min-w-0 flex-1 break-words font-medium text-ink">
                            {suite.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {selectedSuites.length > 0 && (
              <ul
                data-testid="selected-suites-chips"
                aria-label={copy.selectedSuitesLabel}
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {selectedSuites.map((suite) => (
                  <li
                    key={suite.id}
                    className="inline-flex max-w-full items-center gap-1 rounded-tag border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                  >
                    <span className="truncate">{suite.name}</span>
                    <button
                      type="button"
                      onClick={() => handleSuiteToggle(suite.id)}
                      aria-label={fill(copy.deselectSuite, { name: suite.name })}
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-tag p-0.5 text-muted transition-colors hover:bg-surface-press hover:text-ink"
                    >
                      <Icon name="silang" size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1.5 text-xs text-slate-500">
              {fill(selectedSuiteIds.length === 1 ? copy.selectedOne : copy.selectedMany, {
                count: formatCount(selectedSuiteIds.length, locale),
              })}
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700">
              {copy.filter} <span className="text-red-500">*</span>
            </span>
            <div className="mt-2 flex flex-wrap gap-3">
              {(["both", "dev", "test"] as const).map((cf) => {
                const isSelected = caseFilter === cf;
                return (
                  <button
                    key={cf}
                    type="button"
                    onClick={() => {
                      invalidateSummary();
                      setCaseFilter(cf);
                    }}
                    aria-pressed={isSelected}
                    className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "border-accent bg-accent-wash text-accent-ink font-semibold shadow-xs"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {caseFilterLabel(cf, locale)}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {copy.filterHelp}
            </p>
          </div>
        </div>
      </section>

      {/* Langkah 3: Pilih Produk AI Otomatis */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <header className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {copy.productTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {copy.productHelp}
          </p>
        </header>

        <div>
          <ProductSelect
            label={copy.productLabel}
            purpose="automatic_run"
            value={productId}
            onChange={(id) => {
              invalidateSummary();
              setProductId(id);
            }}
          />
        </div>
      </section>

      {/* Langkah 4: Pengulangan */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <header className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {copy.repeatTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {copy.repeatHelp}
          </p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="repeat-count-input" className="block text-sm font-medium text-slate-700">
              {copy.repeatLabel} <span className="text-red-500">*</span>
            </label>
            <input
              id="repeat-count-input"
              type="number"
              min={1}
              max={5}
              value={repeatCount}
              onChange={(e) => {
                invalidateSummary();
                const raw = e.target.value;
                if (raw === "") {
                  setRepeatCount("");
                  return;
                }
                let val = Number.parseInt(raw, 10);
                if (raw.length > 1) {
                  const lastDigit = Number.parseInt(raw.slice(-1), 10);
                  if (!Number.isNaN(lastDigit) && lastDigit >= 1 && lastDigit <= 5) {
                    val = lastDigit;
                  }
                }
                setRepeatCount(Number.isNaN(val) ? 3 : Math.min(5, Math.max(1, val)));
              }}
              onBlur={() => {
                if (
                  repeatCount === "" ||
                  typeof repeatCount !== "number" ||
                  Number.isNaN(repeatCount)
                ) {
                  setRepeatCount(3);
                }
              }}
              required
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <p className="mt-1 text-xs text-slate-500">{copy.repeatHelpCount}</p>

            {hasValidRepeat && repeatCount === 1 && (
              <div
                data-testid="repeat-single-warning"
                className="mt-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800"
              >
                <strong>{copy.repeatNote}</strong> {copy.repeatOnce}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Langkah 5: Ringkasan & Perkiraan Biaya */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <header className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {copy.costTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {copy.costHelp}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={handleFetchSummary}
              disabled={!canRequestSummary || isSummaryLoading}
              aria-describedby={summaryBlockedReason ? summaryReasonId : undefined}
              className="rounded-md border border-accent bg-white px-4 py-2 text-sm font-semibold text-accent-ink shadow-xs hover:bg-accent-wash disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSummaryLoading ? copy.calculating : copy.reviewCost}
            </button>
            {summaryBlockedReason && (
              <p id={summaryReasonId} className="text-right text-xs text-ink-soft">
                {summaryBlockedReason}
              </p>
            )}
          </div>
        </header>

        <MeasurementSummaryCard
          summary={summary}
          isLoading={isSummaryLoading}
          errorMessage={summaryError}
          budgetExceeded={budgetExceeded}
        />
      </section>

      {/* Tombol Aksi Bawah */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={() => router.push("/runs")}
          className="rounded-md border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50"
        >
          {chrome.cancel}
        </button>

        <div className="flex min-w-0 flex-1 flex-wrap-reverse items-center justify-end gap-x-3 gap-y-2">
          {startBlockedReason && (
            <p id={startReasonId} className="min-w-0 max-w-sm text-right text-xs text-ink-soft">
              {startBlockedReason}
            </p>
          )}
          <button
            type="button"
            onClick={() => setIsConfirmOpen(true)}
            disabled={!canStart}
            aria-describedby={startBlockedReason ? startReasonId : undefined}
            className="shrink-0 rounded-md bg-ink px-5 py-2 text-sm font-semibold text-paper shadow-xs hover:bg-ink-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copy.start}
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {isConfirmOpen && (
        <dialog
          ref={openAsModal}
          onCancel={(e) => {
            e.preventDefault();
            if (!isStarting) {
              setIsConfirmOpen(false);
            }
          }}
          aria-labelledby="confirm-modal-title"
          data-testid="start-confirm-dialog"
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-lg backdrop:bg-slate-900/40 space-y-4"
        >
          <h3 id="confirm-modal-title" className="text-lg font-semibold text-slate-900">
            {copy.confirmTitle}
          </h3>

          {summary && (
            <p className="text-sm text-slate-600">
              {copy.confirmLead} <strong className="text-slate-900">&quot;{label.trim()}&quot;</strong>{" "}
              {copy.confirmMiddle}{" "}
              <strong>{fill(copy.confirmCalls, { calls: formatCount(summary.total_calls, locale) })}</strong>{" "}
              {fill(copy.confirmTail, {
                cases: formatCount(summary.case_count, locale),
                repeat: formatCount(Number(repeatCount), locale),
              })}
            </p>
          )}

          {startError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              {startError}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsConfirmOpen(false)}
              disabled={isStarting}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {chrome.cancel}
            </button>
            <button
              type="button"
              onClick={handleStart}
              disabled={isStarting}
              className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-ink-hover disabled:opacity-50"
            >
              {isStarting ? copy.starting : copy.confirm}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
