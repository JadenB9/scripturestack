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
            if (room && tooHigh(room, row + span, left, w)) continue;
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
  out.reverse();
  if (!room) return settle(out, edge);
  // Whatever slid under the long lines goes back to the side it came from.
  const low = out.map(() => edge);
  const high = out.map(() => Infinity);
  for (let turn = 0; ; turn++) {
    const cards = turn < 6 ? settle(out, edge, low, high) : out;
    let wrong = 0;
    cards.forEach((c, i) => {
      if (!tooHigh(room, c.row + c.span, c.left, c.width)) return;
      wrong++;
      if (c.left < out[i].left) low[i] = out[i].left;
      else high[i] = out[i].left;
    });
    if (!wrong || cards === out) return cards;
  }
}

const tooHigh = (room: (left: number, right: number) => number, top: number, left: number, width: number) =>
  top > 1 && top > room(left - 40, left + width + 40);

function sizeCost(rank: number, span: number, rows: number) {
  const best = Math.min(rank >= 3 ? 3 : rank === 1 ? 1 : 2, rows);
  if (span === best) return 0;
  if (span > best) return rank === 2 ? 0.25 : rank === 1 ? 0.5 : 1.2;
  return (best - span) * (rank >= 3 ? 0.9 : rank === 2 ? 0.6 : 0.25);
}

/** Slide the pictures as close to their years as the rows allow, all together. */
function settle(cards: Placed[], edge: number, low?: number[], high?: number[]) {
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
    if (low && high) for (let i = 0; i < p.length; i++) p[i] = Math.min(high[i], Math.max(low[i], p[i]));
    if (worst < 0.02) break;
  }
  for (const r of rules) p[r.b] = Math.max(p[r.b], p[r.a] + r.d);
  return cards.map((c, i) => ({ ...c, left: Math.round(p[i] * 2) / 2 }));
}

export type CrowdOptions = {
  ppy: number;
  rows: number;
  /** Height of a row */
  unit: number;
  start: number;
  /** Right end of the chart */
  right: number;
  /** Whether the smallest pictures have their name beside them */
  names: boolean;
};

/** Lines of a name under a picture, and the height of the picture above them */
export const crowdText = (unit: number) => Math.max(7, Math.min(11, unit * 0.27));
export function crowdSize(span: number, aspect: number, unit: number, names: boolean) {
  const text = crowdText(unit);
  if (span === 1) {
    const w = Math.round((unit - 3) * (names ? 0.8 : 1.1));
    return { w: names ? Math.round(w + 3 + text * 5) : w, pw: w, ph: unit - 3 };
  }
  const ph = Math.round(span * unit - 3 - text * 2.3);
  const w = Math.round(Math.max(text * 6.5, ph * Math.max(0.8, Math.min(1.5, aspect))));
  return { w, pw: w, ph };
}

/**
 * Every event at once, for the far zoom steps: pictures as large as the room allows, and where
 * there is none left they lie over each other, the more important ones on top.
 */
export function crowd(items: Item[], { ppy, rows, unit, start, right, names }: CrowdOptions): Placed[] {
  if (!rows) return [];
  const COL = 6;
  const cols = Math.ceil(right / COL) + 1;
  const full = new Float32Array(rows * cols);
  const mark = (c: Placed, by: number) => {
    const [a, b] = [Math.floor(c.left / COL), Math.ceil((c.left + c.width) / COL)];
    for (let r = c.row; r < c.row + c.span; r++) for (let i = a; i < b; i++) full[r * cols + i] += by;
  };
  const weight = (rank: number) => 0.7 + rank * 0.25;
  // The steps away from the exact year, the near ones first
  const steps = [0];
  for (let d = 8; d <= 200; d += 8) steps.push(-d, d);
  for (let d = 224; d <= 700; d += 28) steps.push(-d, d);

  const best = (it: Item): Placed => {
    const x = start + it.at * ppy;
    let least = Infinity;
    let pick: Placed | null = null;
    const most = Math.min(rows, it.rank >= 3 ? 4 : it.rank === 2 ? 3 : 2);
    for (let span = 1; span <= most; span++) {
      const { w } = crowdSize(span, it.aspect, unit, names);
      const wish = it.rank >= 3 ? Math.min(3, rows) : it.rank === 2 ? 2 : 1;
      const size = span < wish ? (wish - span) * (0.55 + it.rank * 0.15) : (wish - span) * 0.12;
      const area = COL * unit;
      for (const step of steps) {
        const away = Math.abs(step);
        const off = size + (away / 110) ** 2 + away / 260;
        if (off >= least) break;
        const left = Math.max(start + 2, Math.min(right - w - 2, x - w / 2 + step));
        const [a, b] = [Math.floor(left / COL), Math.ceil((left + w) / COL)];
        for (let row = 0; row + span <= rows; row++) {
          let over = 0;
          for (let r = row; r < row + span; r++) for (let i = a; i < b; i++) over += full[r * cols + i];
          // What is hidden counts against the size of a small picture with its name.
          const cost = off + ((over * area) / 1100) * 1.5 + row * 0.012;
          if (cost < least) {
            least = cost;
            pick = { id: it.id, x, left: Math.round(left * 2) / 2, width: w, row, span };
          }
        }
      }
    }
    return pick!;
  };

  const at = new Map<string, Placed>();
  const put = (it: Item) => {
    const c = best(it);
    at.set(it.id, c);
    mark(c, weight(it.rank));
  };
  for (const it of [...items].sort((a, b) => b.rank - a.rank || a.at - b.at)) put(it);
  // Each one once more, now that all the others are there
  for (let turn = 0; turn < 2; turn++) {
    for (const it of items) {
      mark(at.get(it.id)!, -weight(it.rank));
      put(it);
    }
  }
  return items.map((it) => at.get(it.id)!);
}

export type Span = { id: string; name: string; from: number; to: number; group: number };
/** A life in its lane. `name` is the room its name has, in pixels, and 0 where there is none. */
export type Bar = { id: string; lane: number; name: number; beside?: "before" | "after" };

const NARROW = /[iljtfrI.,'’ ]/;
const WIDE = /[mwMW]/;
/** About how wide a word is, in pixels, for letters of this size */
export function wordWidth(s: string, size: number) {
  let w = 0;
  for (const c of s) w += NARROW.test(c) ? 0.31 : WIDE.test(c) ? 0.87 : /[A-Z0-9]/.test(c) ? 0.66 : 0.555;
  return w * size;
}

/**
 * Lives and reigns in as few lanes as will hold them with their names. A king follows the king
 * before him in the same lane, and a name longer than its bar stands
 * behind it, or in front of it where the chart ends.
 */
export function lanes(spans: Span[], { ppy, base, most, size, right = Infinity }: { ppy: number; base: number; most: number; size: number; right?: number }) {
  type Lane = { to: number; text: number; group: number; last: Bar; need: number; name: number };
  const all: Lane[] = [];
  const bars = new Map<string, Bar>();
  const space = 4 / ppy;
  for (const s of [...spans].sort((a, b) => a.from - b.from || a.group - b.group || b.to - a.to)) {
    const need = wordWidth(s.name, size) + 9;
    const wide = (s.to - s.from) * ppy;
    const beyond = s.from * ppy + Math.max(3, wide) + 3 + need;
    const beside = wide >= need ? undefined : beyond > right ? "before" : "after";
    const text = beside === "after" ? beyond / ppy : s.to;
    const from = beside === "before" ? s.from - need / ppy : s.from;
    const free = all.flatMap((l, i) => (Math.max(l.to, l.text) + space <= from ? [i] : []));
    let i = free.find((k) => all[k].group === s.group && s.from - all[k].to < 40) ?? free[0] ?? -1;
    if (i < 0 && all.length < base) i = all.length;
    if (i < 0) {
      // Take the room of the name before, where that loses the least
      const cut = all
        .map((l, k) => ({ k, room: (s.from - l.name) * ppy - 4 }))
        .filter(({ k }) => all[k].to + Math.min(space, 1) <= s.from)
        .sort((a, b) => b.room - a.room)[0];
      if (cut && (cut.room > 60 || all.length >= most)) {
        const { last, need: whole } = all[cut.k];
        last.name = Math.min(last.name, cut.room);
        // Half a word is worse than none.
        if (last.name < 60 && last.name < whole - 4) last.name = 0;
        i = cut.k;
      } else if (all.length < most) i = all.length;
    }
    if (i < 0) continue;
    // Without a free lane there is no room in front of the bar.
    const bar: Bar = { id: s.id, lane: i, name: beside === "before" && all[i] && !free.includes(i) ? 0 : need, beside };
    all[i] = { to: s.to, text, group: s.group, last: bar, need, name: s.from + (beside === "after" ? Math.max(3, wide) + 3 : 0) / ppy };
    bars.set(s.id, bar);
  }
  return { bars, count: all.length };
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
