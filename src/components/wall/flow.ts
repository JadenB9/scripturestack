/** The empires as rivers: how wide each is, year by year, and where it runs. */
import type { BandId } from "@/lib/data/wall/types";

export type PowerShape = { id: string; name: string; band: BandId; points: ReadonlyArray<readonly [number, number]> };

const STEP = 5;
/** Further than the chart goes for a hundred years */
const SPAN = 6130;
/** The last year in rivers.ts. What is there then goes on to the end of the chart. */
export const MAPPED_TO = 2026;
const N = Math.ceil(SPAN / STEP) + 1;
/** Least width of a river, so that a land without a mapped state is still there */
const THREAD = 2;

export type Stream = { id: string; name: string; band: BandId; from: number; to: number; top: Float32Array; bottom: Float32Array };
export type Flow = {
  streams: Stream[];
  /** Each river as a whole */
  rivers: { band: BandId; top: Float32Array; bottom: Float32Array }[];
  height: number;
};

function blur(a: Float32Array, reach: number) {
  const out = new Float32Array(a.length);
  let sum = 0;
  const v = (i: number) => a[Math.max(0, Math.min(a.length - 1, i))];
  for (let i = -reach; i <= reach; i++) sum += v(i);
  for (let i = 0; i < a.length; i++) {
    out[i] = Math.max(0, sum / (2 * reach + 1));
    sum += v(i + reach + 1) - v(i - reach);
  }
  return out;
}

export function flow(powers: PowerShape[], order: BandId[], height: number, yearsIn: (y: number) => number, last: number): Flow {
  const raw = powers
    .filter((p) => order.includes(p.band))
    .map((p) => {
      const pts = p.points.map(([y, a]) => [yearsIn(y), Math.sqrt(a)] as const);
      const w = new Float32Array(N);
      const today = p.points[pts.length - 1][0] === MAPPED_TO;
      for (let i = 0; i < N; i++) {
        const t = i * STEP;
        const k = pts.findIndex((q) => q[0] >= t);
        if (k < 0 && today) w[i] = pts[pts.length - 1][1];
        if (k > 0) {
          const [a, b] = [pts[k - 1], pts[k]];
          w[i] = a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0] || 1);
        } else if (k === 0 && pts[0][0] === t) w[i] = pts[0][1];
      }
      return { p, from: pts[0][0], to: today ? last : pts[pts.length - 1][0], w: blur(blur(w, 2), 1) };
    });
  // Everything together takes about half of the height at first and nearly all of it later.
  const sum = new Float32Array(N);
  for (const r of raw) for (let i = 0; i < N; i++) sum[i] += r.w[i];
  const spare = height - order.length * THREAD;
  let scale = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const share = Math.min(0.9, 0.42 + (0.48 * i * STEP) / 4000);
    scale[i] = Math.min(height * 0.2, (spare * share) / Math.max(0.05, sum[i]));
  }
  scale = blur(blur(scale, 6), 4);
  for (let i = 0; i < N; i++) scale[i] = Math.min(scale[i], (spare * 0.95) / Math.max(0.05, sum[i]));

  const streams: Stream[] = [];
  const rivers: Flow["rivers"] = [];
  const widths = order.map((band) => {
    const w = new Float32Array(N);
    for (const r of raw) if (r.p.band === band) for (let i = 0; i < N; i++) w[i] += r.w[i] * scale[i];
    return w;
  });
  const between = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const total = widths.reduce((s, w) => s + Math.max(THREAD, w[i]), 0);
    between[i] = (height - total) / order.length;
  }
  const at = new Float32Array(N);
  for (let i = 0; i < N; i++) at[i] = between[i] / 2;
  order.forEach((band, b) => {
    const top = at.slice();
    for (const r of raw) {
      if (r.p.band !== band) continue;
      const s: Stream = { id: r.p.id, name: r.p.name, band, from: r.from, to: r.to, top: new Float32Array(N), bottom: new Float32Array(N) };
      for (let i = 0; i < N; i++) {
        const thread = Math.max(0, THREAD - widths[b][i]) / 2;
        s.top[i] = at[i] + (r.w[i] ? thread : 0);
        at[i] += r.w[i] * scale[i];
        s.bottom[i] = at[i] + (r.w[i] ? thread : 0);
      }
      streams.push(s);
    }
    const bottom = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      at[i] = top[i] + Math.max(THREAD, widths[b][i]);
      bottom[i] = at[i];
      at[i] += between[i];
    }
    rivers.push({ band, top, bottom });
  });
  return { streams, rivers, height };
}

export function valueAt(a: Float32Array, years: number) {
  const f = Math.min(N - 1.001, Math.max(0, years / STEP));
  const i = Math.floor(f);
  const t = f - i;
  const s = t * t * (3 - 2 * t);
  return a[i] + (a[i + 1] - a[i]) * s;
}

const n1 = (v: number) => Math.round(v * 10) / 10;

function edge(a: Float32Array, i0: number, i1: number, px: (i: number) => number, back: boolean) {
  let d = "";
  const step = back ? -1 : 1;
  for (let i = back ? i1 : i0; back ? i > i0 : i < i1; i += step) {
    const [x0, x1] = [px(i), px(i + step)];
    const mid = n1((x0 + x1) / 2);
    d += `C${mid} ${n1(a[i])} ${mid} ${n1(a[i + step])} ${n1(x1)} ${n1(a[i + step])}`;
  }
  return d;
}

const range = (y0: number, y1: number) => [Math.max(0, Math.floor(y0 / STEP) - 1), Math.min(N - 1, Math.ceil(y1 / STEP) + 1)];

/** The shape of a stream between two years, in pixels from `y0`. */
export function band(s: { top: Float32Array; bottom: Float32Array }, y0: number, y1: number, ppy: number) {
  const [i0, i1] = range(y0, y1);
  const px = (i: number) => (i * STEP - y0) * ppy;
  return `M${n1(px(i0))} ${n1(s.top[i0])}${edge(s.top, i0, i1, px, false)}L${n1(px(i1))} ${n1(s.bottom[i1])}${edge(s.bottom, i0, i1, px, true)}Z`;
}

/** A line inside a stream, at a share of its width. */
export function current(s: { top: Float32Array; bottom: Float32Array }, share: number, y0: number, y1: number, ppy: number) {
  const [i0, i1] = range(y0, y1);
  const px = (i: number) => (i * STEP - y0) * ppy;
  const a = new Float32Array(N);
  for (let i = i0; i <= i1; i++) a[i] = s.top[i] + (s.bottom[i] - s.top[i]) * share;
  return `M${n1(px(i0))} ${n1(a[i0])}${edge(a, i0, i1, px, false)}`;
}

export type RiverLabel = { id: string; name: string; band: BandId; at: number; y: number; size: number };

/** Names along the streams, where they are wide enough and not too close to the last one. */
export function riverLabels(f: Flow, ppy: number, every = 760, least = 10): RiverLabel[] {
  const out: RiverLabel[] = [];
  for (const s of f.streams) {
    const chars = s.name.length;
    let last = -Infinity;
    const [i0, i1] = [Math.ceil(s.from / STEP), Math.floor(s.to / STEP)];
    for (let i = i0; i <= i1; i++) {
      if ((i - last) * STEP * ppy < every) continue;
      const w = s.bottom[i] - s.top[i];
      if (w < least + 0.5) continue;
      const size = Math.min(15, Math.max(least, w * 0.62));
      const half = (chars * size * 0.27) / ppy / STEP;
      const [a, b] = [Math.round(i - half), Math.round(i + half)];
      if (a < i0 || b > i1) continue;
      const mid = (s.top[i] + s.bottom[i]) / 2;
      const fits = [a, i, b].every((k) => s.top[k] <= mid - size * 0.42 && s.bottom[k] >= mid + size * 0.42);
      if (!fits) continue;
      out.push({ id: s.id, name: s.name, band: s.band, at: i * STEP, y: mid, size });
      last = i;
    }
  }
  return out;
}
