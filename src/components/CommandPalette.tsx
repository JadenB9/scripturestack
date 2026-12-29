"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOOKS } from "@/lib/data/books";
import { type PageIconName, PAGES as SITE_PAGES } from "@/lib/places";
import { parseReference, readHref, refLabel } from "@/lib/reference";
import { useShell } from "./AppShell";
import { PageIcon } from "./PageIcon";

type Item = { label: string; about?: string; href: string; keywords: string; icon?: PageIconName };

const PAGES: Item[] = [...SITE_PAGES, { label: "Home", href: "/", keywords: "start" }];
const BOOK_ITEMS: Item[] = BOOKS.map((b) => ({
  label: b.name,
  about: `${b.chapters} ${b.chapters === 1 ? "chapter" : "chapters"}`,
  href: `/read/${encodeURIComponent(b.name)}/1`,
  keywords: `${b.abbr} ${b.genre} ${b.author}`,
}));

function find(q: string): Item[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [...PAGES, ...BOOK_ITEMS];
  const at = parseReference(q);
  const scored = [...PAGES, ...BOOK_ITEMS]
    .map((item) => {
      const label = item.label.toLowerCase();
      const score =
        (label.startsWith(needle) ? 10 : 0) +
        (label.includes(needle) ? 5 : 0) +
        (item.keywords.toLowerCase().includes(needle) ? 2 : 0);
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
  return [
    ...(at ? [{ label: refLabel(at), about: "Open", href: readHref(at), keywords: "" }] : []),
    ...scored.slice(0, 30),
    {
      label: `Search the Bible for “${q.trim()}”`,
      href: `/analytics/semantic?q=${encodeURIComponent(q.trim())}`,
      keywords: "",
    },
  ];
}

export function CommandPalette() {
  const { isCommandOpen, closeCommand } = useShell();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (isCommandOpen && !d.open) d.showModal();
    if (!isCommandOpen && d.open) d.close();
  }, [isCommandOpen]);

  return (
    <dialog
      ref={dialog}
      onClose={closeCommand}
      onClick={(e) => e.target === dialog.current && closeCommand()}
      aria-label="Go to"
      className="finder mx-auto mt-[12vh] w-[min(34rem,calc(100vw-2rem))] border border-[var(--ink)] bg-[var(--paper)] p-0 text-[var(--ink)] backdrop:bg-black/40"
    >
      {isCommandOpen && <Finder onDone={closeCommand} />}
    </dialog>
  );
}

function Finder({ onDone }: { onDone: () => void }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const items = useMemo(() => find(q), [q]);

  useEffect(() => {
    list.current?.children[picked]?.scrollIntoView({ block: "nearest" });
  }, [picked]);

  const go = (item?: Item) => {
    if (!item) return;
    onDone();
    router.push(item.href);
  };

  return (
    <div>
      <div className="flex border-b border-[var(--rule-2)]">
        <input
          autoFocus
          type="text"
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPicked(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setPicked((p) => Math.min(p + 1, items.length - 1));
            else if (e.key === "ArrowUp") setPicked((p) => Math.max(p - 1, 0));
            else if (e.key === "Enter") go(items[picked]);
            else return;
            e.preventDefault();
          }}
          placeholder="John 3:16, a book, a page, or what you're looking for"
          aria-label="Go to a passage, a book or a page, or search"
          role="combobox"
          aria-expanded="true"
          aria-controls="finder-list"
          aria-activedescendant={`finder-${picked}`}
          className="min-w-0 flex-1 border-0 px-4 py-3.5 text-[1.05rem] text-ellipsis !outline-none"
        />
        <button type="button" onClick={onDone} className="plain-btn hidden px-4 pointer-coarse:block">
          Cancel
        </button>
      </div>
      <ul ref={list} id="finder-list" role="listbox" aria-label="Results" className="finder-list max-h-[50vh] overflow-y-auto overscroll-contain py-1">
        {items.map((item, i) => (
          <li
            key={item.href + item.label}
            id={`finder-${i}`}
            role="option"
            aria-selected={i === picked}
            onPointerMove={(e) => e.pointerType === "mouse" && setPicked(i)}
            onClick={() => go(item)}
            className={`flex min-h-(--tap) cursor-pointer select-none items-baseline gap-3 px-4 py-2 ${i === picked ? "bg-[var(--raised)]" : ""}`}
          >
            {item.icon && (
              <span className="dim self-center">
                <PageIcon name={item.icon} size={18} />
              </span>
            )}
            <span className="shrink-0">{item.label}</span>
            {item.about && <span className="small faint truncate">{item.about}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
