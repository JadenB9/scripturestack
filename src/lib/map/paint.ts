/** Draws the map on a canvas: land and water, then routes, marks and names on top. */
import { AREA_NAMES, JERUSALEM } from "./names";
import { HEIGHT, latitude, project, WIDTH } from "./projection.mjs";

type LonLat = [lon: number, lat: number];
type Point = [x: number, y: number];
export type Box = [left: number, top: number, right: number, bottom: number];
export type View = { x: number; y: number; k: number };

export type MapPlace = { id: string; name: string; lon: number; lat: number; kind?: string; rank?: number };
export type MapLayers = { labels: boolean; modernNames: boolean; borders: boolean };
export type MapStop = {
  place: MapPlace;
  /** What stands in the mark. Stops count from 1 without it. */
  number?: number;
  via?: LonLat[];
  /** Where the traveler was heading from here, and the way there */
  toward?: { place: MapPlace; via?: LonLat[] };
};
export type MapRoute = {
  stops: MapStop[];
  /** The stop the reader is at. Without it the whole way is drawn alike. */
  at?: number;
  /** Every line starts at the first stop. */
  hub?: boolean;
  /** Draw the last steps and the next one, not the whole way. */
  trail?: boolean;
};

export type Base = {
  land: Path2D;
  lakes: Path2D;
  rivers: Path2D;
  streams: Path2D;
  borders: Path2D;
  cities: Array<[name: string, x: number, y: number, rank: number]>;
};

export type Scene = {
  view: View;
  width: number;
  height: number;
  dpr: number;
  base: Base;
  hills: HTMLCanvasElement | null;
  dark: boolean;
  places: MapPlace[];
  route?: MapRoute;
  selected?: string | null;
  hovered?: string | null;
  layers: MapLayers;
  /** The box of the open label, which nothing else may write over */
  label?: Box | null;
};

export type Painted = {
  /** Marks on the map, to click */
  marks: Array<{ id: string; x: number; y: number; r: number }>;
  names: Array<{ id: string; box: Box }>;
};

const COLORS = ["paper", "ink", "ink-2", "ink-3", "red", "sea", "sea-line", "land", "land-line", "rule-2"] as const;
/** From which zoom a place of each rank gets a mark, and from which its name. */
const MARK_FROM = [0, 0, 0.055, 0.12, 0.26, 7];
/** How many steps back a trail still shows as lines, and as numbers */
const TRAIL_LINES = 3;
const TRAIL_NUMBERS = 6;
const NAME_FROM = [0, 0, 0.078, 0.17, 0.36, 7];
/** Closer than this the coast is too coarse, and the plan of Jerusalem takes over. */
export const PLAN_FROM = 6;

export const overlaps = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const isArea = (p: MapPlace) => p.kind === "region" || p.kind === "water";

export const toScreen = (view: View, width: number, height: number, lonLat: LonLat): Point => {
  const [x, y] = project(lonLat);
  return [(x - view.x) * view.k + width / 2, (y - view.y) * view.k + height / 2];
};

export function paint(el: HTMLCanvasElement, scene: Scene): Painted {
  const { view, width: w, height: h, dpr, base, hills, dark, layers, route, selected, hovered } = scene;
  const { x, y, k } = view;
  const ctx = el.getContext("2d")!;
  const style = getComputedStyle(el);
  const c = Object.fromEntries(COLORS.map((name) => [name, style.getPropertyValue(`--${name}`).trim()])) as Record<
    (typeof COLORS)[number],
    string
  >;
  const serif = style.getPropertyValue("font-family");
  const sans = getComputedStyle(document.body).fontFamily;
  const at = (lonLat: LonLat) => toScreen(view, w, h, lonLat);

  // The land and water, in map units
  ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w / 2 - x * k), dpr * (h / 2 - y * k));
  ctx.fillStyle = c.sea;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const stroke = (path: Path2D, color: string, px: number, alpha = 1) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = px / k;
    ctx.stroke(path);
    ctx.globalAlpha = 1;
  };
  if (k < PLAN_FROM) {
    // Lines that follow the shore, as engravers drew water
    const reach = Math.min(1, 0.45 + k * 4);
    for (const [px, alpha] of [
      [15, 0.35],
      [9.5, 0.55],
      [5, 0.8],
    ]) {
      stroke(base.land, c["sea-line"], px * reach + 1.3, alpha);
      stroke(base.land, c.sea, px * reach);
    }
  }
  ctx.fillStyle = c.land;
  ctx.fill(base.land);
  if (hills && k < PLAN_FROM) {
    ctx.globalAlpha = (dark ? 0.32 : 0.42) * Math.max(0.2, Math.min(1, 1.15 - k * 0.9));
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(hills, 0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
  }
  if (k > 0.13) stroke(base.streams, c["sea-line"], 0.8);
  stroke(base.rivers, c["sea-line"], k > 0.12 ? 1.6 : 1);
  ctx.fillStyle = c.sea;
  ctx.fill(base.lakes);
  stroke(base.lakes, c["land-line"], 0.8);
  stroke(base.land, c["land-line"], k < 0.09 ? 0.8 : 1);
  if (layers.borders && k < PLAN_FROM) {
    ctx.setLineDash([4 / k, 4 / k]);
    stroke(base.borders, c["ink-3"], 0.9, 0.5);
    ctx.setLineDash([]);
  }

  // Everything else, in pixels
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.textBaseline = "middle";
  if (k >= PLAN_FROM) plan();

  // Names keep clear of the open label, the buttons above and the scale below.
  const foot = h - 14;
  const taken: Box[] = [
    [w - 285, 0, w, 56],
    [0, foot - 24, 122, foot + 6],
  ];
  if (scene.label) taken.push(scene.label);
  const painted: Painted = { marks: [], names: [] };
  const inside = (p: Point, room = 0) => p[0] > -room && p[1] > -room && p[0] < w + room && p[1] < h + room;

  if (route) lines(route);

  // Marks. Numbered stops come first, the reader's own before all others.
  type Named = { p: MapPlace; at: Point; r: number; strong: boolean; stop: boolean };
  const named: Named[] = [];
  const clear = (p: Point, r: number, room: number) =>
    painted.marks.every((m) => Math.hypot(m.x - p[0], m.y - p[1]) > m.r + r + room);
  const onRoute = new Set<string>();
  if (route) {
    const going = route.at !== undefined;
    const now = route.at ?? -1;
    const byPlace = new Map<string, { stop: MapStop; index: number }>();
    route.stops.forEach((stop, index) => {
      if (route.trail && (index > now + 1 || index < now - TRAIL_NUMBERS)) return;
      const kept = byPlace.get(stop.place.id);
      // A place visited more than once shows the visit the reader is at, or about to make, or made last.
      const better =
        !kept || index === now || (index === now + 1 && kept.index !== now) || (index < now && kept.index < now);
      if (better) byPlace.set(stop.place.id, { stop, index });
      onRoute.add(stop.place.id);
    });
    const importance = (i: number) => (i === now ? 0 : i === now + 1 ? 1 : i === now - 1 ? 2 : 3 + i);
    const order = [...byPlace.values()].sort((a, b) =>
      route.trail && a.index < now - 1 && b.index < now - 1
        ? b.index - a.index
        : importance(a.index) - importance(b.index),
    );
    for (const { stop, index } of order) {
      const p = at([stop.place.lon, stop.place.lat]);
      if (!inside(p, 20)) continue;
      const current = index === now;
      const ahead = going && index > now;
      const old = route.trail && index < now - 1;
      const r = current ? 13 : old ? 8.5 : 10;
      const fits = clear(p, r, 1.5);
      if (current || fits) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], r, 0, 7);
        ctx.fillStyle = ahead ? c.paper : c.red;
        if (old) {
          ctx.fillStyle = c.paper;
          ctx.fill();
          ctx.globalAlpha = 0.7;
        } else ctx.fill();
        ctx.lineWidth = ahead || old ? 1.8 : 1.5;
        ctx.strokeStyle = ahead ? c.red : old ? c["ink-3"] : c.paper;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.font = `600 ${current ? 14 : old ? 10 : 11.5}px ${sans}`;
        ctx.textAlign = "center";
        ctx.fillStyle = ahead ? c.red : old ? c["ink-2"] : c.paper;
        ctx.fillText(String(stop.number ?? index + 1), p[0], p[1] + 0.8);
        painted.marks.push({ id: stop.place.id, x: p[0], y: p[1], r });
        taken.push([p[0] - r - 1, p[1] - r - 1, p[0] + r + 1, p[1] + r + 1]);
        named.push({ p: stop.place, at: p, r, strong: current, stop: true });
      } else if (clear(p, 3, 0.5)) {
        dot(p, 3, c.red);
        painted.marks.push({ id: stop.place.id, x: p[0], y: p[1], r: 3 });
        named.push({ p: stop.place, at: p, r: 3, strong: false, stop: true });
      }
    }
    for (const { toward } of route.stops) {
      if (!toward) continue;
      const p = at([toward.place.lon, toward.place.lat]);
      ctx.beginPath();
      ctx.arc(p[0], p[1], 6, 0, 7);
      ctx.fillStyle = c.paper;
      ctx.fill();
      ctx.strokeStyle = c["ink-2"];
      ctx.lineWidth = 1.8;
      ctx.stroke();
      painted.marks.push({ id: toward.place.id, x: p[0], y: p[1], r: 6 });
      named.push({ p: toward.place, at: p, r: 6, strong: false, stop: true });
      onRoute.add(toward.place.id);
    }
  }

  if (layers.labels) for (const n of named) name(n);

  // The other places, the most important first. Each writes its name before the next one
  // gets a mark, so that a small town never takes the room of a great city's name.
  const others = scene.places
    .filter((p) => !onRoute.has(p.id))
    .map((p) => ({ p, at: at([p.lon, p.lat]), first: p.id === selected || p.id === hovered }))
    .filter((o) => inside(o.at))
    .sort((a, b) => Number(b.first) - Number(a.first) || (a.p.rank ?? 0) - (b.p.rank ?? 0));
  const areas: MapPlace[] = [];
  for (const { p, at: spot, first } of others) {
    const rank = p.rank ?? 0;
    if (!first && k < MARK_FROM[rank]) continue;
    if (isArea(p) && p.id !== selected) {
      areas.push(p);
      continue;
    }
    const strong = p.id === selected;
    const called = first || k >= NAME_FROM[rank];
    const r = strong ? 6.5 : route || !called ? 2.6 : rank <= 2 ? 4 : 3.2;
    const box: Box = [spot[0] - r - 1, spot[1] - r - 1, spot[0] + r + 1, spot[1] + r + 1];
    if (!first && (!clear(spot, r, 2.5) || taken.some((t) => overlaps(box, t)))) continue;
    dot(spot, r, strong ? c.red : route || !called ? c["ink-3"] : c.ink);
    painted.marks.push({ id: p.id, x: spot[0], y: spot[1], r });
    taken.push(box);
    const n = { p, at: spot, r, strong, stop: false };
    named.push(n);
    if (layers.labels && called) name(n);
  }

  if (layers.labels) {
    const own = new Set(scene.places.filter(isArea).map((p) => p.name));
    const lands = [
      ...areas.map((p) => ({
        id: p.id as string | null,
        name: p.name,
        lon: p.lon,
        lat: p.lat,
        size: [16, 17, 15, 14, 13, 13][p.rank ?? 0],
        water: p.kind === "water",
      })),
      ...AREA_NAMES.filter((a) => !own.has(a.name) && k >= a.from && k <= a.to).map((a) => ({
        ...a,
        id: null,
        water: !!a.water,
      })),
    ];
    ctx.textAlign = "center";
    ctx.letterSpacing = "1px";
    for (const a of lands) {
      const p = at([a.lon, a.lat]);
      if (!inside(p)) continue;
      ctx.font = `italic ${a.size}px ${serif}`;
      const tw = ctx.measureText(a.name).width;
      const box: Box = [p[0] - tw / 2 - 2, p[1] - a.size / 2, p[0] + tw / 2 + 2, p[1] + a.size / 2];
      if (taken.some((t) => overlaps(box, t))) continue;
      const lit = a.id !== null && a.id === hovered;
      ctx.fillStyle = lit ? c.red : c["ink-2"];
      ctx.globalAlpha = lit ? 1 : a.water ? 0.75 : 0.88;
      ctx.fillText(a.name, ...p);
      ctx.globalAlpha = 1;
      taken.push(box);
      if (a.id) painted.names.push({ id: a.id, box });
    }
    ctx.letterSpacing = "0px";
  }

  if (layers.modernNames && k < PLAN_FROM) {
    const shown = new Set(named.map((n) => n.p.name));
    ctx.font = `12px ${sans}`;
    ctx.textAlign = "left";
    for (const [name, ux, uy, rank] of base.cities) {
      if (k < 0.13 + rank * 0.045 || shown.has(name)) continue;
      const p: Point = [(ux - x) * k + w / 2, (uy - y) * k + h / 2];
      if (!inside(p)) continue;
      // Bethlehem is on the map already, so its town of today is not written again.
      if (painted.marks.some((m) => Math.hypot(m.x - p[0], m.y - p[1]) < 9)) continue;
      const box: Box = [p[0] - 4, p[1] - 8, p[0] + 7 + ctx.measureText(name).width, p[1] + 8];
      if (taken.some((t) => overlaps(box, t))) continue;
      ctx.fillStyle = c["ink-3"];
      ctx.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3);
      write(name, p[0] + 6, p[1], c["ink-3"], 2.5);
      taken.push(box);
    }
  }
  scale();
  return painted;

  function name(n: Named) {
    // The open label at the mark already says the name.
    if (n.strong && scene.label) return;
    const hover = n.p.id === hovered;
    const quiet = !!route && !n.stop && !hover;
    const size = n.strong ? 17 : n.stop ? 16 : quiet ? 13.5 : (n.p.rank ?? 0) <= 1 && k < 0.2 ? 16 : 15;
    ctx.font = `${n.strong ? "bold " : ""}${size}px ${serif}`;
    ctx.textAlign = "left";
    const tw = ctx.measureText(n.p.name).width;
    const gap = n.r + 5;
    const spots: Point[] = [
      [n.at[0] + gap, n.at[1]],
      [n.at[0] - gap - tw, n.at[1]],
      [n.at[0] - tw / 2, n.at[1] - gap - 7],
      [n.at[0] - tw / 2, n.at[1] + gap + 8],
    ];
    const box = ([sx, sy]: Point): Box => [sx - 2, sy - 9, sx + tw + 2, sy + 9];
    const own = taken.findIndex(
      (t) => Math.abs((t[0] + t[2]) / 2 - n.at[0]) < 0.1 && Math.abs((t[1] + t[3]) / 2 - n.at[1]) < 0.1,
    );
    const spot =
      spots.find((s) => {
        const b = box(s);
        return b[0] > 0 && b[2] < w && !taken.some((t, i) => i !== own && overlaps(b, t));
      }) ?? (n.strong || hover ? spots[0] : null);
    if (!spot) return;
    write(n.p.name, spot[0], spot[1], n.strong ? c.red : quiet ? c["ink-2"] : c.ink, 3.5);
    taken.push(box(spot));
    painted.names.push({ id: n.p.id, box: box(spot) });
  }

  function dot(p: Point, r: number, color: string) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = c.paper;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  function write(text: string, tx: number, ty: number, color: string, halo: number) {
    ctx.lineWidth = halo;
    ctx.strokeStyle = c.land;
    ctx.strokeText(text, tx, ty);
    ctx.fillStyle = color;
    ctx.fillText(text, tx, ty);
  }

  /** The way: what lies behind the reader, the step just made, the next one and the rest */
  function lines(r: MapRoute) {
    const points = r.stops.map((s) => at([s.place.lon, s.place.lat]));
    const going = r.at !== undefined;
    const now = r.at ?? -1;
    const seen = new Map<string, number>();
    const legs = r.stops.slice(1).map((stop, i) => {
      const from = r.hub ? 0 : i;
      const key = `${r.stops[from].place.id} ${stop.place.id}`;
      const times = seen.get(key) ?? 0;
      seen.set(key, times + 1);
      return { to: i + 1, course: course(points[from], (stop.via ?? []).map(at), points[i + 1], times) };
    });
    const rank = (to: number) => (to === now ? 2 : to === now + 1 ? 1 : 0);
    for (const leg of legs.sort((a, b) => rank(a.to) - rank(b.to))) {
      if (r.trail && (leg.to > now + 1 || leg.to < now - TRAIL_LINES)) continue;
      if (!going) draw(leg.course, c.red, 2, 0.9);
      else if (leg.to === now) draw(leg.course, c.red, 3, 1, true);
      else if (leg.to === now + 1) draw(leg.course, c.red, 2.4, 0.85, true, [1, 6]);
      else if (leg.to < now) draw(leg.course, c.red, 1.8, r.trail ? 0.22 : 0.5);
      else draw(leg.course, c.red, 1.8, 0.28);
    }
    r.stops.forEach((s, i) => {
      if (!s.toward || (going && now !== i)) return;
      const end = at([s.toward.place.lon, s.toward.place.lat]);
      draw(course(points[i], (s.toward.via ?? []).map(at), end, 0), c["ink-2"], 1.8, 0.9, true, [7, 6]);
    });
  }

  function draw(path: Point[], color: string, px: number, alpha: number, halo = false, dash: number[] = []) {
    const length = path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
    if (length < 2) return;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(...path[0]);
      for (const p of path.slice(1)) ctx.lineTo(...p);
      ctx.stroke();
    };
    if (halo) {
      ctx.strokeStyle = c.land;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = px + 3;
      trace();
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = px;
    ctx.setLineDash(dash);
    trace();
    ctx.setLineDash([]);
    if (length > 40) {
      // An arrow in the middle shows which way.
      let half = length * 0.54;
      const i = path.slice(1).findIndex((p, n) => {
        const step = Math.hypot(p[0] - path[n][0], p[1] - path[n][1]);
        if (half <= step) return true;
        half -= step;
        return false;
      });
      const [a, b] = [path[i], path[i + 1]];
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const [mx, my] = [a[0] + half * Math.cos(angle), a[1] + half * Math.sin(angle)];
      const s = px > 2.2 ? 8.5 : 6.5;
      ctx.beginPath();
      ctx.moveTo(mx + s * Math.cos(angle), my + s * Math.sin(angle));
      ctx.lineTo(mx + s * Math.cos(angle + 2.5), my + s * Math.sin(angle + 2.5));
      ctx.lineTo(mx + s * Math.cos(angle - 2.5), my + s * Math.sin(angle - 2.5));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function plan() {
    const trace = (shape: LonLat[], closed: boolean) => {
      ctx.beginPath();
      shape.map(at).forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      if (closed) ctx.closePath();
    };
    ctx.globalAlpha = Math.min(1, (k - PLAN_FROM) / 4);
    ctx.fillStyle = c["ink-3"];
    for (const shape of JERUSALEM.walls) {
      trace(shape, true);
      ctx.save();
      ctx.globalAlpha *= 0.14;
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = c["sea-line"];
    ctx.lineWidth = Math.min(9, k * 0.28);
    for (const shape of JERUSALEM.valleys) {
      smooth(shape.map(at));
      ctx.save();
      ctx.globalAlpha *= 0.55;
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = c["ink-2"];
    ctx.lineWidth = Math.min(3, k * 0.1);
    for (const shape of JERUSALEM.walls) {
      trace(shape, true);
      ctx.stroke();
    }
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.4;
    for (const shape of JERUSALEM.inner) {
      trace(shape, false);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 1.6;
    ctx.fillStyle = c.paper;
    for (const shape of JERUSALEM.platform) {
      trace(shape, true);
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function smooth(points: Point[]) {
    ctx.beginPath();
    spline(points).forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  }

  /** True for the middle of the map */
  function scale() {
    const milesPerPx = (69.17 * Math.cos((latitude(y) * Math.PI) / 180)) / 400 / k;
    const steps = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.25];
    const miles = steps.find((n) => n / milesPerPx < 110) ?? 0.25;
    const bar = miles / milesPerPx;
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, foot - 6);
    ctx.lineTo(14, foot);
    ctx.lineTo(14 + bar, foot);
    ctx.lineTo(14 + bar, foot - 6);
    ctx.stroke();
    ctx.font = `12px ${sans}`;
    ctx.textAlign = "left";
    const words: Record<number, string> = { 0.25: "a quarter mile", 0.5: "half a mile", 1: "1 mile" };
    write(words[miles] ?? `${miles} miles`, 20, foot - 11, c.ink, 3);
  }
}

/**
 * The line from one stop to the next. Without points on the way it bends a
 * little to the right of travel, so that the way back does not lie on top of it.
 */
function course(from: Point, via: Point[], to: Point, times: number): Point[] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy);
  if (!via.length) {
    const bend = 0.12 + times * 0.12;
    const mid: Point = [(from[0] + to[0]) / 2 - dy * bend, (from[1] + to[1]) / 2 + dx * bend];
    return Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      const at = (a: number, m: number, b: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b;
      return [at(from[0], mid[0], to[0]), at(from[1], mid[1], to[1])];
    });
  }
  const aside = length > 1 ? 3 + times * 4 : 0;
  const all = [from, ...via, to];
  return spline(
    all.map((p, i) => {
      if (!i || i === all.length - 1) return p;
      const [a, b] = [all[i - 1], all[i + 1]];
      const step = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / step) * aside, p[1] + ((b[0] - a[0]) / step) * aside];
    }),
  );
}

/** A smooth line through all points (centripetal enough for a handful of them) */
function spline(points: Point[]): Point[] {
  const out: Point[] = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    const step = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    // Handles as long as a third of this step, so that uneven steps don't make loops.
    const handle = (a: Point, b: Point): Point => {
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [((b[0] - a[0]) / span) * step * 0.3, ((b[1] - a[1]) / span) * step * 0.3];
    };
    const [h1, h2] = [handle(p0, p2), handle(p1, p3)];
    for (let n = 1; n <= 8; n++) {
      const t = n / 8;
      const at = (axis: 0 | 1) =>
        (1 - t) ** 3 * p1[axis] +
        3 * (1 - t) ** 2 * t * (p1[axis] + h1[axis]) +
        3 * (1 - t) * t * t * (p2[axis] - h2[axis]) +
        t ** 3 * p2[axis];
      out.push([at(0), at(1)]);
    }
  }
  return out;
}
