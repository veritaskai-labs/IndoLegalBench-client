"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Badge,
  buttonClasses,
  type Column,
  DataTable,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  LoadingSkeleton,
} from "@/components/ui";
import { formatRelativeTime, formatWib, formatWibDate } from "@/lib/datetime/formatWib";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import type { Suite } from "@/types/suite";

const COPY = messages(both({
  active: ["Aktif", "Active"],
  archived: ["Arsip", "Archived"],
  empty: ["Kosong", "Empty"],
  name: ["Nama", "Name"],
  description: ["Deskripsi", "Description"],
  caseCount: ["Jumlah kasus", "Case count"],
  status: ["Status", "Status"],
  created: ["Tanggal dibuat", "Created"],
  updated: ["Terakhir diubah", "Last changed"],
  actions: ["Aksi", "Actions"],
  createCase: ["Buat Kasus", "Create case"],
  createCaseIn: ["Buat Kasus di {name}", "Create case in {name}"],
  openLabel: ["Buka {name}", "Open {name}"],
  openTip: ["Buka suite", "Open suite"],
  editLabel: ["Ubah {name}", "Edit {name}"],
  editTip: ["Ubah judul atau deskripsi suite", "Edit the suite title or description"],
  activateLabel: ["Aktifkan {name}", "Activate {name}"],
  archiveLabel: ["Arsipkan {name}", "Archive {name}"],
  activateTip: ["Aktifkan suite", "Activate suite"],
  archiveTip: ["Arsipkan suite", "Archive suite"],
  removeLabel: ["Hapus {name}", "Remove {name}"],
  removeTip: ["Hapus suite", "Remove suite"],
  loadFailed: ["Gagal memuat daftar suite.", "Could not load the suite list."],
  noMatchTitle: ["Tidak ada suite yang cocok", "No matching suites"],
  noMatchDescription: ["Tidak ada suite yang cocok dengan kata kunci pencarian.", "No suite matches the search."],
  resetSearch: ["Reset pencarian", "Reset search"],
  emptyTitle: ["Belum ada suite", "No suites yet"],
  emptyDescription: ["Buat suite untuk mulai mengelompokkan kasus.", "Create a suite to start grouping cases."],
  caption: ["Daftar suite", "Suite list"],
}));

type SuiteCopy = (typeof COPY)["id"];

type Props = {
  status: "loading" | "ready" | "error";
  suites: Suite[];
  /** Key that resets pagination when the active filter/tab changes (e.g. status + search). */
  filterKey?: string;
  isFiltered?: boolean;
  onResetSearch?: () => void;
  /** Hanya author dan admin yang boleh membuat kasus. */
  canCreateCase?: boolean;
  /** Developer AI hanya membaca suite, jadi kolom Aksi disembunyikan (SCRUM-184). */
  canManage?: boolean;
  onRetry: () => void;
  onEdit: (suite: Suite) => void;
  onDelete: (suite: Suite) => void;
  onArchive: (suite: Suite) => void;
};

function renderStatusBadge(status: string, copy: SuiteCopy) {
  if (status === "active") {
    return (
      <Badge tone="green" dot>
        {copy.active}
      </Badge>
    );
  }
  if (status === "archived") {
    return (
      <Badge tone="gray" dot>
        {copy.archived}
      </Badge>
    );
  }
  return <Badge tone="gray">{status}</Badge>;
}

type RowHandlers = Readonly<{
  onEdit: (suite: Suite) => void;
  onArchive: (suite: Suite) => void;
  onDelete: (suite: Suite) => void;
}>;

/** Text button that opens the create case flow of one suite. */
function CreateCaseLink({ suite, href, copy }: Readonly<{ suite: Suite; href: string; copy: SuiteCopy }>) {
  return (
    // The visible text starts the accessible name, and the suite name keeps rows apart for screen readers.
    <Link
      href={href}
      aria-label={fill(copy.createCaseIn, { name: suite.name })}
      className={`${buttonClasses({ variant: "ghost", size: "sm" })} mr-1.5 shrink-0`}
    >
      <Icon name="tambah" size={14} />
      <span>{copy.createCase}</span>
    </Link>
  );
}

/** The Aksi cell of one row: Buat Kasus, open, then the managing icons with delete last. */
function SuiteActions({
  suite,
  copy,
  canCreateCase,
  canManage,
  onEdit,
  onArchive,
  onDelete,
}: Readonly<{ suite: Suite; copy: SuiteCopy; canCreateCase: boolean; canManage: boolean }> & RowHandlers) {
  const suiteHref = `/suites/${encodeURIComponent(suite.id)}`;
  const isActive = suite.status === "active";
  const isArchived = suite.status === "archived";

  return (
    <div className="flex items-center justify-end gap-0.5">
      {canManage && canCreateCase && isActive && <CreateCaseLink suite={suite} href={`${suiteHref}/cases/new`} copy={copy} />}
      <IconButton icon="tinjauan" href={suiteHref} label={fill(copy.openLabel, { name: suite.name })} tooltip={copy.openTip} />
      {canManage && (
        <>
          <IconButton icon="manual" label={fill(copy.editLabel, { name: suite.name })} tooltip={copy.editTip} onClick={() => onEdit(suite)} />
          <IconButton
            icon={isArchived ? "aktifkan" : "arsipkan"}
            label={fill(isArchived ? copy.activateLabel : copy.archiveLabel, { name: suite.name })}
            tooltip={isArchived ? copy.activateTip : copy.archiveTip}
            onClick={() => onArchive(suite)}
          />
          {isActive && (
            <IconButton icon="hapus" label={fill(copy.removeLabel, { name: suite.name })} tooltip={copy.removeTip} tone="danger" onClick={() => onDelete(suite)} />
          )}
        </>
      )}
    </div>
  );
}

function buildSuiteColumns({
  copy,
  canCreateCase,
  canManage,
  onEdit,
  onArchive,
  onDelete,
}: Readonly<{
  copy: SuiteCopy;
  canCreateCase: boolean;
  canManage: boolean;
}> & RowHandlers): Column<Suite>[] {
  const base: Column<Suite>[] = [
    {
      key: "name",
      header: copy.name,
      sortable: true,
      cell: (suite) => (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-ink">{suite.name}</span>
          {suite.is_empty && <Badge tone="amber">{copy.empty}</Badge>}
        </div>
      ),
    },
    {
      key: "description",
      header: copy.description,
      cell: (suite) => (
        <span className="text-ink-soft">{suite.description ?? "—"}</span>
      ),
    },
    {
      key: "case_count",
      header: copy.caseCount,
      sortable: true,
      cell: (suite) => (
        <span className="tabular-nums text-ink-soft">{suite.case_count}</span>
      ),
    },
    {
      key: "status",
      header: copy.status,
      cell: (suite) => renderStatusBadge(suite.status, copy),
    },
    {
      key: "created_at",
      header: copy.created,
      sortable: true,
      sortValue: (suite) => suite.created_at,
      cell: (suite) => (
        <span title={formatWib(suite.created_at)} className="text-ink-soft">
          {formatWibDate(suite.created_at)}
        </span>
      ),
    },
    {
      key: "updated_at",
      header: copy.updated,
      sortable: true,
      sortValue: (suite) => suite.updated_at,
      cell: (suite) => (
        <span title={formatWib(suite.updated_at)} className="text-ink-soft">
          {formatRelativeTime(suite.updated_at)}
        </span>
      ),
    },
  ];

  base.push({
    key: "actions",
    header: copy.actions,
    cell: (suite) => (
      <SuiteActions
        suite={suite}
        copy={copy}
        canCreateCase={canCreateCase}
        canManage={canManage}
        onEdit={onEdit}
        onArchive={onArchive}
        onDelete={onDelete}
      />
    ),
  });

  return base;
}

export function SuiteList({
  status,
  suites,
  filterKey,
  isFiltered = false,
  onResetSearch,
  canCreateCase = false,
  canManage = true,
  onRetry,
  onEdit,
  onDelete,
  onArchive,
}: Readonly<Props>) {
  const copy = useText(COPY);
  const columns = useMemo<Column<Suite>[]>(
    () =>
      buildSuiteColumns({
        copy,
        canCreateCase,
        canManage,
        onEdit,
        onArchive,
        onDelete,
      }),
    [canCreateCase, canManage, copy, onArchive, onDelete, onEdit],
  );

  if (status === "loading") {
    return (
      <table className="w-full text-left text-sm">
        <tbody>
          <LoadingSkeleton variant="table" rows={3} columns={5} />
        </tbody>
      </table>
    );
  }

  if (status === "error") {
    return (
      <ErrorState
        variant="card"
        message={copy.loadFailed}
        onRetry={onRetry}
      />
    );
  }

  if (suites.length === 0) {
    if (isFiltered) {
      return (
        <EmptyState
          title={copy.noMatchTitle}
          description={copy.noMatchDescription}
          action={
            onResetSearch
              ? { label: copy.resetSearch, onClick: onResetSearch }
              : undefined
          }
        />
      );
    }

    return (
      <EmptyState
        title={copy.emptyTitle}
        description={copy.emptyDescription}
      />
    );
  }

  return (
    <div className="[&_th:first-child]:pl-4 [&_td:first-child]:pl-4 [&_th:nth-child(n+3)]:w-px [&_td:nth-child(n+3)]:w-px [&_td:nth-child(n+3)]:whitespace-nowrap [&_th:last-child]:pr-4 [&_td:last-child]:pr-4">
      <DataTable
        key={filterKey}
        columns={columns}
        rows={suites}
        rowKey={(suite) => suite.id}
        pageSize={20}
        caption={copy.caption}
        initialSort={{ key: "updated_at", direction: "desc" }}
        resetPageOnDataChange={false}
      />
    </div>
  );
}
