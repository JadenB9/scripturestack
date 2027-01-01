"use client";

import { type CSSProperties, memo, type Ref, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { WallData, WallItem, WallLine } from "@/lib/data/wall/light";
import type { Period } from "@/lib/data/wall/periods";
import SHEET from "@/lib/data/wall/sheet.json";
import { band, current, type Flow, type RiverLabel, valueAt } from "./flow";
import type { Frame } from "./frame";
import { type Bar, crowdSize, crowdText, type Gap, pictureHeight, type Placed, ROW, wordWidth } from "./layout";
import { Names } from "./Names";
import type { Show } from "./Wall";

const TILE = 960;

type Props = {
  data: WallData;
  periods: Period[];
  items: Map<string, WallItem>;
  frame: Frame;
  cards: { up: Placed[]; down: Placed[] };
  empty: { up: Gap[]; down: Gap[] };
  bars: Map<string, Bar>;
  /** The names beside the lines, which move with the chart */
  beside: Ref<{ move: (left: number) => void }>;
  view: number;
  rivers: Flow;
  names: RiverLabel[];
  show: Show;
  from: number;
  to: number;
  width: number;
  pad: number;
  ppy: number;
  phone: boolean;
  open: string | null;
  focus: React.RefObject<string | null>;
  onOpen: (id: string) => void;
};

const yearsIn = (year: number) => (year < 0 ? year : year - 1) + 4004;
const yearText = (y: number) => (y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : String(y));

export function Sheet(p: Props) {
  const { frame, from, to, width, pad, ppy } = p;
  const tiles = useMemo(() => {
    const out = [];
    for (let i = Math.floor(from / TILE); i * TILE < Math.min(to, width); i++) out.push(i);
    return out;
  }, [from, to, width]);
  const inside = (a: number, b: number) => b >= from && a <= to;
  const [hot, setHot] = useState<{ id: string; left: number } | null>(null);
  const { onOpen } = p;
  // The larger picture stays inside the window.
  const onHot = useCallback((id: string | null) => setHot(id ? { id, left: root.current?.parentElement?.scrollLeft ?? 0 } : null), []);
  const root = useRef<HTMLDivElement>(null);

  const up = p.cards.up.filter((c) => inside(Math.min(c.x, c.left), c.left + c.width));
  const down = p.cards.down.filter((c) => inside(Math.min(c.x, c.left), c.left + c.width));
  const drawn = [...up.map((c) => ({ c, side: "up" as const })), ...down.map((c) => ({ c, side: "down" as const }))].sort(
    (a, b) => a.c.x - b.c.x,
  );

  const topOf = (c: Placed, side: "up" | "down") => (side === "up" ? frame.y.up + (frame.up - c.row - c.span) * frame.unit : frame.y.down + c.row * frame.unit);
  const peek = frame.crowd && hot ? drawn.find(({ c }) => c.id === hot.id) : undefined;

  // Back to the picture that was open
  useLayoutEffect(() => {
    if (p.open || !p.focus.current) return;
    root.current?.querySelector<HTMLElement>(`[data-id="${p.focus.current}"]`)?.focus({ preventScroll: true });
    p.focus.current = null;
  }, [p.open, p.focus]);

  return (
    <div ref={root} className="wall-sheet" style={{ width, height: frame.height }}>
      {tiles.map((i) => (
        <Tile key={i} i={i} frame={frame} rivers={p.rivers} pad={pad} ppy={ppy} width={width} last={p.data.last} />
      ))}

      {p.periods.map((e, i) => {
        const [a, b] = [i ? pad + yearsIn(e.from) * ppy : 0, i === p.periods.length - 1 ? width : pad + yearsIn(e.to) * ppy];
        if (!inside(a, b)) return null;
        const letter = ppy < 1 ? 11 : p.phone ? 12 : 13;
        const name = [e.name, e.short].find((n) => n && wordWidth(n, letter) * 1.06 + 12 <= b - a);
        return (
          <div key={e.id} className="wall-period" title={name === e.name ? undefined : e.name} style={{ left: a, width: b - a, height: frame.ribbon, lineHeight: `${frame.ribbon - 1}px`, fontSize: letter }}>
            {name && <span>{name}</span>}
          </div>
        );
      })}

      {frame.lanes > 0 &&
        p.data.lines.map((l) => {
          const bar = p.bars.get(l.id);
          const [a, b] = [pad + l.from * ppy, pad + l.to * ppy];
          if (!bar || !inside(a - (bar.beside === "before" ? bar.name : 0), b + (bar.beside ? bar.name + 4 : 0))) return null;
          return <Life key={l.id} l={l} bar={bar} left={a} width={b - a} top={frame.y.lanes + bar.lane * frame.lane} height={frame.lane - 2} letter={frame.letter} onOpen={onOpen} />;
        })}

      <svg
        className="wall-leads"
        style={{ left: from, width: Math.max(1, to - from), height: frame.height }}
        aria-hidden="true"
      >
        {drawn.map(({ c, side }) => (
          <Lead key={c.id} c={c} side={side} frame={frame} e={p.items.get(c.id)!} rivers={p.rivers} ox={from} at={p.items.get(c.id)!.at} hot={hot?.id === c.id} />
        ))}
      </svg>

      {p.names.map((n) => {
        const x = pad + n.at * ppy;
        return (
          inside(x - 120, x + 120) && (
            <span
              key={`${n.id}-${n.at}`}
              className="wall-river-name"
              data-band={n.band}
              data-from={Math.round(x - n.name.length * n.size * 0.24)}
              data-to={Math.round(x + n.name.length * n.size * 0.24)}
              style={{ left: x, top: frame.y.rivers + n.y, fontSize: n.size }}
            >
              {n.name}
            </span>
          )
        );
      })}

      {(["up", "down"] as const).map((side) =>
        p.empty[side].map(
          (g) =>
            inside(g.from, g.to) && (
              <div
                key={`${side}${g.from}`}
                className="wall-gap"
                style={{
                  left: g.from + 18,
                  width: g.to - g.from - 36,
                  top: side === "up" ? frame.y.upBend - ROW / 2 : frame.y.down + ROW / 2,
                }}
              >
                <span>{g.years} years</span>
              </div>
            ),
        ),
      )}

      {drawn.map(({ c, side }) => (
        <Card
          key={c.id}
          c={c}
          e={p.items.get(c.id)!}
          top={topOf(c, side)}
          side={side}
          far={frame.crowd ? frame.unit : 0}
          sheet={ppy < 3}
          open={p.open === c.id}
          onOpen={onOpen}
          onHot={onHot}
        />
      ))}
      {peek && <Peek e={p.items.get(peek.c.id)!} c={peek.c} top={topOf(peek.c, peek.side)} height={peek.c.span * frame.unit} from={hot!.left} view={p.view} room={frame.height} />}

      <Names ref={p.beside} regions={p.data.rivers} rivers={p.rivers} frame={frame} show={p.show} pad={pad} ppy={ppy} phone={p.phone} span={p.view / ppy} />
      <div className="wall-end" style={{ left: pad + p.data.last * ppy, top: frame.y.ruler, height: frame.ruler }} />
    </div>
  );
}

/** From so many pixels in a year on: years between two ticks, two labels and two large labels */
const STEPS: ReadonlyArray<readonly [number, readonly [number, number, number]]> = [
  [70, [1, 1, 10]],
  [25, [1, 5, 50]],
  [8, [1, 10, 100]],
  [3, [10, 50, 100]],
  [1.2, [10, 50, 500]],
  [0.6, [50, 100, 500]],
  [0.14, [100, 500, 1000]],
  [0, [500, 1000, 1000]],
];

const Tile = memo(function Tile({
  i,
  frame,
  rivers,
  pad,
  ppy,
  width,
  last,
}: {
  i: number;
  frame: Frame;
  rivers: Flow;
  pad: number;
  ppy: number;
  width: number;
  last: number;
}) {
  const x0 = i * TILE;
  const w = Math.min(TILE, width - x0);
  const y0 = Math.max(0, (x0 - pad) / ppy);
  const y1 = Math.min(last, (x0 + w - pad) / ppy);
  if (y1 <= y0 || w <= 0) return null;
  const shift = pad + y0 * ppy - x0;

  // Ticks far enough apart to read
  const [small, mid, big] = STEPS.find(([least]) => ppy >= least)![1];
  const ticks = [];
  // A label begun in the last tile goes on in this one.
  for (let y = Math.max(Math.ceil(-4004 / small), Math.floor((y0 - 90 / ppy - 4004) / small)) * small; ; y += small) {
    // There is no year 0, and the first year is worth a mark.
    if (y === 1 && small === 1) continue;
    const year = y || 1;
    const at = yearsIn(year);
    if (at > y1 + 1) break;
    if (at < 0 || at >= last) continue;
    const x = pad + at * ppy - x0;
    ticks.push({ year, x, k: year % big === 0 || year === 1 ? 2 : year % mid === 0 ? 1 : 0 });
  }
  const { ruler } = frame;
  const tight = big * ppy < 90;
  const by = tight ? 2 : 4;
  return (
    <svg className="wall-tile" style={{ left: x0, width: w, height: frame.height }} aria-hidden="true">
      {ticks.map(
        (t) =>
          t.k === 2 && (
            <path key={t.year} className="wall-century" d={`M${t.x} ${frame.ribbon}V${frame.y.ruler}M${t.x} ${frame.y.ruler + ruler}V${frame.height}`} />
          ),
      )}
      {frame.rivers > 0 && (
        <svg x={shift} y={frame.y.rivers} width={(y1 - y0) * ppy} height={frame.rivers}>
          {rivers.rivers.map((r) => (
            <path key={r.band} className="wall-thread" data-band={r.band} d={band(r, y0, y1, ppy)} />
          ))}
          {rivers.streams.map(
            (s, n) =>
              s.to + 12 > y0 &&
              s.from - 12 < y1 && (
                <g key={s.id} data-band={s.band} data-tone={n % 3}>
                  <path className="wall-stream" d={band(s, Math.max(y0, s.from - 14), Math.min(y1, s.to + 14), ppy)} transform={`translate(${(Math.max(y0, s.from - 14) - y0) * ppy} 0)`} />
                  {(ppy < 1 ? [] : ppy < 8 ? [0.33, 0.67] : [0.2, 0.4, 0.6, 0.8]).map((f) => (
                    <path key={f} className="wall-current" d={current(s, f, Math.max(y0, s.from - 6), Math.min(y1, s.to + 6), ppy)} transform={`translate(${(Math.max(y0, s.from - 6) - y0) * ppy} 0)`} />
                  ))}
                </g>
              ),
          )}
        </svg>
      )}
      <g transform={`translate(0 ${frame.y.ruler})`}>
        <rect className="wall-ruler" x={Math.max(0, shift)} width={(y1 - y0) * ppy + 0.5} height={ruler} />
        {ticks.map((t) => (
          <path key={t.year} className="wall-tick" d={`M${t.x} 0v${t.k ? 8 : 4}M${t.x} ${ruler}v${t.k ? -8 : -4}`} />
        ))}
        {ticks.map(
          (t) =>
            t.k > 0 &&
            !(t.year === 2000 && big * ppy < 48) && (
              <text
                key={t.year}
                className={t.k === 2 ? "wall-year wall-year-big" : "wall-year"}
                // The last year of the chart has its number on the left.
                {...(pad + last * ppy - x0 - t.x < 38 ? { x: t.x - by, textAnchor: "end" as const } : { x: t.x + by })}
                style={tight ? { fontSize: 10 } : undefined}
                y={ruler / 2 + 4.5}
              >
                {yearText(t.year)}
              </text>
            ),
        )}
      </g>
    </svg>
  );
});

function Lead({ c, side, frame, e, rivers, ox, at, hot }: { c: Placed; side: "up" | "down"; frame: Frame; e: WallItem; rivers: Flow; ox: number; at: number; hot: boolean }) {
  const [x, l] = [c.x - ox, c.left - ox];
  const { y } = frame;
  let d: string;
  let dot = y.ruler;
  if (frame.crowd) {
    // Straight to the middle of the picture, and on behind it
    const m = l + c.width / 2;
    if (side === "down") dot += frame.ruler;
    const edge = side === "up" ? y.up + (frame.up - c.row) * frame.unit - 4 : y.down + c.row * frame.unit + 2;
    d = `M${x} ${dot}L${m} ${edge}`;
  } else if (side === "up") {
    const foot = y.up + (frame.up - c.row) * ROW - 6;
    d = `M${x} ${y.ruler}L${l} ${y.upBend}V${foot}`;
  } else {
    dot = y.ruler + frame.ruler;
    const head = y.down + c.row * ROW;
    d = `M${x} ${dot}V${y.downBend}L${l} ${y.down}V${head}`;
  }
  const river = side === "down" ? rivers.rivers.find((r) => r.band === e.band) : undefined;
  return (
    <g data-band={e.band} data-far={frame.crowd || undefined} className={hot ? "wall-lead hot" : "wall-lead"}>
      <path d={d} />
      <circle cx={x} cy={dot} r={frame.crowd ? 1.6 : 2.6} />
      {river && (!frame.crowd || hot) && <circle className="wall-spot" cx={x} cy={y.rivers + (valueAt(river.top, at) + valueAt(river.bottom, at)) / 2} r="3.6" />}
    </g>
  );
}

type CardProps = {
  c: Placed;
  e: WallItem;
  top: number;
  side: "up" | "down";
  /** Height of a row where the pictures lie over each other, else 0 */
  far: number;
  /** Take the picture from the one sheet with all of them */
  sheet: boolean;
  open: boolean;
  onOpen: (id: string) => void;
  onHot: (id: string | null) => void;
};

const Card = memo(function Card({ c, e, top, side, far, sheet, open, onOpen, onHot }: CardProps) {
  const size = far ? crowdSize(c.span, e.aspect, far, c.width > far * 1.15) : { pw: c.width, ph: pictureHeight(c.span) };
  // The square in the sheet, a little larger than its frame, so that nothing of its neighbors shows
  const q = Math.max(size.pw, size.ph) * 1.05;
  const [col, row] = [e.cell % SHEET.cols, Math.floor(e.cell / SHEET.cols)];
  return (
    <button
      className="wall-card"
      data-id={c.id}
      data-band={e.band}
      data-span={far ? undefined : c.span}
      data-far={far ? (c.span > 1 ? "large" : "small") : undefined}
      data-slim={(!far && c.span === 2 && c.width < 170) || undefined}
      data-side={side}
      aria-label={`${e.label} ${e.name}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      style={{ left: c.left, top, width: c.width, height: far ? c.span * far - 2 : c.span * ROW - 5, ...(far && { zIndex: 1 + e.rank, fontSize: crowdText(far) }), ...(far && c.span === 1 && { "--lines": Math.floor((far - 3) / (crowdText(far) * 1.1)) }) } as CSSProperties}
      onClick={() => onOpen(c.id)}
      onPointerEnter={() => onHot(c.id)}
      onPointerLeave={() => onHot(null)}
      onFocus={() => onHot(c.id)}
      onBlur={() => onHot(null)}
    >
      {far && sheet ? (
        <span
          className="wall-pic wall-pic-sheet"
          style={{
            width: size.pw,
            height: size.ph,
            backgroundSize: `${SHEET.cols * q}px ${SHEET.rows * q}px`,
            backgroundPosition: `${-col * q - (q - size.pw) / 2}px ${-row * q - (q - size.ph) * 0.3}px`,
          }}
        />
      ) : (
        <span className="wall-pic" style={far ? { width: size.pw, height: size.ph } : { height: size.ph }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/timeline/s/${c.id}.webp`}
            srcSet={!far && c.span > 1 ? `/timeline/s/${c.id}.webp 360w, /timeline/l/${c.id}.webp 800w` : undefined}
            sizes={!far && c.span > 1 ? `${c.width}px` : undefined}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            data-tall={e.aspect < 0.95 || undefined}
          />
        </span>
      )}
      {(!far || c.span > 1 || c.width > size.pw + 8) && (
        <span className="wall-cap">
          <b>{e.label}</b> {e.name}
        </span>
      )}
    </button>
  );
});

/** The picture under the pointer, large enough to see, while the chart is far away */
function Peek({ e, c, top, height, from, view, room }: { e: WallItem; c: Placed; top: number; height: number; from: number; view: number; room: number }) {
  const w = 230;
  const ph = Math.round(Math.min(210, w / e.aspect));
  const h = ph + 58;
  const left = Math.max(from + 8, Math.min(from + view - w - 8, c.left + c.width / 2 - w / 2));
  const y = top - h - 8 > 0 ? top - h - 8 : Math.min(room - h - 4, top + height + 8);
  return (
    <div className="wall-peek" data-band={e.band} style={{ left, top: y, width: w }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/timeline/s/${e.id}.webp`} alt="" width={w} height={ph} style={{ height: ph }} data-tall={e.aspect < 0.95 || undefined} />
      <span>
        <b>{e.label}</b> {e.name}
      </span>
    </div>
  );
}

function Life({ l, bar, left, width, top, height, letter, onOpen }: { l: WallLine; bar: Bar; left: number; width: number; top: number; height: number; letter: number; onOpen: (id: string) => void }) {
  const text = `${l.name}, ${yearText(l.year)} to ${yearText(l.end)}`;
  const long = Math.max(3, width - 1);
  const [before, after] = [bar.beside === "before" ? bar.name : 0, bar.beside === "after" ? bar.name : 0];
  return (
    <button
      className="wall-life"
      data-id={l.id}
      data-kind={l.kind}
      data-beside={bar.beside || undefined}
      style={{ left: left - before, width: before + long + (after && after + 3), top, height, lineHeight: `${height}px`, fontSize: letter }}
      title={text}
      aria-label={text}
      aria-haspopup="dialog"
      onClick={() => onOpen(l.id)}
    >
      <i style={{ width: long, left: before }} />
      {bar.name > 0 && <span style={after ? { left: long + 2, maxWidth: after } : before ? { maxWidth: before } : undefined}>{l.name}</span>}
    </button>
  );
}
