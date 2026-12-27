"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PLACES_AND_TIMES, READING, SOURCES, STUDY, type SitePage } from "@/lib/places";
import { useShell } from "./AppShell";
import { useTheme } from "./ThemeProvider";

const BAR = [...READING, PLACES_AND_TIMES[0], PLACES_AND_TIMES[1]];
const MORE = [PLACES_AND_TIMES[2], ...STUDY, SOURCES];

export function Header() {
  const pathname = usePathname();
  const { openCommand } = useShell();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState<"more" | "all" | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const isHere = (href: string) => pathname === href || (href === "/books" && pathname.startsWith("/read/"));
  const item = (p: SitePage) => (
    <Link
      key={p.href}
      href={p.href}
      aria-current={isHere(p.href) ? "page" : undefined}
      className="flex min-h-[40px] items-center px-4 hover:bg-[var(--raised)] aria-[current]:text-[var(--red)]"
    >
      {p.label}
    </Link>
  );

  return (
    <header ref={ref} className="no-print relative z-30 border-b border-[var(--ink)]">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-1 px-4 lg:px-5">
        <Link href="/" className="serif mr-3 flex items-center gap-2 text-[1.3rem]">
          <Mark />
          ScriptureStack
        </Link>
        <nav aria-label="Main" className="hidden items-center lg:flex">
          {BAR.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              aria-current={isHere(p.href) ? "page" : undefined}
              className="px-2.5 py-2 hover:text-[var(--red)] aria-[current]:underline aria-[current]:decoration-[var(--red)] aria-[current]:decoration-2 aria-[current]:underline-offset-[0.5em]"
            >
              {p.label}
            </Link>
          ))}
          <div className="relative">
            <button
              className="px-2.5 py-2 hover:text-[var(--red)]"
              aria-expanded={open === "more"}
              onClick={() => setOpen(open === "more" ? null : "more")}
            >
              More
              <Caret />
            </button>
            {open === "more" && <div className="menu left-0 top-[calc(100%+0.4rem)] w-56 py-1">{MORE.map(item)}</div>}
          </div>
        </nav>
        <button
          onClick={openCommand}
          className="ml-auto flex h-10 items-center gap-2 border border-[var(--rule-2)] px-3 text-[var(--ink-2)] hover:border-[var(--ink)] max-sm:w-10 max-sm:justify-center max-sm:px-0"
          aria-label="Go to a passage, or search"
        >
          <Glass />
          <span className="max-sm:hidden">Find a passage</span>
          <kbd className="small faint font-[inherit] max-lg:hidden">Ctrl K</kbd>
        </button>
        <button
          onClick={toggle}
          className="plain-btn w-10 px-0"
          aria-label={theme === "dark" ? "Use light colours" : "Use dark colours"}
          title={theme === "dark" ? "Light" : "Dark"}
        >
          <HalfMoon />
        </button>
        <button
          className="plain-btn lg:hidden"
          aria-expanded={open === "all"}
          onClick={() => setOpen(open === "all" ? null : "all")}
        >
          Menu
        </button>
      </div>
      {open === "all" && (
        <nav aria-label="All pages" className="menu inset-x-0 top-full grid grid-cols-2 border-x-0 py-2 lg:hidden">
          {[...READING, ...PLACES_AND_TIMES, ...STUDY, SOURCES].map(item)}
        </nav>
      )}
    </header>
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
    <svg width="10" height="10" viewBox="0 0 10 10" className="ml-1 inline" aria-hidden="true">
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
