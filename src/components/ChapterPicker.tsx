"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BOOKS } from "@/lib/data/books";

export function ChapterPicker({ book, chapter }: { book: string; chapter: number }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(book);
  const ref = useRef<HTMLDivElement>(null);
  const meta = BOOKS.find((b) => b.name === shown)!;

  useEffect(() => {
    setOpen(false);
    setShown(book);
  }, [book, chapter]);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector("[data-book][aria-pressed=true]")?.scrollIntoView({ block: "center" });
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <div
      ref={ref}
      className="min-w-0 sm:relative"
      onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), setOpen(false))}
    >
      <button
        className="plain-btn serif max-w-full truncate !px-1 text-[1.15rem] sm:!px-3 sm:text-[1.25rem]"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {book === "Psalms" ? "Psalm" : book} {chapter}
        <svg width="10" height="10" viewBox="0 0 10 10" className="ml-1.5 inline" aria-hidden="true">
          <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </button>
      {open && (
        <div className="menu inset-x-2 top-full grid h-[26rem] grid-cols-[8.75rem_1fr] !overflow-hidden sm:left-0 sm:right-auto sm:w-[32rem] sm:grid-cols-[9.5rem_1fr]">
          <div className="overflow-y-auto overscroll-contain border-r py-1">
            {BOOKS.map((b) => (
              <button
                key={b.name}
                data-book
                aria-pressed={b.name === shown}
                onClick={() => setShown(b.name)}
                className={`block min-h-[36px] w-full px-3 pointer-coarse:min-h-11 text-left hover:bg-[var(--raised)] aria-pressed:text-[var(--red)] ${b.name === "Matthew" ? "border-t border-[var(--rule-2)]" : ""}`}
              >
                {b.name}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto overscroll-contain p-3">
            <p className="small dim mb-2">{meta.theme}</p>
            <div className="num grid grid-cols-[repeat(auto-fill,minmax(var(--tap),1fr))]">
              {Array.from({ length: meta.chapters }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={`/read/${encodeURIComponent(shown)}/${n}`}
                  aria-current={shown === book && n === chapter ? "page" : undefined}
                  className="grid h-(--tap) place-items-center hover:bg-[var(--raised)] aria-[current]:font-bold aria-[current]:text-[var(--red)]"
                >
                  {n}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
