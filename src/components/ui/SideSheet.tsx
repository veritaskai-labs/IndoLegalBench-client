"use client";

import { type ReactNode, useCallback, useId } from "react";
import { openAsModal } from "./ConfirmDialog";
import { Icon } from "./Icon";

type Props = Readonly<{
  title: string;
  /** Accessible name of the close button in the header. */
  closeLabel: string;
  onClose: () => void;
  /** Buttons at the bottom edge. The sheet lays them out; the caller decides which ones exist. */
  footer?: ReactNode;
  children: ReactNode;
}>;

/**
 * The right sidebar the case preview and the rubric version detail share (SCRUM-389). It owns what every sidebar
 * needs and a caller must not repeat: a modal dialog named by its heading, Escape handed to onClose, a locked page
 * scroll, and the focus going into the sheet on open and back to the control that opened it on close.
 * What goes inside is the caller's: body as children, buttons as footer.
 */
export function SideSheet({ title, closeLabel, onClose, footer, children }: Props) {
  const headingId = useId();
  const attach = useCallback((node: HTMLDialogElement) => {
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    openAsModal(node);
    node.querySelector("button")?.focus();
    return () => {
      if (node.open && typeof node.close === "function") node.close();
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={attach}
      aria-labelledby={headingId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-y-0 right-0 m-0 ml-auto h-dvh max-h-dvh w-full max-w-none flex-col overflow-hidden border-l border-line bg-paper p-0 text-ink shadow-dialog open:flex sm:max-w-2xl backdrop:bg-ink/40"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 id={headingId} className="font-serif text-xl font-medium">
          {title}
        </h2>
        <button
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          className="flex size-10 cursor-pointer items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-surface hover:text-ink"
        >
          <Icon name="silang" size={18} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
      {footer && <footer className="flex shrink-0 justify-end gap-2 border-t border-line p-4">{footer}</footer>}
    </dialog>
  );
}
