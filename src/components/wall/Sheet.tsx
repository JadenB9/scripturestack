"use client";

import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { WallData, WallItem, WallLine } from "@/lib/data/wall/light";
import type { Period } from "@/lib/data/wall/periods";
import { band, current, type Flow, type RiverLabel, valueAt } from "./flow";
import type { Frame } from "./frame";
import { type Gap, pictureHeight, type Placed, ROW } from "./layout";
import type { Show } from "./Wall";

const TILE = 960;
const LAST = 6030;

type Props = {
  data: WallData;
  periods: Period[];
  items: Map<string, WallItem>;
  frame: Frame;
  cards: { up: Placed[]; down: Placed[] };
  empty: { up: Gap[]; down: Gap[] };
  lane: Map<string, number>;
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
  const [hot, setHot] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const up = p.cards.up.filter((c) => inside(Math.min(c.x, c.left), c.left + c.width));
  const down = p.cards.down.filter((c) => inside(Math.min(c.x, c.left), c.left + c.width));
  const drawn = [...up.map((c) => ({ c, side: "up" as const })), ...down.map((c) => ({ c, side: "down" as const }))].sort(
    (a, b) => a.c.x - b.c.x,
  );

  // Back to the picture that was open
  useLayoutEffect(() => {
    if (p.open || !p.focus.current) return;
    root.current?.querySelector<HTMLElement>(`[data-id="${p.focus.current}"]`)?.focus({ preventScroll: true });
    p.focus.current = null;
  }, [p.open, p.focus]);

  return (
    <div ref={root} className="wall-sheet" style={{ width, height: frame.height }}>
      {tiles.map((i) => (
        <Tile key={i} i={i} frame={frame} rivers={p.rivers} pad={pad} ppy={ppy} width={width} />
      ))}

      {p.periods.map((e, i) => {
        const [a, b] = [i ? pad + yearsIn(e.from) * ppy : 0, i === p.periods.length - 1 ? width : pad + yearsIn(e.to) * ppy];
        return (
          inside(a, b) && (
            <div key={e.id} className="wall-period" data-odd={i % 2 || undefined} style={{ left: a, width: b - a, height: frame.ribbon }}>
              <span>{e.name}</span>
            </div>
          )
        );
      })}

      {frame.lanes > 0 &&
        p.data.lines.map((l) => {
          const n = p.lane.get(l.id)!;
          const [a, b] = [pad + l.from * ppy, pad + l.to * ppy];
          if (!inside(a, b) || (n >= frame.lanes && !frame.deep)) return null;
          if (n >= frame.lanes + Math.floor((ROW - 8) / frame.lane)) return null;
          return <Life key={l.id} l={l} left={a} width={b - a} top={frame.y.lanes + n * frame.lane} height={frame.lane - 2} onOpen={p.onOpen} />;
        })}

      <svg
        className="wall-leads"
        style={{ left: from, width: Math.max(1, to - from), height: frame.height }}
        aria-hidden="true"
      >
        {drawn.map(({ c, side }) => (
          <Lead key={c.id} c={c} side={side} frame={frame} e={p.items.get(c.id)!} rivers={p.rivers} ox={from} at={p.items.get(c.id)!.at} hot={hot === c.id} />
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
          top={side === "up" ? frame.y.up + (frame.up - c.row - c.span) * ROW : frame.y.down + c.row * ROW}
          side={side}
          open={p.open === c.id}
          onOpen={p.onOpen}
          onHot={setHot}
        />
      ))}

      {from < pad && <Title frame={frame} pad={pad} phone={p.phone} rivers={p.data.rivers} />}
      <div className="wall-end" style={{ left: pad + LAST * ppy, top: frame.y.ruler, height: frame.ruler }} />
    </div>
  );
}

const Tile = memo(function Tile({
  i,
  frame,
  rivers,
  pad,
  ppy,
  width,
}: {
  i: number;
  frame: Frame;
  rivers: Flow;
  pad: number;
  ppy: number;
  width: number;
}) {
  const x0 = i * TILE;
  const w = Math.min(TILE, width - x0);
  const y0 = Math.max(0, (x0 - pad) / ppy);
  const y1 = Math.min(LAST, (x0 + w - pad) / ppy);
  if (y1 <= y0 || w <= 0) return null;
  const shift = pad + y0 * ppy - x0;

  // Ticks far enough apart to read
  const [small, mid, big] = ppy < 8 ? [10, 50, 100] : ppy < 25 ? [1, 10, 100] : ppy < 70 ? [1, 5, 50] : [1, 1, 10];
  const ticks = [];
  // A label begun in the last tile goes on in this one.
  for (let y = Math.max(-4004, Math.floor((y0 - 90 / ppy - 4004) / small) * small); ; y += small) {
    const year = y >= 0 ? y + 0 : y;
    if (year === 0) continue;
    const at = yearsIn(year);
    if (at > y1 + 1) break;
    if (at < 0 || year > 2026) continue;
    const x = pad + at * ppy - x0;
    ticks.push({ year, x, k: year % big === 0 ? 2 : year % mid === 0 ? 1 : 0 });
  }
  const { ruler } = frame;
  return (
    <svg className="wall-tile" style={{ left: x0, width: w, height: frame.height }} aria-hidden="true">
      {ticks.map(
        (t) =>
          t.k === 2 && (
            <path key={t.year} className="wall-century" d={`M${t.x} ${frame.ribbon}V${frame.y.ruler}M${t.x} ${frame.y.ruler + ruler}V${frame.height}`} />
          ),
      )}
      {frame.rivers > 0 && (
        <g transform={`translate(${shift} ${frame.y.rivers})`}>
          {rivers.rivers.map((r) => (
            <path key={r.band} className="wall-thread" data-band={r.band} d={band(r, y0, y1, ppy)} />
          ))}
          {rivers.streams.map(
            (s, n) =>
              s.to + 12 > y0 &&
              s.from - 12 < y1 && (
                <g key={s.id} data-band={s.band} data-tone={n % 3}>
                  <path className="wall-stream" d={band(s, Math.max(y0, s.from - 14), Math.min(y1, s.to + 14), ppy)} transform={`translate(${(Math.max(y0, s.from - 14) - y0) * ppy} 0)`} />
                  {[0.2, 0.4, 0.6, 0.8].map((f) => (
                    <path key={f} className="wall-current" d={current(s, f, Math.max(y0, s.from - 6), Math.min(y1, s.to + 6), ppy)} transform={`translate(${(Math.max(y0, s.from - 6) - y0) * ppy} 0)`} />
                  ))}
                </g>
              ),
          )}
        </g>
      )}
      <g transform={`translate(0 ${frame.y.ruler})`}>
        <rect className="wall-ruler" x={Math.max(0, shift)} width={(y1 - y0) * ppy + 0.5} height={ruler} />
        {ticks.map((t) => (
          <path key={t.year} className="wall-tick" d={`M${t.x} 0v${t.k ? 8 : 4}M${t.x} ${ruler}v${t.k ? -8 : -4}`} />
        ))}
        {ticks.map(
          (t) =>
            t.k > 0 && (
              <text key={t.year} className={t.k === 2 ? "wall-year wall-year-big" : "wall-year"} x={t.x + 4} y={ruler / 2 + 4.5}>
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
  if (side === "up") {
    const foot = y.up + (frame.up - c.row) * ROW - 6;
    d = `M${x} ${y.ruler}L${l} ${y.upBend}V${foot}`;
  } else {
    dot = y.ruler + frame.ruler;
    const head = y.down + c.row * ROW;
    d = `M${x} ${dot}V${y.downBend}L${l} ${y.down}V${head}`;
  }
  const river = side === "down" ? rivers.rivers.find((r) => r.band === e.band) : undefined;
  return (
    <g data-band={e.band} className={hot ? "wall-lead hot" : "wall-lead"}>
      <path d={d} />
      <circle cx={x} cy={dot} r="2.6" />
      {river && <circle className="wall-spot" cx={x} cy={y.rivers + (valueAt(river.top, at) + valueAt(river.bottom, at)) / 2} r="3.6" />}
    </g>
  );
}

const Card = memo(function Card({ c, e, top, side, open, onOpen, onHot }: { c: Placed; e: WallItem; top: number; side: "up" | "down"; open: boolean; onOpen: (id: string) => void; onHot: (id: string | null) => void }) {
  const ph = pictureHeight(c.span);
  return (
    <button
      className="wall-card"
      data-id={c.id}
      data-band={e.band}
      data-span={c.span}
      data-slim={(c.span === 2 && c.width < 170) || undefined}
      data-side={side}
      aria-label={`${e.name}, ${e.label}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      style={{ left: c.left, top, width: c.width, height: c.span * ROW - 5 }}
      onClick={() => onOpen(c.id)}
      onPointerEnter={() => onHot(c.id)}
      onPointerLeave={() => onHot(null)}
      onFocus={() => onHot(c.id)}
      onBlur={() => onHot(null)}
    >
      <span className="wall-pic" style={{ height: ph }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/timeline/s/${c.id}.webp`}
          srcSet={c.span > 1 ? `/timeline/s/${c.id}.webp 360w, /timeline/l/${c.id}.webp 800w` : undefined}
          sizes={c.span > 1 ? `${c.width}px` : undefined}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          data-tall={e.aspect < 0.95 || undefined}
        />
      </span>
      <span className="wall-cap">
        <b>{e.label}</b> {e.name}
      </span>
    </button>
  );
});

function Life({ l, left, width, top, height, onOpen }: { l: WallLine; left: number; width: number; top: number; height: number; onOpen: (id: string) => void }) {
  const text = `${l.name}, ${yearText(l.year)} to ${yearText(l.end)}`;
  return (
    <button
      className="wall-life"
      data-id={l.id}
      data-kind={l.kind}
      style={{ left, width: Math.max(3, width - 1), top, height, lineHeight: `${height}px` }}
      title={text}
      aria-label={text}
      aria-haspopup="dialog"
      onClick={() => onOpen(l.id)}
    >
      {width > 26 && <span>{l.name}</span>}
    </button>
  );
}

function Title({ frame, pad, phone, rivers }: { frame: Frame; pad: number; phone: boolean; rivers: WallData["rivers"] }) {
  return (
    <div className="wall-title" style={{ width: pad - 34, top: frame.ribbon + 14, height: frame.height - frame.ribbon - 28 }}>
      <h1>The Bible and the world, side by side</h1>
      <p>
        Every year has the same width, from 4004 BC to today, so an empty stretch is as long as the time that passed.
        Above the years stand the Bible and the church. Below them flow the empires, wider where they held more land.
      </p>
      <p className="wall-note">
        The years before Abraham are Archbishop Ussher’s, added up from the ages in Genesis. World history before about
        2300 BC has the usual dates of archaeology, so the two do not agree there. For the Exodus the chart uses 1446 BC.
        Others place it near 1260 BC.
      </p>
      {!phone && (
        <ul className="wall-key">
          <li data-band="bible">The Bible</li>
          <li data-band="church">The church</li>
          {rivers.map((r) => (
            <li key={r.band} data-band={r.band}>
              {r.name}
            </li>
          ))}
        </ul>
      )}
      <p className="wall-links">
        <Link href="/timeline/list">All events as a list</Link>
        <Link href="/sources#timeline-pictures">Where the pictures are from</Link>
      </p>
    </div>
  );
}
