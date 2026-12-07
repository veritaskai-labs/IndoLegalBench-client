"use client";

import { useId, useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { both, fill, formatCount, messages } from "@/lib/i18n/locale";
import type { SuiteSelection } from "@/hooks/useSuiteSelection";
import type { Suite } from "@/types/suite";

const COPY = messages(both({
  suiteSearchLabel: ["Cari suite aktif", "Search active suites"],
  suiteSearchPlaceholder: ["Cari nama suite…", "Search suite name…"],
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
}));

type ActiveSuiteSelectorProps = {
  suites: readonly Suite[];
  selectedSuiteIds: readonly string[];
  onToggle: (suiteId: string) => void;
};

/**
 * Searchable active-suite multi-select list with selected-suite chips.
 * Keeps selected suites checked and visible as chips regardless of the active filter.
 */
export function ActiveSuiteSelector({
  suites,
  selectedSuiteIds,
  onToggle,
}: Readonly<ActiveSuiteSelectorProps>) {
  const copy = useText(COPY);
  const locale = useLocale();
  const suiteSearchId = useId();
  const [suiteQuery, setSuiteQuery] = useState("");

  const normalizedQuery = suiteQuery.trim().toLowerCase();
  const filteredSuites = useMemo(() => {
    if (!normalizedQuery) return suites;
    return suites.filter((suite) => suite.name.toLowerCase().includes(normalizedQuery));
  }, [suites, normalizedQuery]);

  const selectedSuites = useMemo(() => {
    const byId = new Map(suites.map((suite) => [suite.id, suite]));
    return selectedSuiteIds.map((id) => ({
      id,
      name: byId.get(id)?.name ?? id,
    }));
  }, [suites, selectedSuiteIds]);

  function handleResetSearch() {
    setSuiteQuery("");
    document.getElementById(suiteSearchId)?.focus();
  }

  return (
    <div>
      {suites.length > 0 && (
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
                  onClick: handleResetSearch,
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
                      onChange={() => onToggle(suite.id)}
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
                onClick={() => onToggle(suite.id)}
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
  );
}

export function SuiteBulkActions({
  selection,
  labels,
}: Readonly<{ selection: SuiteSelection; labels: { selectAll: string; clear: string } }>) {
  const { activeSuites } = selection;
  if (activeSuites.status !== "ready" || activeSuites.suites.length === 0) return null;
  return (
    <div className="flex gap-2 text-xs">
      <button type="button" onClick={selection.selectAll} className="text-accent-ink hover:text-ink font-medium">
        {labels.selectAll}
      </button>
      <span className="text-slate-300">|</span>
      <button type="button" onClick={selection.clear} className="text-slate-600 hover:text-slate-800 font-medium">
        {labels.clear}
      </button>
    </div>
  );
}
