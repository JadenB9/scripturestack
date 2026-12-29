"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { bookOf, chapterAt, CHAPTERS, FIRST_CHAPTER } from "@/lib/chapters";
import { BOOK_PICTURES } from "@/lib/data/book-pictures";
import { BOOKS, GENRE_COLORS } from "@/lib/data/books";
import { refLabel } from "@/lib/reference";
import { byTouch } from "@/lib/screen";
import { type Arcs, arcAt, arcsOf, atLeast, placeCards, type Side } from "@/lib/wall";
import { type Colors, drawLit, drawNames, type Lit } from "./draw";
import { fitTitle } from "./fit-title";
import type { Painter } from "./painter";

export const PAD = 12;
const PIECE = 1024;
const STRIP = 24;
const CARD = 104;
const NAME = 14;
/** Below this zoom the pictures would stand too far from their books. */
const PICTURES_FROM = 10;

export type Zoom = number | "whole";
export type Hover = { type: "arc"; arc: number } | { type: "chapter"; chapter: number } | null;
/** A finger covers what it points at, so it may miss an arc or the row of chapters by this much. */
const THUMB = 12;
export type WallHandle = {
  /** Brings chapters into view: the middle of them, or the first when they don't fit. */
  show: (from: number, to?: number, smooth?: boolean) => void;
  scrollTo: (chapter: number) => void;
  focus: (chapter: number) => void;
  /** Says what has to stay in the middle when the zoom changes next. */
  keep: (chapter?: number) => void;
  zoom: (factor: number) => void;
};
export type View = { from: number; to: number };

type Props = {
  arcs: Arcs;
  painter: Painter;
  colors: Colors;
  dark: boolean;
  titles: string[];
  zoom: Zoom;
  onZoom: (unit: number) => void;
  least: number;
  side: Side | null;
  lit: Lit | null;
  /** names for the far ends of what is lit up */
  names: Array<{ chapter: number; name: string }>;
  chosen: { from: number; to: number } | null;
  onPick: (pick: { type: "arc"; arc: number } | { type: "chapter"; chapter: number } | { type: "book"; book: number }) => void;
  onView: (view: View) => void;
};

const label = (chapter: number) => refLabel(chapterAt(chapter));
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wholeUnit = (width: number) => Math.max(0.2, (width - PAD * 2) / CHAPTERS);

export const WallChart = forwardRef<WallHandle, Props>(function WallChart(props, handle) {
  const { arcs, painter, colors, dark, titles, zoom, onZoom, least, side, lit, names, chosen, onPick, onView } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [range, setRange] = useState({ from: 0, to: 60, first: 0, last: 1 });
  const [hover, setHover] = useState<Hover>(null);
  const [active, setActive] = useState(0);

  const unit = zoom === "whole" ? wholeUnit(size.width) : zoom;
  const total = PAD * 2 + CHAPTERS * unit;
  // On a phone with the card open there is no room for pictures.
  const low = size.height < 340;
  const mode = low && unit >= PICTURES_FROM ? "labels" : low ? "kinds" : unit >= PICTURES_FROM ? "pictures" : unit * CHAPTERS >= BOOKS.length * NAME ? "names" : "kinds";
  const showTitles = unit >= 19 && size.height > 560;
  const titleBand = showTitles ? Math.min(136, Math.round(size.height * 0.19)) : 0;
  const cardBand = mode === "pictures" ? (size.height > 520 ? 176 : 132) : mode === "names" ? 138 : 26;
  const height = Math.max(90, size.height - STRIP - titleBand - cardBand);

  /** Before the zoom changes: which place of the wall has to stay where it is. */
  const anchor = useRef<{ chapter: number; x: number } | null>(null);
  const live = useRef({ unit, size, height, lit, hover, names });
  live.current = { unit, size, height, lit, hover, names };

  useLayoutEffect(() => {
    const el = scroller.current!;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // --- what is in view ---------------------------------------------------------

  const paintOver = useCallback(() => {
    const canvas = over.current;
    const el = scroller.current;
    if (!canvas || !el) return;
    const { unit, size, height, lit, hover, names } = live.current;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(size.width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, size.width, height);
    const x = el.scrollLeft - PAD;
    const chapter = hover?.type === "chapter" ? hover.chapter : null;
    const shown =
      chapter !== null ? { arcs: arcsOf(arcs, chapter), from: chapter, to: chapter, lines: [], strong: -1 } : lit;
    if (shown) drawLit(ctx, arcs, shown, unit, height, colors, x, size.width);
    if (chapter !== null) {
      const ends = arcsOf(arcs, chapter).map((i) => (arcs.a[i] === chapter ? arcs.b[i] : arcs.a[i]));
      drawNames(ctx, ends.slice(0, 12).map((c) => ({ chapter: c, name: label(c) })), unit, height, colors, x, size.width);
    } else if (lit) drawNames(ctx, names, unit, height, colors, x, size.width);
    if (hover?.type === "arc") {
      const one = { arcs: [hover.arc], from: 0, to: 0, lines: [], strong: 0 };
      drawLit(ctx, arcs, one, unit, height, colors, x, size.width);
    }
  }, [arcs, colors]);

  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const { unit, size } = live.current;
    const at = (x: number) => Math.max(0, Math.min(CHAPTERS - 1, Math.floor((x - PAD) / unit)));
    const from = at(el.scrollLeft);
    const to = at(el.scrollLeft + size.width);
    onView({ from: Math.max(0, (el.scrollLeft - PAD) / unit), to: Math.min(CHAPTERS, (el.scrollLeft + size.width - PAD) / unit) });
    // In steps, so that not every pixel of scrolling asks React for work.
    const next = {
      from: Math.max(0, Math.floor(from / 8) * 8 - 8),
      to: Math.min(CHAPTERS - 1, Math.ceil(to / 8) * 8 + 8),
      first: Math.max(0, Math.floor(el.scrollLeft / PIECE - 0.6)),
      last: Math.floor((el.scrollLeft + size.width) / PIECE + 0.6),
    };
    setRange((r) => (r.from === next.from && r.to === next.to && r.first === next.first && r.last === next.last ? r : next));
    paintOver();
  }, [onView, paintOver]);

  useLayoutEffect(() => {
    const el = scroller.current!;
    if (anchor.current) el.scrollLeft = PAD + anchor.current.chapter * unit - anchor.current.x;
    anchor.current = null;
    update();
  }, [unit, size, update]);
  useEffect(paintOver, [paintOver, lit, names, hover, height]);

  useEffect(() => {
    const el = scroller.current!;
    let frame = 0;
    const onScroll = () => {
      // What was under the pointer has moved on.
      if (live.current.hover?.type === "arc") {
        setHover(null);
        tip.current!.hidden = true;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [update]);

  // --- moving ------------------------------------------------------------------

  const zoomAt = useCallback(
    (factor: number, x: number) => {
      const el = scroller.current!;
      const { unit, size } = live.current;
      const next = Math.max(wholeUnit(size.width), Math.min(56, unit * factor));
      anchor.current = { chapter: (el.scrollLeft + x - PAD) / unit, x };
      onZoom(next);
    },
    [onZoom],
  );

  useImperativeHandle(handle, () => ({
    show(from, to = from, smooth = true) {
      const el = scroller.current!;
      const { unit, size } = live.current;
      const wide = (to - from + 1) * unit;
      const left = wide < size.width ? PAD + from * unit - (size.width - wide) / 2 : PAD + from * unit - 40;
      el.scrollTo({ left, behavior: smooth && !calm() ? "smooth" : "auto" });
    },
    scrollTo(chapter) {
      const { unit, size } = live.current;
      scroller.current!.scrollLeft = PAD + chapter * unit - size.width / 2;
    },
    focus(chapter) {
      const el = scroller.current;
      const button =
        el?.querySelector<HTMLElement>(`[data-chapter="${chapter}"]`) ??
        el?.querySelector<HTMLElement>(`[data-book="${bookOf(chapter)}"]`);
      (button ?? el)?.focus({ preventScroll: true });
    },
    keep(chapter) {
      const { unit, size } = live.current;
      const x = size.width / 2;
      anchor.current = { chapter: chapter ?? (scroller.current!.scrollLeft + x - PAD) / unit, x };
    },
    zoom: (factor) => zoomAt(factor, live.current.size.width / 2),
  }));

  useEffect(() => {
    const el = scroller.current!;
    const onWheel = (e: WheelEvent) => {
      const step = e.deltaMode === 1 ? 32 : 1;
      if (e.ctrlKey) {
        e.preventDefault();
        zoomAt(Math.exp(-e.deltaY * step * 0.004), e.clientX - el.getBoundingClientRect().left);
      } else if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * step;
      }
    };
    // Two fingers zoom. One finger scrolls by itself.
    let apart = 0;
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => e.touches.length === 2 && (apart = gap(e.touches));
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !apart) return;
      e.preventDefault();
      const now = gap(e.touches);
      if (Math.abs(now / apart - 1) < 0.04) return;
      zoomAt(now / apart, (e.touches[0].clientX + e.touches[1].clientX) / 2 - el.getBoundingClientRect().left);
      apart = now;
    };
    const onEnd = () => (apart = 0);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
    };
  }, [zoomAt]);

  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      if (Math.abs(e.clientX - d.x) > 4) d.moved = true;
      if (d.moved) {
        scroller.current!.scrollLeft = d.left - (e.clientX - d.x);
        scroller.current!.dataset.dragging = "";
      }
    };
    const up = () => {
      if (!drag.current) return;
      dragged.current = drag.current.moved;
      drag.current = null;
      if (scroller.current) delete scroller.current.dataset.dragging;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  /** Moves the keyboard to a chapter, which has to be drawn first. */
  const goTo = (chapter: number, kind: "chapter" | "book") => {
    const c = Math.max(0, Math.min(CHAPTERS - 1, chapter));
    const el = scroller.current!;
    const x = PAD + (c + 0.5) * unit - el.scrollLeft;
    if (x < 60 || x > size.width - 60) el.scrollLeft += x - size.width / 2;
    flushSync(() => {
      setActive(c);
      update();
    });
    el.querySelector<HTMLElement>(`[data-${kind}="${kind === "book" ? bookOf(c) : c}"]`)?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.metaKey) return;
    const el = scroller.current!;
    const target = e.target as HTMLElement;
    const by = (left: number) => el.scrollBy({ left, behavior: calm() ? "auto" : "smooth" });
    const chapter = target.dataset.chapter;
    const book = target.dataset.book;
    const turn = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (turn && chapter) goTo(Number(chapter) + turn, "chapter");
    else if (turn && book) {
      const next = Number(book) + turn;
      if (BOOKS[next]) goTo(FIRST_CHAPTER[next], "book");
    } else if (turn) by(turn * Math.max(160, size.width * 0.2));
    else if (e.key === "PageDown") by(size.width * 0.9);
    else if (e.key === "PageUp") by(-size.width * 0.9);
    else if (e.key === "Home") chapter ? goTo(0, "chapter") : by(-total);
    else if (e.key === "End") chapter ? goTo(CHAPTERS - 1, "chapter") : by(total);
    else if (e.key === "+" || e.key === "=") zoomAt(1.4, size.width / 2);
    else if (e.key === "-") zoomAt(1 / 1.4, size.width / 2);
    else return;
    e.preventDefault();
  };

  // --- pointing ----------------------------------------------------------------

  const count = useMemo(() => atLeast(arcs, least), [arcs, least]);
  const litArcs = useMemo(() => (lit?.arcs.length ? new Set(lit.arcs) : null), [lit]);
  const shown = useCallback(
    (i: number) => (litArcs ? litArcs.has(i) : lit ? false : i < count && (side === null || arcs.side[i] === side)),
    [litArcs, lit, count, side, arcs],
  );
  /** What is under the pointer: an arc above the line, a chapter on it. */
  const under = (e: { clientX: number; clientY: number }, miss = 0): Hover => {
    const box = scroller.current!.getBoundingClientRect();
    const x = e.clientX - box.left + scroller.current!.scrollLeft - PAD;
    const y = height - (e.clientY - box.top);
    if (y >= miss) {
      const arc = arcAt(arcs, shown, x, y, unit, height, 5 + miss);
      return arc < 0 ? null : { type: "arc", arc };
    }
    const chapter = Math.floor(x / unit);
    return y > -STRIP - titleBand - miss && chapter >= 0 && chapter < CHAPTERS ? { type: "chapter", chapter } : null;
  };
  const pickAt = (e: { clientX: number; clientY: number }) => {
    const touch = byTouch();
    const hit = under(e, touch ? THUMB : 0);
    if (!hit) return;
    // Where the chapters are thinner than a line, a finger can only mean the book.
    if (touch && hit.type === "chapter" && unit < 4.4) onPick({ type: "book", book: bookOf(hit.chapter) });
    else onPick(hit);
  };
  const frame = useRef(0);
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || drag.current?.moved) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!scroller.current) return;
      const next = under({ clientX, clientY });
      setHover((h) =>
        h?.type === next?.type &&
        (h?.type === "arc" ? h.arc === (next as { arc: number }).arc : h?.type === "chapter" ? h.chapter === (next as { chapter: number }).chapter : true)
          ? h
          : next,
      );
      const box = scroller.current.getBoundingClientRect();
      const el = tip.current!;
      el.textContent = next ? describe(next) : "";
      el.hidden = !next;
      const wide = el.offsetWidth;
      const x = Math.max(4, Math.min(box.width - wide - 4, clientX - box.left - wide / 2));
      const y = next?.type === "chapter" ? height - 58 : clientY - box.top - 40;
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(4, y))}px)`;
    });
  };
  const describe = (h: NonNullable<Hover>) => {
    if (h.type === "arc") return `${label(arcs.a[h.arc])} and ${label(arcs.b[h.arc])}: ${arcs.n[h.arc]} references`;
    return `${label(h.chapter)}, ${titles[h.chapter]}: ${arcs.totals[h.chapter].toLocaleString("en-US")} references`;
  };
  const leave = () => {
    cancelAnimationFrame(frame.current);
    setHover(null);
    if (tip.current) tip.current.hidden = true;
  };

  // --- drawing -----------------------------------------------------------------

  const look = useMemo(
    () => ({ unit, height, least, side, colors: colors.sides, dark }),
    [unit, height, least, side, colors, dark],
  );
  const pieces = [];
  if (size.width) for (let i = range.first; i <= range.last && i * PIECE < total; i++) pieces.push(i);
  const quiet = !!lit || hover?.type === "chapter";
  const every = unit >= 17 ? 1 : unit >= 4.4 ? 5 : 0;

  return (
    <div className="wall-view">
      <div
        ref={scroller}
        className="wall-scroll"
        tabIndex={0}
        role="group"
        aria-label="The chapters of the Bible from left to right, with arcs between them. Scroll sideways, or use the arrow keys."
        onKeyDown={onKeyDown}
        onPointerMove={onPointerMove}
        onPointerLeave={leave}
        onPointerDown={(e) => {
          dragged.current = false;
          if (e.pointerType === "mouse" && e.button === 0) {
            drag.current = { x: e.clientX, left: scroller.current!.scrollLeft, moved: false };
          }
        }}
        onClickCapture={(e) => {
          if (!dragged.current) return;
          dragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="wall-inner" style={{ width: total }}>
          <canvas
            ref={over}
            className="wall-over"
            style={{ width: size.width, height }}
            onClick={pickAt}
          />
          <div className="wall-arcs" data-quiet={quiet || undefined} style={{ height }} aria-hidden="true">
            {pieces.map((i) => (
              <PieceOfWall
                key={i}
                index={i}
                painter={painter}
                look={look}
                x={i * PIECE - PAD}
                width={Math.min(PIECE, total - i * PIECE)}
              />
            ))}
          </div>

          <div
            className="wall-strip"
            style={{ top: height, height: STRIP + titleBand, left: PAD, width: CHAPTERS * unit }}
            onClick={pickAt}
          >
            {BOOKS.map((b, i) => (
              <span
                key={b.name}
                className="wall-book"
                style={{
                  left: FIRST_CHAPTER[i] * unit,
                  width: Math.max(0.6, b.chapters * unit - (unit > 2 ? 1 : 0)),
                  height: STRIP,
                  background: GENRE_COLORS[b.genre],
                }}
              />
            ))}
            {chosen && (
              <span
                className="wall-chosen"
                style={{ left: chosen.from * unit, width: (chosen.to - chosen.from + 1) * unit, height: STRIP + titleBand }}
              />
            )}
            {every > 0 &&
              Array.from({ length: range.to - range.from + 1 }, (_, k) => {
                const c = range.from + k;
                const n = c - FIRST_CHAPTER[bookOf(c)] + 1;
                // Where only every fifth fits, the last one would run into the next book.
                const number = every === 1 || (n % every === 0 && n < BOOKS[bookOf(c)].chapters);
                return (
                  <button
                    key={c}
                    data-chapter={c}
                    data-first={n === 1 || undefined}
                    tabIndex={c === (active >= range.from && active <= range.to ? active : range.from) ? 0 : -1}
                    className="wall-chapter"
                    style={{ left: c * unit, width: unit }}
                    aria-label={`${label(c)}, ${titles[c]}, ${arcs.totals[c]} references`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActive(c);
                      onPick({ type: "chapter", chapter: c });
                    }}
                    onFocus={(e) => {
                      if (!e.currentTarget.matches(":focus-visible")) return;
                      setActive(c);
                      setHover({ type: "chapter", chapter: c });
                    }}
                    onBlur={leave}
                  >
                    <b style={{ height: STRIP }}>{number ? n : ""}</b>
                    {showTitles && <span style={{ height: titleBand }}>{fitTitle(titles[c], titleBand - 14, unit >= 26 ? 2 : 1)}</span>}
                  </button>
                );
              })}
          </div>

          <div className="wall-below" style={{ top: height + STRIP + titleBand, left: PAD, width: CHAPTERS * unit, height: cardBand }} onClick={pickAt}>
            {mode === "kinds" ? (
              <Kinds unit={unit} />
            ) : mode === "labels" ? (
              BOOKS.map((b, i) => (
                <span
                  key={b.name}
                  className="wall-kind"
                  style={{ left: FIRST_CHAPTER[i] * unit, width: b.chapters * unit }}
                >
                  {b.chapters * unit > 45 && <span>{b.name}</span>}
                </span>
              ))
            ) : (
              <Cards
                mode={mode}
                unit={unit}
                band={cardBand}
                chosen={chosen}
                active={bookOf(active)}
                onPick={(book) => onPick({ type: "book", book })}
              />
            )}
          </div>
        </div>
      </div>
      <div ref={tip} className="wall-tip" hidden />
    </div>
  );
});

function PieceOfWall({
  index,
  painter,
  look,
  x,
  width,
}: {
  index: number;
  painter: Painter;
  look: Parameters<Painter["paint"]>[4];
  x: number;
  width: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    let current = true;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    painter.paint(String(index), x, width, scale, look).then((picture) => {
      const el = canvas.current;
      if (!picture) return;
      if (!current || !el) return picture.close();
      el.width = picture.width;
      el.height = picture.height;
      el.getContext("bitmaprenderer")!.transferFromImageBitmap(picture);
      setDrawn(look.unit);
    });
    return () => {
      current = false;
    };
  }, [painter, look, x, width, index]);
  useEffect(() => () => painter.forget(String(index)), [painter, index]);
  // An old picture at another zoom would show arcs in the wrong place.
  return (
    <canvas
      ref={canvas}
      style={{ left: x + PAD, width, height: look.height, opacity: drawn === look.unit ? 1 : 0 }}
    />
  );
}

const KINDS: Array<[name: string, first: string, last: string]> = [
  ["Law", "Genesis", "Deuteronomy"],
  ["History", "Joshua", "Esther"],
  ["Poetry", "Job", "Song of Solomon"],
  ["Prophets", "Isaiah", "Malachi"],
  ["Gospels", "Matthew", "Acts"],
  ["Letters", "Romans", "Revelation"],
];
export function Kinds({ unit }: { unit: number }) {
  return KINDS.map(([name, first, last]) => {
    const from = FIRST_CHAPTER[BOOKS.findIndex((b) => b.name === first)];
    const end = BOOKS.findIndex((b) => b.name === last);
    const to = FIRST_CHAPTER[end] + BOOKS[end].chapters;
    return (
      <span key={name} className="wall-kind" style={{ left: from * unit, width: (to - from) * unit }}>
        {name}
      </span>
    );
  });
}

function Cards({
  mode,
  unit,
  band,
  chosen,
  active,
  onPick,
}: {
  mode: "pictures" | "names";
  unit: number;
  band: number;
  chosen: { from: number; to: number } | null;
  active: number;
  onPick: (book: number) => void;
}) {
  const width = mode === "pictures" ? CARD : NAME;
  const total = CHAPTERS * unit;
  const at = useMemo(() => {
    // A long book keeps its card at its start. A short one is centered on its card.
    const wanted = BOOKS.map((b, i) => FIRST_CHAPTER[i] * unit + Math.min(0, (b.chapters * unit - width) / 2));
    return placeCards(wanted, width, total);
  }, [unit, width, total]);
  const line = mode === "pictures" ? 14 : 26;
  return (
    <>
      <svg className="wall-lines" width={total} height={line} aria-hidden="true">
        {BOOKS.map((b, i) => {
          const long = b.chapters * unit >= width * 1.4;
          const from = long ? FIRST_CHAPTER[i] * unit + 0.5 : (FIRST_CHAPTER[i] + b.chapters / 2) * unit;
          const to = long ? Math.max(from, at[i] + 0.5) : at[i] + width / 2;
          return <path key={b.name} stroke={GENRE_COLORS[b.genre]} d={`M${from} 0V3L${to} ${line - 2}V${line}`} />;
        })}
      </svg>
      {BOOKS.map((b, i) => {
        const room = (at[i + 1] ?? total) - at[i];
        const picture = BOOK_PICTURES[i];
        const on = !!chosen && bookOf(chosen.from) === i;
        const common = {
          "data-book": i,
          tabIndex: i === active ? 0 : -1,
          "aria-pressed": on,
          onClick: (e: React.MouseEvent) => (e.stopPropagation(), onPick(i)),
        };
        if (mode === "names") {
          return (
            <button key={b.name} {...common} className="wall-name" style={{ left: at[i], width, top: line, height: band - line, color: on ? undefined : GENRE_COLORS[b.genre] }}>
              {b.name}
            </button>
          );
        }
        const wide = room > 340;
        return (
          <div key={b.name} className="wall-room" style={{ left: at[i], width: room, top: line, height: band - line }}>
            <button {...common} className="wall-card" data-wide={wide || undefined} style={{ width: wide ? 320 : CARD - 8 }}>
              <img src={`/references/books/small/${picture.file}`} alt="" loading="lazy" decoding="async" draggable={false} />
              <span>
                <strong>{b.name}</strong>
                {wide && <small>{b.theme}</small>}
              </span>
            </button>
          </div>
        );
      })}
    </>
  );
}
