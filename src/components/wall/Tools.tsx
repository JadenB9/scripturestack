"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { WallData, WallItem } from "@/lib/data/wall/light";
import type { Show } from "./Wall";

type Props = {
  items: WallItem[];
  jumps: ReadonlyArray<readonly [string, number]>;
  rivers: WallData["rivers"];
  last: number;
  show: Show;
  setShow: (s: Show) => void;
  goYear: (year: number) => void;
  goEvent: (id: string) => void;
};

export function Tools({ items, jumps, rivers, last, show, setShow, goYear, goEvent }: Props) {
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      box.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const box1 = (key: keyof Show, name: string, band?: string) => (
    <label key={key}>
      <input type="checkbox" checked={show[key]} onChange={(e) => setShow({ ...show, [key]: e.target.checked })} />
      {band && <i data-band={band} />}
      {name}
    </label>
  );

  return (
    <div className="wall-tools no-print">
      <nav aria-label="Jump to a time" className="wall-jumps">
        {jumps.map(([name, year]) => (
          <button key={name} onClick={() => goYear(year)}>
            {name}
          </button>
        ))}
      </nav>
      <label className="wall-goto">
        <span className="sr-only">Jump to a time</span>
        <select value="" onChange={(e) => goYear(Number(e.target.value))}>
          <option value="" disabled>
            Go to
          </option>
          {jumps.map(([name, year]) => (
            <option key={name} value={year}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <Find items={items} last={last} goEvent={goEvent} goYear={goYear} />
      <div ref={box} className="wall-show">
        <button aria-expanded={menu} onClick={() => setMenu(!menu)}>
          Show
        </button>
        {menu && (
          <fieldset className="wall-menu">
            <legend className="sr-only">What the chart shows</legend>
            {box1("bible", "The Bible", "bible")}
            {box1("church", "The church", "church")}
            {box1("people", "Lives, reigns and books")}
            {box1("science", "Science and inventions")}
            <hr />
            {rivers.map((r) => box1(r.band as keyof Show, r.name, r.band))}
            <hr />
            <Link href="/timeline/list" prefetch={false}>
              How the years are counted
            </Link>
            <Link href="/sources#timeline-pictures" prefetch={false}>
              Where the pictures are from
            </Link>
          </fieldset>
        )}
      </div>
      <Link href="/timeline/list" prefetch={false} className="wall-list">
        List
      </Link>
    </div>
  );
}

export function Zoom({ zoom, last, zoomTo }: { zoom: number; last: number; zoomTo: (z: number) => void }) {
  return (
    <div className="wall-zoom" role="group" aria-label="Zoom">
      <button className="wall-all" onClick={() => zoomTo(0)} disabled={zoom === 0} aria-label="All of the timeline at once">
        All
      </button>
      <button onClick={() => zoomTo(zoom - 1)} disabled={zoom === 0} aria-label="Zoom out">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2 7h10" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <button onClick={() => zoomTo(zoom + 1)} disabled={zoom === last} aria-label="Zoom in">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2 7h10M7 2v10" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </div>
  );
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "");

/** "500 bc", "ad 70", "1969" */
function asYear(q: string, last: number) {
  const m = /^(ad\s*)?(\d{1,4})\s*(bc|bce|ad|ce)?$/.exec(q.trim().toLowerCase());
  if (!m || (!m[1] && !m[3] && m[2].length < 3)) return undefined;
  const y = m[3]?.startsWith("b") ? -Number(m[2]) : Number(m[2]);
  return y >= -4004 && y <= last - 4004 && y !== 0 ? y : undefined;
}

function Find({ items, last, goEvent, goYear }: Pick<Props, "items" | "last" | "goEvent" | "goYear">) {
  const [q, setQ] = useState("");
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(0);
  const year = asYear(q, last);
  const found = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    if (!words.length || q.trim().length < 2) return [];
    return items
      .map((e) => {
        const name = plain(e.name);
        if (!words.every((w) => name.includes(w))) return null;
        return { e, score: (name.startsWith(words[0]) ? 0 : name.includes(` ${words[0]}`) ? 1 : 2) - e.rank * 0.1 };
      })
      .filter((r) => r !== null)
      .sort((a, b) => a.score - b.score)
      .slice(0, 8)
      .map((r) => r.e);
  }, [q, items]);
  const rows: { key: string; text: string; side: string; go: () => void }[] = [
    ...(year ? [{ key: "year", text: `Go to ${year < 0 ? `${-year} BC` : `AD ${year}`}`, side: "", go: () => goYear(year) }] : []),
    ...found.map((e) => ({ key: e.id, text: e.name, side: e.label, go: () => goEvent(e.id) })),
  ];
  const pick = (i: number) => {
    const r = rows[i];
    if (!r) return;
    setOn(false);
    setQ("");
    r.go();
  };
  const listed = on && q.trim().length > 1;
  return (
    <div className="wall-find">
      <input
        type="search"
        placeholder="Find an event or year"
        aria-label="Find an event or year"
        role="combobox"
        aria-expanded={listed}
        aria-controls="wall-found"
        aria-activedescendant={listed && rows[at] ? `wall-found-${at}` : undefined}
        value={q}
        onChange={(e) => (setQ(e.target.value), setAt(0), setOn(true))}
        onFocus={() => setOn(true)}
        onBlur={() => setTimeout(() => setOn(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setAt(Math.min(rows.length - 1, at + 1));
          else if (e.key === "ArrowUp") setAt(Math.max(0, at - 1));
          else if (e.key === "Enter") pick(at);
          else if (e.key === "Escape") return setOn(false);
          else return;
          e.preventDefault();
        }}
      />
      {listed && (
        <ul id="wall-found" role="listbox" aria-label="Events found">
          {rows.map((r, i) => (
            <li key={r.key} id={`wall-found-${i}`} role="option" aria-selected={i === at} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(i)}>
              <span>{r.text}</span>
              <span>{r.side}</span>
            </li>
          ))}
          {!rows.length && <li className="none">No event has these words in its name.</li>}
        </ul>
      )}
    </div>
  );
}
