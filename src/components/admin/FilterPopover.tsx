"use client";

import { useState } from "react";
import type { Role } from "@/types";
import type { StatusFilter } from "@/types/user-management";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { roleOptions } from "@/lib/members/roleOptions";

const COPY = messages(both({
  roles: ["Peran", "Role"],
  status: ["Keaktifan", "Status"],
  active: ["Aktif", "Active"],
  inactive: ["Non-aktif", "Inactive"],
  all: ["Semua", "All"],
  cancel: ["Batal", "Cancel"],
  apply: ["Terapkan", "Apply"],
}));

interface FilterPopoverProps {
  isOpen: boolean;
  selectedRoles: Role[];
  activeStatus: StatusFilter;
  onClose: () => void;
  onApply: (roles: Role[], status: StatusFilter) => void;
}

export function FilterPopover({
  isOpen,
  selectedRoles: initialRoles,
  activeStatus: initialStatus,
  onClose,
  onApply,
}: Readonly<FilterPopoverProps>) {
  const copy = useText(COPY);
  const locale = useLocale();
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [status, setStatus] = useState<StatusFilter>(initialStatus);

  if (!isOpen) return null;

  const toggleRole = (role: Role) => {
    setRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleApply = () => {
    onApply(roles, status);
    onClose();
  };

  return (
    <div className="absolute right-0 top-12 z-40 w-72 rounded-xl bg-white p-5 shadow-xl border border-slate-200 text-xs">
      <div className="grid grid-cols-2 gap-4 pb-4">
        <div>
          <h4 className="font-semibold text-slate-900 mb-2">{copy.roles}</h4>
          <div className="space-y-2">
            {roleOptions(locale).map((r) => (
              <label key={r.value} className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={roles.includes(r.value)}
                  onChange={() => toggleRole(r.value)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                {r.label}
              </label>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-slate-900 mb-2">{copy.status}</h4>
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input
                type="radio"
                name="filter-status"
                checked={status === "active"}
                onChange={() => setStatus("active")}
                className="border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{copy.active}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input
                type="radio"
                name="filter-status"
                checked={status === "inactive"}
                onChange={() => setStatus("inactive")}
                className="border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{copy.inactive}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-slate-700">
              <input
                type="radio"
                name="filter-status"
                checked={status === "all"}
                onChange={() => setStatus("all")}
                className="border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>{copy.all}</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex justify-between gap-3 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={onClose}
          className="w-1/2 rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          {copy.cancel}
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="w-1/2 rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700"
        >
          {copy.apply}
        </button>
      </div>
    </div>
  );
}