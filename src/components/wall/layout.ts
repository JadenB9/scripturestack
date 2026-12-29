/**
 * Where everything on the wall goes. Pure arithmetic, so it can be tested.
 *
 * The scale is the same everywhere: one year is always `ppy` pixels. An event's
 * line starts at its exact year. Where many events fall close together their
 * pictures are stacked in rows and pushed aside a little, and the line bends.
 */

export type Item = {
  id: string;
  /** Years from the left end, with the part of the year */
  at: number;
  /** 0 to 3. 3 gets the largest picture and is never left out. */
  rank: number;
  /** Width of the picture divided by its height */
  aspect: number;
};

export type Placed = {
  id: string;
  /** The exact year, in pixels */
  x: number;
  /** Left edge of the picture, where the line meets it */
  left: number;
  width: number;
  /** 0 is the row next to the years */
  row: number;
  /** How many rows tall */
  span: number;
};

export const ROW = 96;
export const GAP = 11;
export const POLE = 11;
const SMALL = 100;

/** Height of the picture itself in a card of so many rows. */
export const pictureHeight = (span: number) => span * ROW - (span === 1 ? 45 : span === 2 ? 46 : 52);

export function cardWidth(span: number, aspect: number, narrow = false) {
  if (span === 1) return narrow ? 104 : SMALL;
  const h = pictureHeight(span);
  const max = narrow ? 230 : span === 2 ? 240 : 360;
  return Math.round(Math.min(max, Math.max(span === 2 ? 122 : 170, h * aspect)));
}

type State = { cost: number; pole: number; until: number[]; prev: State | null; pick: Placed | null; last: number };

export type PlaceOptions = {
  ppy: number;
  rows: number;
  /** Left end of the years */
  start: number;
  /** Rows free between two points, where the long lines above need more room */
  room?: (left: number, right: number) => number;
  narrow?: boolean;
};

/** Pictures big enough for their importance, close to their year, never on top of each other. */
export function place(items: Item[], { ppy, rows, start, room, narrow }: PlaceOptions): Placed[] {
  if (!rows) return [];
  // Nothing stands to the left of the first year, where the title is.
  const edge = start - 6;
  let beam: State[] = [{ cost: 0, pole: edge - POLE, until: Array(rows).fill(edge), prev: null, pick: null, last: -1 }];
  for (const it of items) {
    const x = start + it.at * ppy;
    const next: State[] = [];
    for (const s of beam) {
      for (let span = 1; span <= Math.min(3, rows); span++) {
        const w = cardWidth(span, it.aspect, narrow);
        for (let row = 0; row + span <= rows; row++) {
          let low = s.pole + POLE;
          for (let r = 0; r < row + span; r++) low = Math.max(low, s.until[r]);
          for (const slack of low < x ? [0, 40, 110] : [0]) {
            const left = Math.max(low, x - slack);
            if (room && row + span > 1 && row + span > room(left - 40, left + w + 40)) continue;
            const off = Math.abs(left - x);
            const kind = row * 4 + span;
            const cost =
              s.cost + (off / 130) ** 2 + off / 320 + sizeCost(it.rank, span, rows) + row * 0.04 + (kind === s.last ? 0.12 : 0);
            const until = s.until.slice();
            for (let r = 0; r < rows; r++) {
              if (r < row) until[r] = Math.max(until[r], left + POLE);
              else if (r < row + span) until[r] = left + w + GAP;
            }
            next.push({ cost, pole: left, until, prev: s, pick: { id: it.id, x, left, width: w, row, span }, last: kind });
          }
        }
      }
    }
    next.sort((a, b) => a.cost - b.cost);
    beam = [];
    const seen = new Set<string>();
    for (const s of next) {
      const key = s.until.map((u) => Math.round(u / 6)).join();
      if (seen.has(key)) continue;
      seen.add(key);
      beam.push(s);
      if (beam.length >= 36) break;
    }
  }
  const out: Placed[] = [];
  for (let s: State | null = beam[0]; s?.pick; s = s.prev) out.push(s.pick);
  return settle(out.reverse(), edge);
}

function sizeCost(rank: number, span: number, rows: number) {
  const best = Math.min(rank >= 3 ? 3 : rank === 1 ? 1 : 2, rows);
  if (span === best) return 0;
  if (span > best) return rank === 2 ? 0.25 : rank === 1 ? 0.5 : 1.2;
  return (best - span) * (rank >= 3 ? 0.9 : rank === 2 ? 0.6 : 0.25);
}

/** Slide the pictures as close to their years as the rows allow, all together. */
function settle(cards: Placed[], edge: number) {
  type Rule = { a: number; b: number; d: number; pull: number };
  const rules: Rule[] = [];
  for (let b = 1; b < cards.length; b++) {
    const k = cards[b];
    const open = new Set(Array.from({ length: k.row + k.span }, (_, r) => r));
    for (let a = b - 1; a >= 0 && a > b - 14; a--) {
      const j = cards[a];
      let d = a === b - 1 ? POLE : 0;
      for (let r = j.row; r < j.row + j.span; r++) if (open.delete(r)) d = j.width + GAP;
      if (d) rules.push({ a, b, d, pull: 0 });
      if (!open.size) break;
    }
  }
  const p = cards.map((c) => c.x);
  for (let turn = 0; turn < 6000; turn++) {
    let worst = 0;
    for (const r of rules) {
      const miss = r.d - (p[r.b] - p[r.a]);
      const step = Math.max(-r.pull, miss / 2);
      if (!step) continue;
      r.pull += step;
      p[r.a] -= step;
      p[r.b] += step;
      worst = Math.max(worst, Math.abs(step));
    }
    for (let i = 0; i < p.length && p[i] < edge + 400; i++) p[i] = Math.max(p[i], edge);
    if (worst < 0.02) break;
  }
  for (const r of rules) p[r.b] = Math.max(p[r.b], p[r.a] + r.d);
  return cards.map((c, i) => ({ ...c, left: Math.round(p[i] * 2) / 2 }));
}

/** At the far zooms only so many pictures fit. The most important ones stay. */
export function thin(items: Item[], ppy: number, rows: number, wide = 240) {
  const cap = Math.max(1, Math.floor((wide / SMALL) * rows * 0.8));
  const reach = wide / 2 / ppy;
  const kept: Item[] = [];
  for (const rank of [3, 2, 1, 0]) {
    for (const it of items) {
      if (it.rank !== rank) continue;
      if (kept.filter((k) => Math.abs(k.at - it.at) < reach).length < cap) kept.push(it);
    }
  }
  return kept.sort((a, b) => a.at - b.at);
}

export type Span = { id: string; from: number; to: number; group: number };

/** Lives and reigns in as few lanes as will hold them. A king follows the king before him in the same lane. */
export function lanes(spans: Span[], gapYears: number) {
  const ends: { to: number; group: number }[] = [];
  const lane = new Map<string, number>();
  for (const s of [...spans].sort((a, b) => a.from - b.from || a.group - b.group)) {
    const free = ends.flatMap((e, i) => (e.to + gapYears <= s.from ? [i] : []));
    const best = free.find((i) => ends[i].group === s.group && s.from - ends[i].to < 40) ?? free[0] ?? ends.length;
    ends[best] = { to: s.to, group: s.group };
    lane.set(s.id, best);
  }
  return { lane, count: ends.length };
}

export type Gap = { from: number; to: number; years: number };

/** The empty stretches between two events of one side that are wide enough to say how long they last. */
export function gaps(cards: Placed[], ppy: number, atOf: (id: string) => number, least = 420): Gap[] {
  const out: Gap[] = [];
  let right = -Infinity;
  let last: Placed | null = null;
  for (const c of cards) {
    if (last) {
      const from = Math.max(right, last.x);
      const to = Math.min(c.left, c.x);
      const years = Math.round(atOf(c.id) - atOf(last.id));
      if (to - from >= least && years >= 20) out.push({ from, to, years });
    }
    right = Math.max(right, c.left + c.width);
    if (!last || c.x >= last.x) last = c;
  }
  return out;
}
