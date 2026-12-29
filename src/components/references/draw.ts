import type { Genre } from "@/lib/data/books";
import { type Arcs, atLeast, between, genreOf, shape, type Side } from "@/lib/wall";

/** The arcs on a canvas, for the wall (in a worker) and the strip under it. */

export type Look = {
  /** pixels for one chapter */
  unit: number;
  height: number;
  /** only chapters joined by so many references */
  least: number;
  side: Side | null;
  colors: [string, string, string];
  dark: boolean;
};

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const strength = (n: number) => Math.min(1, Math.log(n / 3) / Math.log(20));

export function drawArcs(ctx: Ctx, arcs: Arcs, look: Look, x: number, width: number) {
  const { unit, height, colors } = look;
  const count = atLeast(arcs, look.least);
  // Far out thousands of arcs share a few pixels, so each one is drawn fainter.
  const near = Math.min(1, unit / 24);
  const crowd = Math.min(1, 5000 / Math.max(1, count));
  const base = (0.1 + 0.16 * near) * (0.6 + 0.4 * crowd) * (look.dark ? 1.15 : 1);
  // The weakest first, so that the strong ones lie on top.
  for (let i = count - 1; i >= 0; i--) {
    if (look.side !== null && arcs.side[i] !== look.side) continue;
    const s = shape(arcs, i, unit, height);
    if (s.to < x - 2 || s.from > x + width + 2) continue;
    const k = strength(arcs.n[i]);
    ctx.globalAlpha = Math.min(0.95, base + (0.75 - base) * k * k);
    ctx.lineWidth = 0.5 + near * 0.3 + 2.2 * k * (0.35 + 0.65 * near);
    ctx.strokeStyle = colors[arcs.side[i]];
    ctx.beginPath();
    ctx.ellipse(s.middle - x, height, s.half, s.rise, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export type Colors = {
  sides: [string, string, string];
  genres: Record<Genre, string>;
  ink: string;
  paper: string;
  rule: string;
  red: string;
  serif: string;
};

/** What is lit up: arcs of the wall seen from some chapters, or lines of its own. */
export type Lit = {
  arcs: number[];
  /** the chapters they are seen from */
  from: number;
  to: number;
  /** pairs of chapters that need not be on the wall, like the steps of a thread */
  lines: Array<[a: number, b: number]>;
  /** the one in red, if any: a place in `arcs` or in `lines` */
  strong: number;
};

export function drawLit(
  ctx: CanvasRenderingContext2D,
  arcs: Arcs,
  lit: Lit,
  unit: number,
  height: number,
  colors: Colors,
  x: number,
  width: number,
) {
  const stroke = (s: ReturnType<typeof between>, color: string, line: number, alpha: number) => {
    if (s.to < x - 2 || s.from > x + width + 2) return;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = line * thin;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.ellipse(s.middle - x, height, s.half, s.rise, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  };
  // Very small, like in the strip at the bottom, the lines have to be thin too.
  const thin = height < 80 ? 0.45 : 1;
  const many = lit.arcs.length > 400;
  const some = lit.strong >= 0;
  const order = [...lit.arcs.keys()].reverse().sort((p, q) => Number(p === lit.strong) - Number(q === lit.strong));
  for (const k of order) {
    const i = lit.arcs[k];
    const w = strength(arcs.n[i]);
    const here = arcs.a[i] >= lit.from && arcs.a[i] <= lit.to;
    const color = colors.genres[genreOf(here ? arcs.b[i] : arcs.a[i])];
    const alpha = some ? 0.3 : (many ? 0.25 : 0.45) + (many ? 0.6 : 0.5) * w;
    const s = shape(arcs, i, unit, height);
    if (k === lit.strong) stroke(s, colors.red, 3.5, 1);
    else stroke(s, color, 0.9 + 2.4 * w, alpha);
  }
  lit.lines.forEach(([p, q], k) => {
    if (p === q) return;
    const s = between(Math.min(p, q) + 0.5, Math.max(p, q) + 0.5, unit, height);
    const other = k === lit.strong || !some;
    stroke(s, other ? colors.red : colors.ink, k === lit.strong ? 3.5 : 1.8, other ? 1 : 0.55);
  });
  ctx.globalAlpha = 1;
}

/** Names the far ends, the strongest first, as long as there is room. */
export function drawNames(
  ctx: CanvasRenderingContext2D,
  names: Array<{ chapter: number; name: string }>,
  unit: number,
  height: number,
  colors: Colors,
  x: number,
  width: number,
) {
  ctx.font = `14px ${colors.serif}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const taken: Array<[number, number]> = [];
  for (const { chapter, name } of names) {
    const wide = ctx.measureText(name).width + 12;
    const foot = (chapter + 0.5) * unit - x;
    if (foot < 0 || foot > width) continue;
    const at = Math.max(wide / 2 + 2, Math.min(width - wide / 2 - 2, foot));
    if (taken.some(([l, r]) => at + wide / 2 + 4 > l && at - wide / 2 - 4 < r)) continue;
    taken.push([at - wide / 2, at + wide / 2]);
    ctx.fillStyle = colors.paper;
    ctx.fillRect(at - wide / 2, height - 29, wide, 21);
    ctx.strokeStyle = colors.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(at - wide / 2) + 0.5, height - 28.5, Math.round(wide), 20);
    ctx.fillStyle = colors.ink;
    ctx.fillText(name, at, height - 18);
  }
}
