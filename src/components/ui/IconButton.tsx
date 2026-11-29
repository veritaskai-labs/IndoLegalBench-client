"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { IconName } from "@/lib/icons";
import { Icon } from "./Icon";

/** Gap between the icon's top edge and the tooltip, and the smallest distance the tooltip keeps from the screen edge. */
const TOOLTIP_GAP = 6;
const SCREEN_MARGIN = 8;

const TONES = {
  neutral: "text-ink-soft hover:bg-surface hover:text-ink",
  danger: "text-danger hover:bg-danger-wash",
} as const;

const CONTROL =
  "inline-flex size-7 items-center justify-center rounded-control transition-colors disabled:cursor-not-allowed disabled:text-disabled-ink disabled:hover:bg-transparent";

type Anchor = Readonly<{ centre: number; top: number }>;

/**
 * Where the tooltip opens: centred over the control, nudged sideways only as far as needed to stay on screen.
 * The tooltip's own width is only known once it is on screen, so the nudge is applied to the element right after it
 * renders and before the browser paints, for any text length.
 */
function useKeepOnScreen(anchor: Anchor | null) {
  const tooltipRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    if (anchor === null || tooltip === null) return;
    const half = tooltip.offsetWidth / 2;
    const lowest = SCREEN_MARGIN + half;
    const highest = Math.max(lowest, window.innerWidth - SCREEN_MARGIN - half);
    tooltip.style.left = `${Math.min(Math.max(anchor.centre, lowest), highest)}px`;
  }, [anchor]);

  return tooltipRef;
}

type Common = Readonly<{
  icon: IconName;
  /** Accessible name. Include what the row is about, e.g. "Hapus Perburuhan", so a screen reader can tell rows apart. */
  label: string;
  /** Short description shown above the icon on hover and keyboard focus. Every icon needs one. */
  tooltip: string;
  tone?: keyof typeof TONES;
}>;

type AsButton = Common & Readonly<{ onClick: () => void; disabled?: boolean; href?: undefined }>;
type AsLink = Common & Readonly<{ href: string; onClick?: undefined; disabled?: undefined }>;

/**
 * An icon-only action for a table's Aksi column (SCRUM-388, PBI-25 AC12). It is a button for an action and a link for
 * a move to another page, and both show the same tooltip, so the table never needs clickable text.
 */
export function IconButton(props: AsButton | AsLink) {
  const { icon, label, tooltip, tone = "neutral" } = props;
  const controlRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const tooltipRef = useKeepOnScreen(anchor);

  function showTooltip() {
    const rect = controlRef.current?.getBoundingClientRect();
    if (rect) setAnchor({ centre: rect.left + rect.width / 2, top: rect.top - TOOLTIP_GAP });
  }

  const className = `${CONTROL} ${TONES[tone]} ${props.href === undefined ? "cursor-pointer" : ""}`.trim();
  const glyph = <Icon name={icon} />;

  return (
    // The wrapper takes the pointer and focus events, because a disabled button fires none of its own.
    <span
      className="relative inline-flex"
      onMouseEnter={showTooltip}
      onMouseLeave={() => setAnchor(null)}
      onFocus={showTooltip}
      onBlur={() => setAnchor(null)}
    >
      {props.href === undefined ? (
        <button
          ref={controlRef}
          type="button"
          aria-label={label}
          disabled={props.disabled}
          className={className}
          onClick={() => {
            setAnchor(null);
            props.onClick();
          }}
        >
          {glyph}
        </button>
      ) : (
        <Link ref={controlRef} href={props.href} aria-label={label} className={className}>
          {glyph}
        </Link>
      )}
      {anchor !== null &&
        createPortal(
          <span
            ref={tooltipRef}
            role="tooltip"
            style={{ top: anchor.top, left: anchor.centre }}
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-tag bg-ink px-2 py-1 text-xs font-medium text-paper shadow-menu"
          >
            {tooltip}
          </span>,
          document.body,
        )}
    </span>
  );
}
