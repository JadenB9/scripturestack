"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { bookOf, chapterNumber } from "@/lib/chapters";
import { BOOKS, GENRE_COLORS, type Genre } from "@/lib/data/books";
import { THREADS } from "@/lib/data/threads";
import { parseReference, refLabel } from "@/lib/reference";
import type { VerseLinks } from "@/lib/references";
import { useJson } from "@/lib/use-json";
import { type Arcs, arcsOf, atLeast, otherEnd, readArcs, type Side } from "@/lib/wall";
import about from "../../../data/xrefs/about.json";
import { Pick as Choice } from "../Pick";
import { useTheme } from "../ThemeProvider";
import { Card } from "./Card";
import { readColors } from "./colors";
import type { Colors, Lit } from "./draw";
import { Overview } from "./Overview";
import { Painter } from "./painter";
import { chapterLabel, chaptersOf, homeBook, type Pick, readPick, steps, type VerseAt, writePick } from "./pick";
import { type View, WallChart, type WallHandle, type Zoom } from "./WallChart";
import { WallList } from "./WallList";

const BOOKS_ZOOM = 14;
const CHAPTERS_ZOOM = 28;
const LEAST = 5;
const SIDES: Array<[string, string]> = [
  ["", "All chapters"],
  ["0", "Old Testament only"],
  ["1", "New Testament only"],
  ["2", "The two Testaments"],
];
const GENRES: Array<[string, Genre]> = [
  ["Law", "Law"],
  ["History", "History"],
  ["Poetry", "Poetry"],
  ["Wisdom", "Wisdom"],
  ["Prophets", "Prophecy"],
  ["Gospels", "Gospel"],
  ["Letters", "Epistle"],
  ["Daniel, Revelation", "Apocalyptic"],
];

type Loaded = { arcs: Arcs; painter: Painter; titles: string[] };

export function ReferenceWall() {
  const { theme } = useTheme();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [colors, setColors] = useState<Colors | null>(null);
  const [zoom, setZoom] = useState<Zoom>(BOOKS_ZOOM);
  const [least, setLeast] = useState(LEAST);
  const [side, setSide] = useState<Side | null>(null);
  const [pick, setPickState] = useState<Pick | null>(null);
  const [list, setList] = useState(false);
  const [filters, setFilters] = useState(false);
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const [view, setView] = useState<View>({ from: 0, to: 100 });
  const wall = useRef<WallHandle>(null);

  useEffect(() => {
    let current = true;
    let painter: Painter | undefined;
    const get = (name: string) =>
      fetch(`/references/${name}`).then((r) => {
        if (!r.ok) throw new Error(`${r.status} from ${name}`);
        return r;
      });
    Promise.all([get("chapters.bin").then((r) => r.arrayBuffer()), get("titles.json").then((r) => r.json())]).then(
      ([file, titles]) => {
        if (!current) return;
        const arcs = readArcs(file);
        painter = new Painter(arcs, file);
        setLoaded({ arcs, painter, titles });
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
      painter?.close();
    };
  }, [tries]);

  // The provider sets the class on <html> before it tells us the theme.
  useEffect(() => setColors(readColors()), [theme]);

  // --- choosing ------------------------------------------------------------------

  const bring = useCallback((next: Pick, smooth = true) => {
    // The card takes room from the wall first.
    requestAnimationFrame(() => requestAnimationFrame(() => wall.current?.show(...chaptersOf(next), smooth)));
  }, []);
  /** `stay` when the thing was clicked on the wall, so it is in view already. */
  const choose = useCallback(
    (next: Pick | null, stay = false) => {
      setPickState((old) => {
        if (!next && old && !list) {
          const [from] = chaptersOf(old);
          requestAnimationFrame(() => wall.current?.focus(from));
        }
        return next;
      });
      const q = writePick(next);
      if (list) q.set("view", "list");
      history.replaceState(history.state, "", window.location.pathname + (q.size ? `?${q}` : ""));
      if (!next) return;
      if (next.kind === "thread") setZoom("whole");
      else if (!stay) bring(next);
    },
    [bring, list],
  );

  useEffect(() => {
    if (!loaded) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get("view") === "list") setList(true);
    const first = readPick(q);
    if (!first) return;
    setPickState(first);
    if (first.kind === "thread") setZoom("whole");
    else {
      if (first.kind !== "book") setZoom(CHAPTERS_ZOOM);
      bring(first, false);
    }
  }, [loaded, bring]);

  useEffect(() => {
    if (!pick) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) choose(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, choose]);

  const switchTo = (toList: boolean) => {
    setList(toList);
    const q = writePick(pick);
    if (toList) q.set("view", "list");
    history.replaceState(history.state, "", window.location.pathname + (q.size ? `?${q}` : ""));
    if (!toList && pick) bring(pick, false);
  };
  const zoomTo = (next: Zoom) => {
    if (next === zoom) return;
    wall.current?.keep(pick && pick.kind !== "thread" && pick.kind !== "arc" ? chaptersOf(pick)[0] : undefined);
    setZoom(next);
  };
  const lookUp = (e: React.FormEvent) => {
    e.preventDefault();
    const at = parseReference(typed);
    setWrong(!at);
    if (!at) return;
    // Puts the keyboard of a phone away, which lies over the card.
    (document.activeElement as HTMLElement | null)?.blur();
    if (at.verse) choose({ kind: "verse", at: at as VerseAt });
    else choose({ kind: "chapter", chapter: chapterNumber(at.book, at.chapter) });
  };

  // --- what is lit up --------------------------------------------------------------

  const arcs = loaded?.arcs;
  const shown = useMemo(() => {
    if (!arcs) return [];
    const all = Array.from({ length: atLeast(arcs, least) }, (_, i) => i);
    return side === null ? all : all.filter((i) => arcs.side[i] === side);
  }, [arcs, least, side]);

  const verse = pick?.kind === "verse" ? pick.at : null;
  const links = useJson<VerseLinks>(
    verse ? `/api/references/${encodeURIComponent(verse.book)}?chapter=${verse.chapter}&verse=${verse.verse}` : null,
  ).data;

  const { lit, names } = useMemo((): { lit: Lit | null; names: Array<{ chapter: number; name: string }> } => {
    if (!arcs || !pick) return { lit: null, names: [] };
    const [from, to] = chaptersOf(pick);
    if (pick.kind === "thread") {
      const lines = steps(pick.id).map(([a, b]) => [a, b].map((r) => chapterNumber(r.book, r.chapter)) as [number, number]);
      const order = [pick.step, ...lines.keys()];
      const all = steps(pick.id);
      return {
        lit: { arcs: [], from, to, lines, strong: pick.step },
        names: order.flatMap((k) => all[k].map((r, e) => ({ chapter: lines[k][e], name: refLabel(r) }))),
      };
    }
    if (pick.kind === "verse") {
      const refs = links?.references.slice(0, 20) ?? [];
      const ends = refs.map((r) => ({ chapter: chapterNumber(r.book, r.chapter), name: r.label }));
      return {
        lit: { arcs: [], from, to, lines: ends.map((e) => [from, e.chapter]), strong: -1 },
        names: [{ chapter: from, name: refLabel(pick.at) }, ...ends],
      };
    }
    if (pick.kind === "arc") {
      const both = arcsOf(arcs, pick.a);
      return {
        lit: { arcs: both, from: pick.a, to: pick.a, lines: [], strong: both.findIndex((i) => arcs.b[i] === pick.b) },
        names: [pick.a, pick.b].map((c) => ({ chapter: c, name: chapterLabel(c) })),
      };
    }
    let mine = arcsOf(arcs, from, to);
    if (pick.kind === "book") {
      if (pick.other !== null) {
        const other = pick.other;
        mine = mine.filter((i) => bookOf(otherEnd(arcs, i, from, to)) === other);
      } else mine = mine.filter((i) => arcs.n[i] >= least && (side === null || arcs.side[i] === side));
    }
    return {
      lit: { arcs: mine, from, to, lines: [], strong: -1 },
      names: mine.slice(0, 14).map((i) => otherEnd(arcs, i, from, to)).map((c) => ({ chapter: c, name: chapterLabel(c) })),
    };
  }, [arcs, pick, links, least, side]);

  const chosen = useMemo(() => {
    if (!pick || pick.kind === "thread" || pick.kind === "arc") return null;
    const [from, to] = chaptersOf(pick);
    return { from, to };
  }, [pick]);
  const look = useMemo(
    () => colors && { least, side, colors: colors.sides, dark: theme === "dark" },
    [colors, least, side, theme],
  );
  const book = homeBook(pick);

  return (
    <div className="wall" data-filters={filters || undefined}>
      <div className="wall-bar">
        <h1>Cross-references</h1>
        <button className="btn wall-more" aria-expanded={filters} onClick={() => setFilters(!filters)}>
          Look up and filter
        </button>
        <div className="wall-filters">
          <form onSubmit={lookUp} className="flex items-end">
            <label className="small">
              <span className="block">Verse or chapter</span>
              <input
                value={typed}
                onChange={(e) => (setTyped(e.target.value), setWrong(false))}
                placeholder="Romans 8:28"
                aria-invalid={wrong}
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby={wrong ? "wall-wrong" : undefined}
                className="mt-1 h-(--tap) w-36"
              />
            </label>
            <button className="btn -ml-px h-(--tap)">Look up</button>
          </form>
          <Choice
            label="Book"
            value={book === null ? "" : BOOKS[book].name}
            onChange={(name) =>
              choose(name ? { kind: "book", book: BOOKS.findIndex((b) => b.name === name), other: null } : null)
            }
            options={[["", "All"], ...BOOKS.map((b) => [b.name, b.name] as const)]}
          />
          <Choice
            label="Between"
            value={side === null ? "" : String(side)}
            onChange={(v) => setSide(v ? (Number(v) as Side) : null)}
            options={SIDES}
          />
          <label className="small">
            <span className="block">
              At least <span className="num">{least}</span> references
            </span>
            <input
              type="range"
              min={about.least}
              max={40}
              value={least}
              onChange={(e) => setLeast(Number(e.target.value))}
              className="mt-1 block h-(--tap) w-28"
            />
          </label>
        </div>
        <div className="wall-zoom">
          {!list && (
            <>
              <div className="wall-seg" role="group" aria-label="Zoom">
                <button aria-pressed={zoom === "whole"} onClick={() => zoomTo("whole")}>
                  Whole Bible
                </button>
                <button aria-pressed={zoom === BOOKS_ZOOM} onClick={() => zoomTo(BOOKS_ZOOM)}>
                  Books
                </button>
                <button aria-pressed={zoom === CHAPTERS_ZOOM} onClick={() => zoomTo(CHAPTERS_ZOOM)}>
                  Chapters
                </button>
              </div>
              <div className="wall-seg wall-steps">
                <button aria-label="Zoom out" title="Zoom out" onClick={() => wall.current?.zoom(1 / 1.4)}>
                  <Sign />
                </button>
                <button aria-label="Zoom in" title="Zoom in" onClick={() => wall.current?.zoom(1.4)}>
                  <Sign plus />
                </button>
              </div>
            </>
          )}
          <div className="wall-seg" role="group" aria-label="Show as">
            <button aria-pressed={!list} onClick={() => switchTo(false)}>
              Wall
            </button>
            <button aria-pressed={list} onClick={() => switchTo(true)}>
              List
            </button>
          </div>
        </div>
      </div>
      {wrong && (
        <p role="alert" id="wall-wrong" className="wall-wrong">
          That isn’t a place this page can find. Write it like Romans 8:28 or Isaiah 53.
        </p>
      )}

      <div className="wall-guide">
        <div className="wall-threads" role="group" aria-label="Follow a thread">
          <span>Follow a thread:</span>
          {THREADS.map((t) => {
            const on = pick?.kind === "thread" && pick.id === t.id;
            return (
              <button
                key={t.id}
                aria-pressed={on}
                title={t.about}
                onClick={() => choose(on ? null : { kind: "thread", id: t.id, step: 0 })}
              >
                {t.title}
              </button>
            );
          })}
        </div>
        <About />
      </div>

      <div className="wall-main">
        {failed ? (
          <p className="wall-wait">
            The wall didn’t load.{" "}
            <button className="link" onClick={() => (setFailed(false), setTries(tries + 1))}>
              Try again
            </button>
          </p>
        ) : !loaded || !colors || !look ? (
          <p className="wall-wait faint">Loading {about.references.toLocaleString("en-US")} references</p>
        ) : list ? (
          <WallList
            key={book}
            arcs={loaded.arcs}
            titles={loaded.titles}
            shown={shown}
            book={book}
            pick={pick}
            onPick={choose}
          />
        ) : (
          <div className="wall-stage" id="wall-chapters">
            <Legend pick={pick} />
            <WallChart
              ref={wall}
              arcs={loaded.arcs}
              painter={loaded.painter}
              titles={loaded.titles}
              colors={colors}
              dark={theme === "dark"}
              zoom={zoom}
              onZoom={setZoom}
              least={least}
              side={side}
              lit={lit}
              names={names}
              chosen={chosen}
              onView={setView}
              onPick={(p) => {
                if (p.type === "arc") choose({ kind: "arc", a: loaded.arcs.a[p.arc], b: loaded.arcs.b[p.arc] }, true);
                else if (p.type === "chapter") choose({ kind: "chapter", chapter: p.chapter });
                else choose({ kind: "book", book: p.book, other: null });
              }}
            />
            <Overview
              arcs={loaded.arcs}
              colors={colors}
              lit={lit}
              painter={loaded.painter}
              look={look}
              view={view}
              chosen={chosen}
              onMove={(c) => wall.current?.scrollTo(c)}
            />
          </div>
        )}
        {loaded && pick && (
          <Card pick={pick} arcs={loaded.arcs} titles={loaded.titles} shown={shown} onPick={choose} />
        )}
      </div>
    </div>
  );
}

/** What the colors mean. The steps of a thread and the links of a verse are all red. */
function Legend({ pick }: { pick: Pick | null }) {
  if (pick?.kind === "thread" || pick?.kind === "verse") return null;
  const items: Array<[string, string]> = pick
    ? GENRES.map(([name, g]) => [name, GENRE_COLORS[g]])
    : [
        ["in the Old Testament", "var(--g-law)"],
        ["in the New Testament", "var(--g-gospel)"],
        ["from one to the other", "var(--red)"],
      ];
  return (
    <p className="wall-legend">
      <span>{pick ? "Leads to:" : "Arcs:"}</span>
      {items.map(([name, color]) => (
        <span key={name}>
          <i style={{ background: color }} />
          {name}
        </span>
      ))}
    </p>
  );
}

function About() {
  return (
    <details>
      <summary>About this wall</summary>
      <div>
        <p>
          All {(1189).toLocaleString("en-US")} chapters of the Bible stand in a row, each one the same width. An arc
          joins two chapters that refer to each other, and the thicker it is, the more references join them.
        </p>
        <p>
          Chapters joined by fewer than {about.least} references have no arc, but you find those references when you
          pick a chapter or look up a verse.
        </p>
        <p>
          The {about.references.toLocaleString("en-US")} references and their votes come from readers of{" "}
          <a href="https://www.openbible.info/labs/cross-references/" className="link">
            OpenBible.info
          </a>{" "}
          (CC BY), as of{" "}
          {new Date(about.date).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}. The{" "}
          <Link href="/sources#pictures" prefetch={false} className="link">
            pictures
          </Link>{" "}
          are old art, manuscripts and photos of the places.
        </p>
        <p>Scroll, drag or use the arrow keys to move. Pinch to zoom, or hold Ctrl and scroll.</p>
      </div>
    </details>
  );
}

const Sign = ({ plus }: { plus?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d={plus ? "M8 3v10M3 8h10" : "M3 8h10"} stroke="currentColor" strokeWidth="1.5" />
  </svg>
);
