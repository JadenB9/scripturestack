"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import "@/styles/menu.css";
import { GROUPS, isHere } from "@/lib/places";
import { useShell } from "./AppShell";
import { PageIcon } from "./PageIcon";
import { useTheme } from "./ThemeProvider";

export function Header() {
  const pathname = usePathname();
  const { openCommand } = useShell();
  const { theme, toggle } = useTheme();
  const [all, setAll] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => setAll(false), [pathname]);
  useEffect(() => {
    if (!all) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setAll(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAll(false);
      menuButton.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [all]);

  return (
    <header ref={ref} className="no-print relative z-30 border-b border-[var(--ink)]">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-1 px-4 lg:px-5">
        <Link href="/" className="serif flex min-h-(--tap) items-center gap-2 text-[1.3rem] min-[360px]:mr-3">
          <span className="max-[359px]:hidden">
            <Mark />
          </span>
          ScriptureStack
        </Link>
        <Folders pathname={pathname} />
        <button
          onClick={openCommand}
          className="ml-auto flex h-(--tap) items-center gap-2 border border-[var(--rule-2)] px-3 text-[var(--ink-2)] hover:border-[var(--ink)] max-lg:w-(--tap) max-lg:shrink-0 max-lg:justify-center max-lg:px-0"
        >
          <Glass />
          <span className="max-lg:sr-only">
            Find a passage<span className="sr-only">, or search</span>
          </span>
          <kbd className="small faint font-[inherit] max-lg:hidden" aria-hidden="true">
            Ctrl K
          </kbd>
        </button>
        <button
          onClick={toggle}
          className="plain-btn w-(--tap) shrink-0 px-0"
          aria-label={theme === "dark" ? "Use light colors" : "Use dark colors"}
          title={theme === "dark" ? "Light" : "Dark"}
        >
          <HalfMoon />
        </button>
        <button
          ref={menuButton}
          className="plain-btn min-w-[3.6rem] md:hidden"
          aria-expanded={all}
          aria-controls="all-pages"
          onClick={() => setAll(!all)}
        >
          {all ? "Close" : "Menu"}
        </button>
      </div>
      <nav id="all-pages" aria-label="All pages" hidden={!all} className="all-pages md:hidden">
        {GROUPS.map((g) => (
          <section key={g.id} aria-labelledby={`all-${g.id}`}>
            <h2 id={`all-${g.id}`}>{g.label}</h2>
            <ul>
              {g.pages.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    prefetch={p.large ? false : undefined}
                    aria-current={isHere(p, pathname) ? "page" : undefined}
                    onClick={() => setAll(false)}
                  >
                    <PageIcon name={p.icon} />
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </header>
  );
}

/**
 * The folders in the bar. They open on a click and under a mouse. A click on one
 * that the mouse opened keeps it open, so hovering and clicking don't fight.
 */
function Folders({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const kept = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nav = useRef<HTMLElement>(null);

  const later = (next: number | null, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      kept.current = false;
      setOpen(next);
    }, ms);
  };
  const close = () => {
    clearTimeout(timer.current);
    kept.current = false;
    setOpen(null);
  };
  const button = (i: number) => nav.current?.querySelectorAll<HTMLButtonElement>(".folder-button")[i];
  const links = (i: number) => [
    ...(nav.current?.querySelectorAll<HTMLAnchorElement>(`#folder-${GROUPS[i].id} a`) ?? []),
  ];

  useEffect(() => {
    clearTimeout(timer.current);
    kept.current = false;
    setOpen(null);
  }, [pathname]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (open === null) return;
    const away = (e: PointerEvent) => !nav.current?.contains(e.target as Node) && close();
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (nav.current?.contains(document.activeElement)) button(open)?.focus();
      close();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  /** Opens a folder with the keyboard and goes to its first or last page. */
  const enter = (i: number, last = false) => {
    clearTimeout(timer.current);
    kept.current = true;
    setOpen(i);
    // The panel has to be on the page before one of its links can take the focus.
    requestAnimationFrame(() => links(i).at(last ? -1 : 0)?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const all = links(i);
    const at = all.indexOf(document.activeElement as HTMLAnchorElement);
    const beside = (step: number) => {
      const next = (i + step + GROUPS.length) % GROUPS.length;
      if (at >= 0) enter(next);
      else {
        if (open !== null) {
          kept.current = true;
          setOpen(next);
        }
        button(next)?.focus();
      }
    };
    if (e.key === "ArrowDown") at < 0 ? enter(i) : all[(at + 1) % all.length].focus();
    else if (e.key === "ArrowUp") at < 0 ? enter(i, true) : all[(at - 1 + all.length) % all.length].focus();
    else if (e.key === "ArrowRight") beside(1);
    else if (e.key === "ArrowLeft") beside(-1);
    else if (e.key === "Home" && at >= 0) all[0].focus();
    else if (e.key === "End" && at >= 0) all[all.length - 1].focus();
    else return;
    e.preventDefault();
  };

  return (
    <nav
      ref={nav}
      aria-label="Main"
      className="hidden md:flex"
      onBlur={(e) => {
        // Tab went on to something outside the folders.
        if (e.relatedTarget && !nav.current?.contains(e.relatedTarget as Node)) close();
      }}
    >
      {GROUPS.map((g, i) => (
        <div
          key={g.id}
          className="folder"
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            if (open === i) clearTimeout(timer.current);
            // The first one waits a moment, so a pointer on its way past opens nothing.
            else later(i, open === null ? 90 : 60);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            if (kept.current) clearTimeout(timer.current);
            else later(null, 220);
          }}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          <button
            className="folder-button"
            aria-expanded={open === i}
            aria-controls={`folder-${g.id}`}
            data-here={g.pages.some((p) => isHere(p, pathname)) || undefined}
            onClick={() => {
              clearTimeout(timer.current);
              if (open === i && kept.current) close();
              else {
                kept.current = true;
                setOpen(i);
              }
            }}
          >
            <span>{g.label}</span>
            <Caret />
          </button>
          <ul id={`folder-${g.id}`} hidden={open !== i} className="folder-panel">
            {g.pages.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  prefetch={p.large ? false : undefined}
                  className="folder-page"
                  aria-current={isHere(p, pathname) ? "page" : undefined}
                  onClick={close}
                >
                  <PageIcon name={p.icon} />
                  <span>{p.label}</span>
                  <small>{p.about}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** A closed book lying flat, with its ribbon. */
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <path
        d="M4 6.5c-1.6 0-2.5 1-2.5 2.6v8c0 1.6.9 2.6 2.5 2.6h20.2M4 6.5h20.2M4 6.5V9M24.2 9H5C3.9 9 3.2 9.7 3.2 10.7v4.9c0 1 .7 1.7 1.8 1.7h19.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M7 11.6h16M7 14.6h16" stroke="currentColor" strokeWidth="1" />
      <path d="M17 17.3h3.2V24l-1.6-1.5L17 24z" fill="var(--red)" />
    </svg>
  );
}
function Caret() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}
function Glass() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="6.8" cy="6.8" r="4.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="m10.5 10.5 4 4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
function HalfMoon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className="mx-auto">
      <circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 2a7 7 0 0 1 0 14z" fill="currentColor" />
    </svg>
  );
}
