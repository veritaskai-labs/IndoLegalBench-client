"use client";

import { useLanguage } from "@/i18n/useLanguage";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { MOBILE_NAV_ID, SIDEBAR_ID, useMobileNav } from "@/components/layout/MobileNav";
import { Icon } from "@/components/ui/Icon";
import { useAuth } from "@/hooks/useAuth";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { both, messages } from "@/lib/i18n/locale";
import { isNavItemActive, navForRole, type NavGroup } from "@/lib/nav";
import { ROLE_LABEL } from "@/types";

// Collapsing only animates the width and fades the words: icons keep their place, so nothing jumps.
const SMOOTH = "duration-200 ease-out motion-reduce:transition-none";
const fade = (hidden: boolean) => `transition-opacity ${SMOOTH} ${hidden ? "opacity-0" : "opacity-100"}`;

/** Resting on an icon this long widens the collapsed column until the pointer leaves it. The first
 * view in a tab also shows the column wide for this long, so people see the menu names once. */
export const PEEK_AFTER_MS = 2000;

const INTRO_SEEN_KEY = "ilb:sidebar-intro-seen";

const COPY = messages(both({
  main: ["Navigasi utama", "Main navigation"],
  expand: ["Lebarkan menu", "Expand menu"],
  minimize: ["Minimize menu", "Minimize menu"],
  panel: ["Menu navigasi", "Navigation menu"],
  closePanel: ["Tutup menu navigasi", "Close navigation menu"],
}));

function introDue(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === null;
  } catch {
    return false;
  }
}

/** Signing out lets the next sign-in in this tab show the menu names again. */
export function replaySidebarIntro() {
  try {
    sessionStorage.removeItem(INTRO_SEEN_KEY);
  } catch {
    // blocked storage: the intro simply does not come back
  }
}

export function Sidebar() {
  useLanguage();
  const auth = useAuth();
  const locale = useLocale();
  const copy = useText(COPY);
  const pathname = usePathname();
  const menu = useMobileNav();
  const [onIcon, setOnIcon] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [intro, setIntro] = useState(introDue);
  const signedIn = auth.status === "authenticated";

  useEffect(() => {
    if (!menu.collapsed || !onIcon) return;
    const timer = setTimeout(() => setPeeking(true), PEEK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [menu.collapsed, onIcon]);

  useEffect(() => {
    if (!intro || !signedIn) return;
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // see introDue
    }
    const timer = setTimeout(() => setIntro(false), PEEK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [intro, signedIn]);

  if (!signedIn) return null;
  const groups = navForRole(auth.user.role, locale);
  const opening = peeking || intro;
  const expanded = !menu.collapsed || opening;

  return (
    <>
      {/* Laptop and tablet: a column that stays in view under the compact top bar while the page scrolls.
          A peek widens it the same way the buttons do, so the page reflows with it. Phones open the same
          links from the top bar. */}
      <aside
        id={SIDEBAR_ID}
        aria-label={copy.main}
        onMouseLeave={() => {
          setOnIcon(false);
          setPeeking(false);
          setIntro(false);
        }}
        className={`hidden shrink-0 flex-col overflow-x-hidden border-r border-line-soft bg-paper px-3 pt-2 pb-4 transition-[width] md:sticky md:top-12 md:flex md:h-[calc(100dvh-4.5rem)] md:self-start md:overflow-y-auto ${SMOOTH} ${
          expanded ? "w-62" : "w-16"
        }`}
      >
        <NavLinks groups={groups} pathname={pathname} collapsed={!expanded} onIconHover={setOnIcon} />
        <div className="mt-auto border-t border-line-soft pt-3">
          <button
            type="button"
            onClick={() => {
              setPeeking(false);
              setIntro(false);
              // A peek or the intro is not a choice to keep the column open, so Minimize just ends it.
              if (!opening) menu.toggleCollapsed();
            }}
            aria-controls={SIDEBAR_ID}
            aria-expanded={expanded}
            aria-label={expanded ? copy.minimize : copy.expand}
            className="flex h-9 w-full items-center gap-2.5 overflow-hidden rounded-control px-3 text-sm whitespace-nowrap text-muted hover:bg-surface hover:text-ink"
          >
            <Icon name="ciutkan" className={`transition-transform ${SMOOTH} ${expanded ? "" : "rotate-180"}`} />
            <span aria-hidden="true" className={fade(!expanded)}>
              Minimize
            </span>
          </button>
        </div>
      </aside>

      {menu.open && (
        <MobilePanel onClose={menu.close} label={copy.panel} closeLabel={copy.closePanel}>
          {/* Below sm the top bar only shows initials, so the panel says who is signed in. */}
          <p className="mb-2 border-b border-line-soft px-3 pb-4 text-sm leading-tight">
            <span className="block font-medium text-ink">{auth.user.name}</span>
            <span className="block text-xs text-muted">{ROLE_LABEL[auth.user.role]}</span>
          </p>
          <NavLinks groups={groups} pathname={pathname} onNavigate={menu.close} />
          {/* SCRUM-356: the top bar hides the language switch below sm, so the panel offers it. */}
          <div className="mt-auto border-t border-line-soft px-3 pt-3">
            <LanguageSwitch />
          </div>
        </MobilePanel>
      )}
    </>
  );
}

/**
 * Phone menu as a native modal <dialog> (Sonar S6819): the browser traps focus and Escape
 * fires cancel. The dialog covers the screen; the backdrop is a real button, so no click
 * handler sits on a non-interactive element.
 */
function MobilePanel({
  onClose,
  label,
  closeLabel,
  children,
}: Readonly<{ onClose: () => void; label: string; closeLabel: string; children: React.ReactNode }>) {
  // Returning a cleanup means React never calls this ref with null (same as DiscussionDrawer).
  const attach = useCallback((node: HTMLDialogElement) => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (typeof node.showModal === "function") node.showModal();
    else node.open = true;
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={attach}
      id={MOBILE_NAV_ID}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-transparent"
    >
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onClose}
        className="absolute inset-0 h-full w-full bg-slate-900/40"
      />
      <div className="absolute inset-y-0 left-0 flex w-62 max-w-[80vw] flex-col overflow-y-auto border-r border-line-soft bg-paper p-3">
        {children}
      </div>
    </dialog>
  );
}

function NavLinks({
  groups,
  pathname,
  collapsed = false,
  onNavigate,
  onIconHover,
}: Readonly<{
  groups: NavGroup[];
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  onIconHover?: (hovering: boolean) => void;
}>) {
  return (
    <nav>
      {groups.map((group) => (
        <div key={group.heading}>
          {/* Collapsed, the heading fades into a rule of the same height, so the links below stay put. */}
          {group.heading && (
            <p className="relative flex h-[42px] items-end px-3 pb-1.5 text-xs font-medium tracking-[0.04em] whitespace-nowrap text-subtle uppercase">
              <span className={fade(collapsed)}>{group.heading}</span>
              <span aria-hidden="true" className={`absolute inset-x-2 top-1/2 h-px bg-line-soft ${fade(!collapsed)}`} />
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isNavItemActive(item.href, pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    onMouseEnter={() => onIconHover?.(true)}
                    onMouseLeave={() => onIconHover?.(false)}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`flex h-9 items-center gap-2.5 overflow-hidden rounded-control px-3 text-sm whitespace-nowrap ${
                      active ? "bg-ink text-paper" : "text-ink hover:bg-surface"
                    }`}
                  >
                    <Icon name={item.icon} className="opacity-80" />
                    <span className={fade(collapsed)}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
