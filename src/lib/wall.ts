import { bookOf, CHAPTERS, NEW_TESTAMENT } from "./chapters";
import { BOOKS } from "./data/books";

/**
 * The wall of cross-references: which chapters the arcs join, where each arc
 * stands, and how the pictures of the books are placed below. Every chapter is
 * the same width. Nothing here touches the page, so the worker can use it too.
 */

/** 0 within the Old Testament, 1 within the New, 2 from one to the other. */
export type Side = 0 | 1 | 2;

export type Arcs = {
  /** how many references each chapter has */
  totals: Uint16Array;
  /** per arc, the most references first: the two chapters and how many join them */
  a: Uint16Array;
  b: Uint16Array;
  n: Uint16Array;
  side: Uint8Array;
  /** where in its chapter each foot stands, 0 to 1 */
  footA: Float32Array;
  footB: Float32Array;
};

/** Reads public/references/chapters.bin, made by scripts/build-references.mjs. */
export function readArcs(buffer: ArrayBuffer): Arcs {
  const raw = new Uint16Array(buffer);
  const count = (raw.length - CHAPTERS) / 3;
  const totals = raw.slice(0, CHAPTERS);
  const a = new Uint16Array(count);
  const b = new Uint16Array(count);
  const n = new Uint16Array(count);
  const side = new Uint8Array(count);
  const left: number[][] = Array.from({ length: CHAPTERS }, () => []);
  const right: number[][] = Array.from({ length: CHAPTERS }, () => []);
  for (let i = 0; i < count; i++) {
    a[i] = raw[CHAPTERS + i * 3];
    b[i] = raw[CHAPTERS + i * 3 + 1];
    n[i] = raw[CHAPTERS + i * 3 + 2];
    side[i] = b[i] < NEW_TESTAMENT ? 0 : a[i] < NEW_TESTAMENT ? 2 : 1;
    right[a[i]].push(i);
    left[b[i]].push(i);
  }
  // In a chapter the arcs to the left stand on the left, nearest first, and the
  // arcs to the right on the right, nearest last. That way they don't cross.
  const footA = new Float32Array(count);
  const footB = new Float32Array(count);
  for (let c = 0; c < CHAPTERS; c++) {
    left[c].sort((x, y) => a[y] - a[x]);
    right[c].sort((x, y) => b[y] - b[x]);
    const all = left[c].length + right[c].length;
    left[c].forEach((i, k) => (footB[i] = 0.1 + (0.8 * (k + 0.5)) / all));
    right[c].forEach((i, k) => (footA[i] = 0.1 + (0.8 * (left[c].length + k + 0.5)) / all));
  }
  return { totals, a, b, n, side, footA, footB };
}

/** How many arcs join chapters with at least so many references. */
export function atLeast(arcs: Arcs, least: number) {
  let low = 0;
  let high = arcs.n.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (arcs.n[mid] >= least) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The arcs of a stretch of chapters, the strongest first. */
export function arcsOf(arcs: Arcs, from: number, to = from) {
  const found: number[] = [];
  const inside = (c: number) => c >= from && c <= to;
  for (let i = 0; i < arcs.n.length; i++) {
    if (inside(arcs.a[i]) !== inside(arcs.b[i])) found.push(i);
  }
  return found;
}

/** Where an arc is drawn: its two feet, the middle, half its width and its height. */
export function between(from: number, to: number, unit: number, height: number) {
  // The square root lifts the short arcs, which would be flat next to the long ones.
  const rise = (0.05 + 0.95 * Math.sqrt((to - from) / (CHAPTERS - 1))) * (height - 6);
  return { from: from * unit, to: to * unit, middle: ((from + to) / 2) * unit, half: ((to - from) / 2) * unit, rise };
}
export const shape = (arcs: Arcs, i: number, unit: number, height: number) =>
  between(arcs.a[i] + arcs.footA[i], arcs.b[i] + arcs.footB[i], unit, height);

/** The arc nearest to a point, measured from the left end and up from the line, and no farther than `reach`. */
export function arcAt(
  arcs: Arcs,
  shown: (i: number) => boolean,
  x: number,
  y: number,
  unit: number,
  height: number,
  reach = 5,
) {
  let best = -1;
  let nearest = reach;
  for (let i = 0; i < arcs.n.length; i++) {
    if (!shown(i)) continue;
    const s = shape(arcs, i, unit, height);
    if (x < s.from + 3 - reach || x > s.to - 3 + reach) continue;
    const t = Math.min(1, Math.abs(x - s.middle) / s.half);
    const top = s.rise * Math.sqrt(1 - t * t);
    // Up or down to the arc, or sideways where it is steep.
    const across = y < s.rise ? Math.abs(Math.abs(x - s.middle) - s.half * Math.sqrt(1 - (y / s.rise) ** 2)) : Infinity;
    const far = Math.min(Math.abs(top - y), across);
    if (far < nearest - 0.01) {
      nearest = far;
      best = i;
    }
  }
  return best;
}

/**
 * Places one card for each book in a row: as close to its own book as the
 * neighbors allow, never on top of another.
 */
export function placeCards(wanted: number[], width: number, total: number): number[] {
  type Group = { items: number[]; at: number };
  const groups: Group[] = [];
  const settle = (items: number[]) => {
    const middle = items.reduce((sum, i, k) => sum + wanted[i] - k * width, 0) / items.length;
    return Math.max(0, Math.min(total - items.length * width, middle));
  };
  wanted.forEach((_, i) => {
    let group: Group = { items: [i], at: settle([i]) };
    let before = groups[groups.length - 1];
    while (before && before.at + before.items.length * width > group.at) {
      groups.pop();
      const items = [...before.items, ...group.items];
      group = { items, at: settle(items) };
      before = groups[groups.length - 1];
    }
    groups.push(group);
  });
  const out = new Array<number>(wanted.length);
  for (const g of groups) g.items.forEach((i, k) => (out[i] = g.at + k * width));
  return out;
}

/** The other end of an arc, seen from a stretch of chapters. */
export const otherEnd = (arcs: Arcs, i: number, from: number, to: number) =>
  arcs.a[i] >= from && arcs.a[i] <= to ? arcs.b[i] : arcs.a[i];

export const genreOf = (chapter: number) => BOOKS[bookOf(chapter)].genre;
