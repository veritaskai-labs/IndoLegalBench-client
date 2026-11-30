"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { auditActionSentence, auditObjectLabel } from "@/lib/audit/auditSentence";
import { actorIdentity } from "@/lib/audit/actorLabel";
import { formatWib } from "@/lib/audit/formatWib";
import type { AuditEntry } from "@/types/audit";
import { auditDiscussionHref } from "@/lib/reviews/discussionLinks";
import { both } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { CHROME } from "@/lib/i18n/chrome";

const DETAIL = both({
  title: ["Detail catatan audit", "Audit record details"],
  discussion: ["Buka diskusi komentar", "Open comment discussion"],
  before: ["Sebelum", "Before"],
  after: ["Sesudah", "After"],
  none: ["Tidak ada", "None"],
  reason: ["Alasan", "Reason"],
  noReason: ["Tanpa alasan", "No reason given"],
});

type Props = {
  entry: AuditEntry;
  onClose: () => void;
};

function ValueBlock({ label, value, none }: Readonly<{ label: string; none: string; value: Record<string, unknown> | null }>) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-700">{label}</p>
      <pre className="mt-1 whitespace-pre-wrap break-words rounded-md bg-slate-50 p-3 text-xs text-slate-700">
        {value === null ? none : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]):not([tabindex="-1"])';

/** Tab dan Shift+Tab berputar di dalam dialog; fokus yang lepas ditarik kembali. */
function containTab(event: KeyboardEvent, root: HTMLElement) {
  const focusable = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  const outside = !(active instanceof HTMLElement) || !root.contains(active);

  if (event.shiftKey && (outside || active === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (outside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Perilaku modal untuk keyboard: fokus awal di tombol tutup, halaman di
 * belakang dibuat inert, Tab tidak keluar dari dialog, Escape menutup, dan
 * fokus kembali ke elemen yang membukanya.
 */
function useDialogKeyboard(
  onClose: () => void,
  closeButton: React.RefObject<HTMLElement | null>,
  root: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const opener = document.activeElement;
    const dialogRoot = root.current;
    const inerted = Array.from(document.body.children).filter(
      (el) => el !== dialogRoot && !el.hasAttribute("inert"),
    );
    inerted.forEach((el) => el.setAttribute("inert", ""));
    closeButton.current?.focus();
    return () => {
      inerted.forEach((el) => el.removeAttribute("inert"));
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [closeButton, root]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "Tab" && root.current) containTab(event, root.current);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, root]);
}

/**
 * Detail satu catatan audit, tampil sebagai pop-up supaya tidak terlewat di
 * bawah tabel. Hanya menerima satu catatan, tidak tahu daftarnya.
 */
export function AuditDetailPanel({ entry, onClose }: Props) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useDialogKeyboard(onClose, closeButton, root);
  const locale = useLocale();
  const copy = DETAIL[locale];
  const discussionHref = auditDiscussionHref(entry);
  const { primary, secondary } = actorIdentity(entry, locale);

  return createPortal(
    <div ref={root} className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="audit-detail-backdrop"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-900/40"
      />
      <dialog
        open
        aria-modal="true"
        aria-label={copy.title}
        className="relative m-0 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg bg-white p-6 text-slate-900 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              {auditActionSentence(entry, locale)}
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-500">{entry.action}</p>
            <p className="mt-1 break-words text-xs text-slate-500">
              {formatWib(entry.occurred_at, locale)} · {primary}
              {secondary && ` (${secondary})`} ·{" "}
              {entry.entity_label && `${auditObjectLabel(entry, locale)} · `}
              {entry.entity_id}
            </p>
          </div>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            className="shrink-0 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {CHROME[locale].close}
          </button>
        </div>

        {discussionHref !== null && (
          <Link href={discussionHref} target="_blank" rel="noopener noreferrer"
            className="mt-4 inline-block text-sm text-accent-ink underline">
            {copy.discussion}
          </Link>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ValueBlock label={copy.before} none={copy.none} value={entry.before} />
          <ValueBlock label={copy.after} none={copy.none} value={entry.after} />
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-slate-700">{copy.reason}</p>
          <p className="mt-1 text-sm text-slate-600">{entry.reason ?? copy.noReason}</p>
        </div>
      </dialog>
    </div>,
    document.body,
  );
}