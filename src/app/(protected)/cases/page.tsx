"use client";

import { useLanguage } from "@/i18n/useLanguage";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CasePreviewDrawer } from "@/components/cases/CasePreviewDrawer";
import { CaseStatusBadge } from "@/components/cases/CaseStatusBadge";
import { DuplicateCaseDialog } from "@/components/cases/DuplicateCaseDialog";
import { SplitTagBadge } from "@/components/cases/SplitTagBadge";
import { SuiteCaseNav } from "@/components/cases/SuiteCaseNav";
import { Button, buttonClasses, type Column, DataTable, EmptyState, ErrorState, Icon, Input, LoadingState } from "@/components/ui";
import { Pager } from "@/components/ui/Pager";
import { useAsyncResource } from "@/hooks/useAsyncResource";
import { useAuth } from "@/hooks/useAuth";
import { useSuites } from "@/hooks/useSuites";
import {
  DEFAULT_CASE_SORT,
  isCaseSortColumn,
  listDirectoryCases,
  type CaseDirectoryQuery,
  type CaseDirectoryRow,
  type CaseDirectorySort,
} from "@/lib/cases/caseDirectory";
import { caseEditPath } from "@/lib/cases/casePaths";
import { CASE_STATUS_LABEL } from "@/lib/cases/caseStatus";
import { canCreateCase } from "@/lib/cases/permissions";
import { formatLastModified, formatWib } from "@/lib/datetime/formatWib";
import type { SortState } from "@/lib/ui/tableModel";
import type { CaseStatus } from "@/types/case";

/** The page always asks with a sort, so unlike the API query it is never left out here. */
type CaseListRequest = CaseDirectoryQuery & { sort: CaseDirectorySort };

const FIRST_PAGE: CaseListRequest = { q: "", status: "", suiteId: "", page: 1, sort: DEFAULT_CASE_SORT };

export default function CasesPage() {
  useLanguage();
  const auth = useAuth();
  if (auth.status !== "authenticated") return <LoadingState />;
  if (!canCreateCase(auth.user.role)) {
    return (
      <div className="space-y-4">
        <ErrorState message="Anda tidak memiliki izin untuk melihat daftar kasus ini." />
        <Link href={auth.user.role === "developer_ai" ? "/suites" : "/reports"} className="text-sm font-medium text-indigo-700">
          Kembali
        </Link>
      </div>
    );
  }
  return <CaseDirectory />;
}

function CaseDirectory() {
  const router = useRouter();
  const active = useSuites("active");
  const archived = useSuites("archived");
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState(FIRST_PAGE);
  const [preview, setPreview] = useState<CaseDirectoryRow | null>(null);
  const [copy, setCopy] = useState<CaseDirectoryRow | null>(null);
  const [listRevision, setListRevision] = useState(0);
  const refreshSuites = () => { active.reload(); archived.reload(); };
  const changePage = useCallback((page: number) => {
    setRequest((current) => ({ ...current, page }));
  }, []);
  // The server sorts, so a new sort asks for page one of the new order; keyword and filters stay.
  const changeSort = useCallback((next: SortState) => {
    const { key, direction } = next;
    if (!isCaseSortColumn(key)) return;
    setRequest((current) => ({ ...current, sort: { key, direction }, page: 1 }));
  }, []);

  useEffect(() => {
    const keyword = query.trim();
    const timer = setTimeout(() => {
      setRequest((current) => current.q === keyword ? current : { ...current, q: keyword, page: 1 });
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const suites = [...active.suites, ...archived.suites];
  const suitesReady = active.status === "ready" && archived.status === "ready";
  const suitesFailed = active.status === "error" || archived.status === "error";
  const canReset = Boolean(query.trim() || request.q || request.status || request.suiteId);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-4xl leading-10 text-ink">Suite dan kasus</h1>
        <p className="mt-2 text-sm text-muted">
          Cari, pratinjau, dan duplikasi kasus uji hukum dari seluruh suite.
        </p>
      </header>

      <SuiteCaseNav current="/cases" />

      <div className="space-y-3">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Cari kasus</span>
          <Icon
            name="cari"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <Input
            id="case-directory-keyword"
            type="search"
            maxLength={200}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari ID atau judul kasus"
            className="pl-9"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-ink-soft">Filter Status:</span>
              <fieldset
                className="m-0 flex min-w-0 flex-wrap items-center gap-1.5 border-0 p-0"
                aria-label="Filter status kasus"
              >
                <button
                  type="button"
                  aria-pressed={request.status === ""}
                  onClick={() => setRequest((current) => ({ ...current, status: "", page: 1 }))}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    request.status === ""
                      ? "border-accent bg-accent-wash font-semibold text-accent-ink"
                      : "border-line bg-paper text-ink-soft hover:bg-surface"
                  }`}
                >
                  Semua
                </button>
                {Object.entries(CASE_STATUS_LABEL).map(([value, label]) => {
                  const selected = request.status === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setRequest((current) => ({
                          ...current,
                          status: value as CaseStatus,
                          page: 1,
                        }))
                      }
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        selected
                          ? "border-accent bg-accent-wash font-semibold text-accent-ink"
                          : "border-line bg-paper text-ink-soft hover:bg-surface"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </fieldset>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="case-directory-suite" className="text-xs font-medium text-ink-soft">
                Pilih suite
              </label>
              <div className="relative">
                <select
                  id="case-directory-suite"
                  value={request.suiteId}
                  onChange={(event) => {
                    const suiteId = event.target.value;
                    setRequest((current) => ({ ...current, suiteId, page: 1 }));
                  }}
                  disabled={!suitesReady}
                  className="h-8 min-w-0 appearance-none rounded-control border border-line bg-paper pl-3 pr-9 text-xs text-ink disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-disabled-ink"
                >
                  <option value="">Semua suite</option>
                  {request.suiteId && !suites.some(({ id }) => id === request.suiteId) && (
                    <option value={request.suiteId}>Suite tidak tersedia</option>
                  )}
                  {suites.map((suite) => (
                    <option key={suite.id} value={suite.id}>
                      {suite.name}
                      {suite.status === "archived" ? " (Arsip)" : ""}
                    </option>
                  ))}
                </select>
                <svg
                  aria-hidden="true"
                  width={14}
                  height={14}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              // The order is not a filter, so it stays.
              setRequest((current) => ({ ...FIRST_PAGE, sort: current.sort }));
            }}
            disabled={!canReset}
          >
            Reset filter
          </Button>
        </div>
      </div>
      {suitesFailed && <ErrorState message="Gagal memuat daftar suite." onRetry={refreshSuites} />}
      <CaseResults
        request={request}
        revision={listRevision}
        onPageChange={changePage}
        onSortChange={changeSort}
        onPreview={setPreview}
        onDuplicate={setCopy}
      />
      {preview && (
        <CasePreviewDrawer
          row={preview}
          onClose={() => setPreview(null)}
          onDuplicate={preview.suite_archived ? undefined : () => setCopy(preview)}
        />
      )}
      {copy && (
        <DuplicateCaseDialog
          row={copy}
          onClose={(afterError) => {
            setCopy(null);
            if (afterError) {
              setPreview(null);
              refreshSuites();
              setListRevision((revision) => revision + 1);
            }
          }}
          onDone={(id) => { setCopy(null); setPreview(null); router.push(caseEditPath(id)); }}
        />
      )}
    </div>
  );
}

function buildCaseColumns(
  onPreview: (row: CaseDirectoryRow) => void,
  onDuplicate: (row: CaseDirectoryRow) => void,
): Column<CaseDirectoryRow>[] {
  return [
    {
      key: "case_code",
      header: "ID Kasus",
      sortable: true,
      cell: (row) => <span className="font-mono text-xs font-semibold text-ink">{row.case_code}</span>,
    },
    {
      key: "title",
      header: "Judul Pertanyaan",
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-ink">
          {row.title || "Kasus tanpa judul"}
        </span>
      ),
    },
    {
      key: "suite_name",
      header: "Suite",
      sortable: true,
      cell: (row) => (
        <span className="text-ink-soft">
          {row.suite_name}
          {row.suite_archived && <span className="block text-xs text-muted">Arsip</span>}
        </span>
      ),
    },
    {
      key: "split_tag",
      header: "Tag",
      sortable: true,
      cell: (row) => <SplitTagBadge tag={row.split_tag} />,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => <CaseStatusBadge status={row.status} />,
    },
    {
      key: "updated_at",
      header: "Terakhir Kali Diubah",
      sortable: true,
      cell: (row) => (
        <span title={formatWib(row.updated_at)} className="text-ink-soft">
          {formatLastModified(row.updated_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      cell: (row) => (
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label={`Pratinjau ${row.case_code}`}
            onClick={() => onPreview(row)}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            Pratinjau
          </button>
          <Link
            href={caseEditPath(row.id)}
            aria-label={`Buka editor ${row.case_code}`}
            title={`Buka editor kasus ${row.case_code}`}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            Buka editor
          </Link>
          {!row.suite_archived && (
            <button
              type="button"
              aria-label={`Duplikat ${row.case_code}`}
              onClick={() => onDuplicate(row)}
              className="inline-flex h-8 cursor-pointer items-center justify-center rounded-control px-3 text-[13px] font-medium text-accent-ink transition-colors hover:bg-accent-wash"
            >
              Duplikat
            </button>
          )}
        </div>
      ),
    },
  ];
}

function CaseResults({ request, revision, onPageChange, onSortChange, onPreview, onDuplicate }: Readonly<{
  request: CaseListRequest;
  revision: number;
  onPageChange: (page: number) => void;
  onSortChange: (sort: SortState) => void;
  onPreview: (row: CaseDirectoryRow) => void;
  onDuplicate: (row: CaseDirectoryRow) => void;
}>) {
  const resource = useAsyncResource(
    JSON.stringify([revision, request.q, request.status, request.suiteId, request.page, request.sort]),
    () => listDirectoryCases(request),
    () => "Gagal memuat daftar kasus.",
  );
  // Keep the last rows that loaded, so a new sort or page keeps the table (and the focus on its header) on screen.
  const [shown, setShown] = useState<Awaited<ReturnType<typeof listDirectoryCases>> | null>(null);
  if (resource.status === "ready" && resource.data !== shown) setShown(resource.data);
  if (resource.status === "error" && shown !== null) setShown(null);

  const lastPage = resource.status === "ready" ? Math.max(1, Math.ceil(resource.data.total / resource.data.size)) : 1;
  const pastEnd = resource.status === "ready" && request.page > lastPage;
  useEffect(() => {
    if (pastEnd) onPageChange(lastPage);
  }, [pastEnd, lastPage, onPageChange]);

  const columns = useMemo<Column<CaseDirectoryRow>[]>(
    () => buildCaseColumns(onPreview, onDuplicate),
    [onDuplicate, onPreview],
  );

  if (resource.status === "error") return <ErrorState message={resource.message} onRetry={resource.reload} />;
  if (shown === null || pastEnd) return <LoadingState label="Memuat kasus…" />;

  const { items, total, page } = shown;
  const busy = resource.status === "loading";
  const filtered = Boolean(request.q || request.status || request.suiteId);

  return (
    <div className="space-y-3">
      <output className="block text-[13px] text-muted">{total} kasus</output>
      {items.length === 0 ? (
        <div className="rounded-control border border-line bg-paper">
          <EmptyState title={filtered ? "Tidak ada kasus yang sesuai" : "Belum ada kasus"}
            description={filtered ? "Ubah kata kunci atau filter untuk melihat hasil lain." : "Kasus yang ditambahkan ke suite akan muncul di sini."}
          />
        </div>
      ) : (
        <div className="[&_th:first-child]:pl-4 [&_td:first-child]:pl-4 [&_th:last-child]:w-px [&_th:last-child]:pr-4 [&_td:last-child]:w-px [&_td:last-child]:pr-4 [&_td:last-child]:whitespace-nowrap">
          <DataTable
            columns={columns}
            rows={items}
            rowKey={(row) => row.id}
            pageSize={20}
            caption="Daftar kasus"
            controlledSort={request.sort}
            onSortChange={onSortChange}
            busy={busy}
          />
        </div>
      )}
      {lastPage > 1 && <Pager page={page} lastPage={lastPage} onPageChange={onPageChange} />}
    </div>
  );
}
