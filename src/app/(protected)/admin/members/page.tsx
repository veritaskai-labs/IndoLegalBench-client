"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/apiClient";
import type { Role } from "@/types";
import type { User, UserCreateRequest, StatusFilter } from "@/types/user-management";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { ActivateConfirmModal } from "@/components/admin/ActivateConfirmModal";
import { DeactivateConfirmModal } from "@/components/admin/DeactivateConfirmModal";
import { PendingReviewsModal } from "@/components/admin/PendingReviewsModal";
import { useMemberChange } from "@/hooks/useMemberChange";
import { FilterPopover } from "@/components/admin/FilterPopover";
import { adminErrorMessage, adminText } from "@/components/admin/errorMessage";
import { memberToggleAction, replaceMember } from "@/lib/members/memberToggle";
import { CHROME } from "@/lib/i18n/chrome";
import { both, fill, messages, type Locale } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { roleOptions } from "@/lib/members/roleOptions";
import { activateUser } from "@/lib/userApi";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { PageTitle } from "@/components/ui/PageTitle";

const COPY = messages(both({
  title: ["Pengguna", "Users"],
  intro: ["Kelola pengguna platform, peran akses, dan status aktifnya.", "Manage platform users, access roles and their active status."],
  searchLabel: ["Cari pengguna", "Search users"],
  searchPlaceholder: ["Cari ID, nama atau email pengguna", "Search by ID, name or email"],
  filter: ["Filter", "Filter"],
  filterPrefix: ["Filter:", "Filter:"],
  allRoles: ["Semua peran", "All roles"],
  rolesCount: ["{count} peran", "{count} roles"],
  oneRole: ["1 peran", "1 role"],
  active: ["Aktif", "Active"],
  inactive: ["Nonaktif", "Inactive"],
  add: ["Tambah pengguna", "Add user"],
  colName: ["Nama Lengkap", "Full name"],
  colRole: ["Peran", "Role"],
  colActive: ["Aktif", "Active"],
  emptyTitle: ["Tidak ada anggota ditemukan", "No members found"],
  emptyFiltered: ["Coba sesuaikan kata kunci pencarian atau filter.", "Try adjusting the search keywords or the filter."],
  emptyNone: ["Belum ada anggota yang terdaftar.", "No members are registered yet."],
  changeRole: ["Ubah peran {name}", "Change role of {name}"],
  toggleActive: ["Toggle aktif {name}", "Toggle active {name}"],
  selfLocked: ["Anda tidak dapat mengubah akun Anda sendiri.", "You cannot change your own account."],
  checking: ["Memeriksa hak akses…", "Checking access…"],
}));

/** Teks pada tombol Filter, supaya filter yang aktif terlihat tanpa membuka popover. */
function rolesSummary(roles: Role[], copy: (typeof COPY)[Locale], locale: Locale): string {
  if (roles.length === 0) return copy.allRoles;
  if (roles.length > 1) return fill(copy.rolesCount, { count: roles.length });
  return roleOptions(locale).find((option) => option.value === roles[0])?.label ?? copy.oneRole;
}

const SKELETON_ROW_KEYS = Array.from({ length: 5 }, (_, i) => `skeleton-${i}`);

const STATUS_QUERY: Record<StatusFilter, string> = {
  all: "",
  active: "?is_active=true",
  inactive: "?is_active=false",
};

function fetchUsers(status: StatusFilter): Promise<User[]> {
  return apiFetch<User[]>(`/admin/users${STATUS_QUERY[status]}`);
}

export default function AdminMembersPage() {
  const copy = useText(COPY);
  const chrome = useText(CHROME);
  const locale = useLocale();
  const auth = useAuth();
  const router = useRouter();

  // Ambil status & role dengan aman untuk discriminated union
  const isAuthenticated = auth.status === "authenticated";
  const userRole = isAuthenticated ? auth.user.role : null;
  const currentUserId = isAuthenticated ? auth.user.id : null;

  // 1. Deklarasi State
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterRoles, setFilterRoles] = useState<Role[]>([]);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>("all");

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deactivatingUser, setDeactivatingUser] = useState<User | null>(null);
  const [activatingUser, setActivatingUser] = useState<User | null>(null);
  const change = useMemberChange((updated) => setUsers((prev) => replaceMember(prev, updated)));

  // 2. Hook RBAC: Redirect jika bukan admin
  useEffect(() => {
    if (isAuthenticated && userRole !== "admin") {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, userRole, router]);

  // 3. Hook Data Fetching
  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      setIsLoading(true);
      setApiError(null);
      try {
        const data = await fetchUsers(filterStatus);
        if (!cancelled) {
          setUsers(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setApiError(adminErrorMessage(err, adminText("loadFailed")));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    if (isAuthenticated && userRole === "admin") {
      loadInitialData();
    }

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, userRole, filterStatus]);

  // 4. Hook useMemo
  const displayedUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.id.toLowerCase().includes(query);

      const matchesRole = filterRoles.length === 0 || filterRoles.includes(user.role);

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && user.is_active) ||
        (filterStatus === "inactive" && !user.is_active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, filterRoles, filterStatus]);

  // 5. Fungsi Refresh & Mutasi
  const refreshUsers = async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      setUsers(await fetchUsers(filterStatus));
    } catch (err: unknown) {
      setApiError(adminErrorMessage(err, adminText("loadFailed")));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (payload: UserCreateRequest) => {
    await apiFetch<User>("/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    await refreshUsers();
  };

  // Tidak ada pembaruan optimistik: baris baru berubah setelah server menyimpan, jadi 409 dan
  // Batal tidak perlu dikembalikan. Alur konfirmasinya ada di useMemberChange.
  const handleRoleChange = async (user: User, newRole: Role) => {
    setApiError(null);
    await change.changeRole(user, newRole);
  };

  const handleConfirmDeactivate = (target: User) => change.deactivate(target);

  const handleConfirmActivate = async (target: User) => {
    const updated = await activateUser(target.id);
    setUsers((prev) => replaceMember(prev, updated));
  };

  // 6. Early returns setelah semua hook
  if (auth.status === "loading") {
    return <div className="p-8 text-xs text-slate-500">{copy.checking}</div>;
  }

  if (isAuthenticated && userRole !== "admin") {
    return null;
  }

  const alertMessage = apiError ?? change.error;

  const statusSummary = { all: null, active: copy.active, inactive: copy.inactive }[filterStatus];
  const filterSummary = [rolesSummary(filterRoles, copy, locale), statusSummary].filter(Boolean).join(", ");

  return (
    <div className="w-full space-y-6">
      <header>
        <PageTitle>{copy.title}</PageTitle>
        <p className="mt-2 text-muted">{copy.intro}</p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <label className="relative block w-full max-w-sm">
            <span className="sr-only">{copy.searchLabel}</span>
            <Icon name="cari" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              placeholder={copy.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </label>
          <div className="relative">
            <button
              type="button"
              aria-label={copy.filter}
              aria-expanded={isFilterOpen}
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-control border px-3 text-sm transition-colors ${
                filterRoles.length > 0 || filterStatus !== "all"
                  ? "border-accent bg-accent-wash text-accent-ink"
                  : "border-line bg-paper text-ink hover:bg-surface"
              }`}
            >
              <span className="text-muted">{copy.filterPrefix}</span> {filterSummary}
            </button>

            <FilterPopover
              isOpen={isFilterOpen}
              selectedRoles={filterRoles}
              activeStatus={filterStatus}
              onClose={() => setIsFilterOpen(false)}
              onApply={(roles, status) => {
                setFilterRoles(roles);
                setFilterStatus(status);
              }}
            />
          </div>
        </div>

        <Button onClick={() => setIsCreateOpen(true)}>
          <Icon name="tambah" />
          {copy.add}
        </Button>
      </div>

      {/* Error API State */}
      {alertMessage && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-control border border-danger/30 bg-danger/5 p-4"
        >
          <p className="text-sm text-danger-deep">{alertMessage}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              change.clearError();
              void refreshUsers();
            }}
          >
            {chrome.retry}
          </Button>
        </div>
      )}

      {/* Tabel Pengguna */}
      <div className="overflow-x-auto rounded-control border border-line bg-paper">
        <table className="w-full min-w-[720px] table-fixed border-collapse text-left text-sm text-ink">
          <thead>
            <tr className="bg-surface text-ink-soft">
              <th className="w-36 py-2.5 pr-2 pl-4 font-medium">ID</th>
              <th className="py-2.5 pr-4 pl-2 font-medium">{copy.colName}</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
              <th className="w-40 px-4 py-2.5 font-medium">{copy.colRole}</th>
              <th className="w-24 px-4 py-2.5 text-right font-medium">{copy.colActive}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {isLoading && (
              SKELETON_ROW_KEYS.map((rowKey) => (
                <tr key={rowKey} className="animate-pulse">
                  <td className="py-4 pr-2 pl-4"><div className="h-3.5 w-20 rounded bg-surface" /></td>
                  <td className="py-4 pr-4 pl-2"><div className="h-3.5 w-32 rounded bg-surface" /></td>
                  <td className="px-4 py-4"><div className="h-3.5 w-44 rounded bg-surface" /></td>
                  <td className="px-4 py-4"><div className="h-8 w-28 rounded bg-surface" /></td>
                  <td className="px-4 py-4 text-right"><div className="inline-block h-6 w-10 rounded-full bg-surface" /></td>
                </tr>
              ))
            )}
            {!isLoading && displayedUsers.length === 0 && (
              <tr>
                <td colSpan={5} className="py-12 text-center">
                  <p className="mb-1 font-medium text-ink">{copy.emptyTitle}</p>
                  <p className="text-xs text-muted">
                    {searchQuery || filterRoles.length > 0 || filterStatus !== "all"
                      ? copy.emptyFiltered
                      : copy.emptyNone}
                  </p>
                </td>
              </tr>
            )}
            {!isLoading && displayedUsers.length > 0 && (
              displayedUsers.map((user) => {
                // Backend menolak ubah peran / nonaktifkan akun sendiri
                // (CANNOT_CHANGE_OWN_ROLE, CANNOT_DEACTIVATE_SELF), jadi
                // kontrolnya dikunci di sini juga.
                const isSelf = user.id === currentUserId;
                const toggleAction = memberToggleAction(user, currentUserId);
                return (
                <tr key={user.id} className="transition-colors hover:bg-surface-hover">
                  <td className="py-3 pr-2 pl-4 font-mono text-xs whitespace-nowrap text-muted">
                    <span title={user.id}>
                      {user.id.slice(0, 8)}…
                    </span>
                  </td>
                  <td className="py-3 pr-4 pl-2">
                    <span className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-xs font-medium text-ink-soft"
                      >
                        {user.name.trim()[0]?.toUpperCase()}
                      </span>
                      <span className="truncate font-medium">{user.name}</span>
                    </span>
                  </td>
                  <td className="truncate px-4 py-3 text-ink-soft">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="relative block">
                      <select
                        aria-label={fill(copy.changeRole, { name: user.name })}
                        value={user.role}
                        disabled={!user.is_active || isSelf}
                        title={isSelf ? copy.selfLocked : undefined}
                        onChange={(e) => handleRoleChange(user, e.target.value as Role)}
                        className="peer h-8 w-full cursor-pointer appearance-none rounded-control border-0 bg-surface pr-9 pl-3 text-sm text-ink hover:bg-surface-press disabled:cursor-not-allowed disabled:bg-surface-hover disabled:text-subtle"
                      >
                        {roleOptions(locale).map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                      <Icon
                        name="bawah"
                        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink peer-disabled:text-subtle"
                      />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      aria-label={fill(copy.toggleActive, { name: user.name })}
                      disabled={toggleAction === null}
                      title={isSelf ? copy.selfLocked : undefined}
                      onClick={() => {
                        if (toggleAction === "deactivate") setDeactivatingUser(user);
                        if (toggleAction === "activate") setActivatingUser(user);
                      }}
                      className={`relative inline-flex h-6 w-10 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out disabled:cursor-not-allowed ${
                        user.is_active ? "bg-ink" : "bg-line"
                      } ${toggleAction ? "cursor-pointer" : "opacity-50"}`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-paper shadow-md ring-0 transition duration-200 ease-in-out ${
                          user.is_active ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <CreateUserModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateUser}
      />

      <DeactivateConfirmModal
        user={deactivatingUser}
        isOpen={!!deactivatingUser}
        onClose={() => setDeactivatingUser(null)}
        onConfirm={handleConfirmDeactivate}
      />

      <PendingReviewsModal
        pending={change.pending}
        onConfirm={change.confirmPending}
        onCancel={change.cancelPending}
      />

      <ActivateConfirmModal
        user={activatingUser}
        isOpen={!!activatingUser}
        onClose={() => setActivatingUser(null)}
        onConfirm={handleConfirmActivate}
      />
    </div>
  );
}