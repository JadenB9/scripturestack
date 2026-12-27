"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { LOCATIONS } from "@/lib/data/locations";
import { AREA_NAMES } from "@/lib/map/names";
import { HEIGHT, latitude, project, WIDTH } from "@/lib/map/projection.mjs";
import relief from "@/lib/map/relief.webp";
import { useTheme } from "./ThemeProvider";

export type MapPlace = { id: string; name: string; lon: number; lat: number };
export type MapLayers = { labels: boolean; modernNames: boolean; borders: boolean };
export type Focus = { points: Array<[lon: number, lat: number]>; zoom?: number };
export type MapHandle = { zoomBy: (factor: number) => void };

type Props = {
  places: MapPlace[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  /** Places in the order they are visited */
  route?: MapPlace[];
  /** The map moves here whenever this changes. */
  focus: Focus;
  layers: MapLayers;
  label: string;
  ref?: React.Ref<MapHandle>;
};

type View = { x: number; y: number; k: number };
type Base = {
  land: Path2D;
  lakes: Path2D;
  rivers: Path2D;
  streams: Path2D;
  borders: Path2D;
  cities: Array<[string, number, number, number]>;
};
type Box = [left: number, top: number, right: number, bottom: number];

const MAX_ZOOM = 3;
const KNOWN = new Set(LOCATIONS.flatMap((l) => [l.name, l.modernName?.split(",")[0] ?? ""]));
const COLORS = ["paper", "ink", "ink-2", "ink-3", "red", "sea", "sea-line", "land", "land-line"] as const;

let baseLoad: Promise<Base> | null = null;
const loadBase = () =>
  (baseLoad ??= import("@/lib/map/base.json").then(({ default: d }) => ({
    land: new Path2D(d.land),
    lakes: new Path2D(d.lakes),
    rivers: new Path2D(d.rivers),
    streams: new Path2D(d.streams),
    borders: new Path2D(d.borders),
    cities: d.cities as Base["cities"],
  })));

/** The hills are a grey picture where 128 is flat; darker becomes shade and lighter becomes light. */
let reliefLoad: Promise<HTMLCanvasElement> | null = null;
const loadRelief = () =>
  (reliefLoad ??= (async () => {
    const image = new Image();
    image.src = relief.src;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const p = pixels.data;
    for (let i = 0; i < p.length; i += 4) {
      const v = p[i] - 128;
      p[i] = p[i + 1] = p[i + 2] = v < 0 ? 0 : 255;
      p[i + 3] = Math.min(255, Math.abs(v) * 2);
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  })());

const overlaps = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function BibleMap({ places, selected, onSelect, route, focus, layers, label, ref }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const view = useRef<View>({ x: WIDTH / 2, y: HEIGHT / 2, k: 0.06 });
  const size = useRef({ w: 0, h: 0 });
  const base = useRef<Base | null>(null);
  const hills = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef(0);
  const flight = useRef(0);
  const hits = useRef<Array<{ id: string; box: Box }>>([]);
  const [ready, setReady] = useState(false);
  const { theme } = useTheme();

  const clamp = useCallback((v: View): View => {
    const { w, h } = size.current;
    const k = Math.min(MAX_ZOOM, Math.max(v.k, w / WIDTH, h / HEIGHT));
    const [halfW, halfH] = [w / 2 / k, h / 2 / k];
    return {
      k,
      x: Math.min(WIDTH - halfW, Math.max(halfW, v.x)),
      y: Math.min(HEIGHT - halfH, Math.max(halfH, v.y)),
    };
  }, []);

  const draw = useCallback(() => {
    frame.current = 0;
    const el = canvas.current;
    const b = base.current;
    const { w, h } = size.current;
    if (!el || !b || !w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    const ctx = el.getContext("2d")!;
    const style = getComputedStyle(el);
    const c = Object.fromEntries(COLORS.map((name) => [name, style.getPropertyValue(`--${name}`).trim()])) as Record<
      (typeof COLORS)[number],
      string
    >;
    const serif = style.getPropertyValue("font-family");
    const { x, y, k } = view.current;
    const dark = theme === "dark";
    const toScreen = (ux: number, uy: number) => [(ux - x) * k + w / 2, (uy - y) * k + h / 2] as const;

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
    // Lines that follow the shore, as engravers drew water
    for (const [width, alpha] of [
      [15, 0.35],
      [9.5, 0.55],
      [5, 0.8],
    ]) {
      stroke(b.land, c["sea-line"], width + 1.3, alpha);
      stroke(b.land, c.sea, width);
    }
    ctx.fillStyle = c.land;
    ctx.fill(b.land);
    if (hills.current) {
      ctx.globalAlpha = (dark ? 0.55 : 0.5) * Math.max(0.2, Math.min(1, 1.15 - k * 0.9));
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(hills.current, 0, 0, WIDTH, HEIGHT);
      ctx.globalAlpha = 1;
    }
    if (k > 0.13) stroke(b.streams, c["sea-line"], 0.8);
    stroke(b.rivers, c["sea-line"], k > 0.12 ? 1.6 : 1);
    ctx.fillStyle = c.sea;
    ctx.fill(b.lakes);
    stroke(b.lakes, c["land-line"], 0.8);
    stroke(b.land, c["land-line"], 1);
    if (layers.borders) {
      ctx.setLineDash([5 / k, 4 / k]);
      stroke(b.borders, c["ink-3"], 1, 0.75);
      ctx.setLineDash([]);
    }

    // Everything else, in pixels
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = "middle";
    const taken: Box[] = [];
    const onRoute = new Set(route?.map((p) => p.id));
    const points = places.map((p) => ({ p, at: toScreen(...project([p.lon, p.lat])) }));

    if (route && route.length > 1) {
      ctx.strokeStyle = c.red;
      ctx.fillStyle = c.red;
      ctx.lineWidth = 2;
      const stops = route.map((p) => toScreen(...project([p.lon, p.lat])));
      const seen = new Map<string, number>();
      stops.slice(1).forEach((to, i) => {
        const from = stops[i];
        const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
        const length = Math.hypot(dx, dy);
        if (length < 2) return;
        // Bend each leg a little, and the way back the other way, so they don't lie on top of each other.
        const pair = [route[i].id, route[i + 1].id].sort().join();
        const times = seen.get(pair) ?? 0;
        seen.set(pair, times + 1);
        const bend = 0.1 + times * 0.12;
        const [mx, my] = [(from[0] + to[0]) / 2 + dy * bend, (from[1] + to[1]) / 2 - dx * bend];
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.quadraticCurveTo(mx, my, ...to);
        ctx.stroke();
        if (length > 34) {
          const angle = Math.atan2(dy, dx);
          const [ax, ay] = [(from[0] + 2 * mx + to[0]) / 4, (from[1] + 2 * my + to[1]) / 4];
          ctx.beginPath();
          ctx.moveTo(ax + 6 * Math.cos(angle), ay + 6 * Math.sin(angle));
          ctx.lineTo(ax + 7 * Math.cos(angle + 2.5), ay + 7 * Math.sin(angle + 2.5));
          ctx.lineTo(ax + 7 * Math.cos(angle - 2.5), ay + 7 * Math.sin(angle - 2.5));
          ctx.fill();
        }
      });
    }

    // Marks first, so that no name covers one
    for (const { p, at } of points) {
      const big = p.id === selected;
      const r = big ? 6 : 3.8;
      ctx.beginPath();
      ctx.arc(at[0], at[1], r, 0, 7);
      ctx.fillStyle = big || onRoute.has(p.id) ? c.red : c.ink;
      ctx.fill();
      ctx.strokeStyle = c.paper;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (big) {
        ctx.beginPath();
        ctx.arc(at[0], at[1], 11, 0, 7);
        ctx.strokeStyle = c.red;
        ctx.stroke();
      }
      taken.push([at[0] - r - 1, at[1] - r - 1, at[0] + r + 1, at[1] + r + 1]);
      const button = buttons.current.get(p.id);
      if (button) {
        const inside = at[0] > 0 && at[1] > 0 && at[0] < w && at[1] < h;
        button.style.transform = `translate(${at[0] - 16}px, ${at[1] - 16}px)`;
        button.style.visibility = inside ? "visible" : "hidden";
      }
    }

    const write = (text: string, tx: number, ty: number, color: string, halo = 3) => {
      ctx.lineWidth = halo;
      ctx.strokeStyle = c.land;
      ctx.strokeText(text, tx, ty);
      ctx.fillStyle = color;
      ctx.fillText(text, tx, ty);
    };

    hits.current = [];
    if (layers.labels) {
      const order = [...points].sort(
        (a, b) =>
          Number(b.p.id === selected) - Number(a.p.id === selected) ||
          Number(onRoute.has(b.p.id)) - Number(onRoute.has(a.p.id)),
      );
      for (const { p, at } of order) {
        if (at[0] < -80 || at[1] < -20 || at[0] > w + 80 || at[1] > h + 20) continue;
        const strong = p.id === selected;
        ctx.font = `${strong ? "bold 17px" : "15.5px"} ${serif}`;
        const tw = ctx.measureText(p.name).width;
        const gap = strong ? 15 : 8;
        const spots: Array<[number, number]> = [
          [at[0] + gap, at[1]],
          [at[0] - gap - tw, at[1]],
          [at[0] - tw / 2, at[1] - gap - 7],
          [at[0] - tw / 2, at[1] + gap + 8],
        ];
        const own = taken.findIndex(
          (t) => Math.abs((t[0] + t[2]) / 2 - at[0]) < 0.1 && Math.abs((t[1] + t[3]) / 2 - at[1]) < 0.1,
        );
        const spot =
          spots.find(([sx, sy]) => {
            const box: Box = [sx - 2, sy - 9, sx + tw + 2, sy + 9];
            return sx > 2 && sx + tw < w - 2 && !taken.some((t, i) => i !== own && overlaps(box, t));
          }) ?? (strong ? spots[0] : null);
        if (!spot) continue;
        ctx.textAlign = "left";
        write(p.name, spot[0], spot[1], strong ? c.red : c.ink, 3.5);
        const box: Box = [spot[0] - 2, spot[1] - 9, spot[0] + tw + 2, spot[1] + 9];
        taken.push(box);
        hits.current.push({ id: p.id, box });
      }

      ctx.textAlign = "center";
      for (const a of AREA_NAMES) {
        if (k < a.from || k > a.to) continue;
        const [ax, ay] = toScreen(...project([a.lon, a.lat]));
        if (ax < 0 || ay < 0 || ax > w || ay > h) continue;
        ctx.font = `italic ${a.size}px ${serif}`;
        ctx.letterSpacing = "1px";
        const tw = ctx.measureText(a.name).width;
        const box: Box = [ax - tw / 2, ay - a.size / 2, ax + tw / 2, ay + a.size / 2];
        if (!taken.some((t) => overlaps(box, t))) {
          ctx.fillStyle = c["ink-2"];
          ctx.globalAlpha = a.water ? 0.75 : 0.85;
          ctx.fillText(a.name, ax, ay);
          ctx.globalAlpha = 1;
          taken.push(box);
        }
        ctx.letterSpacing = "0px";
      }
    }

    if (layers.modernNames) {
      ctx.font = `12px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "left";
      for (const [name, ux, uy, rank] of b.cities) {
        if (k < 0.07 + rank * 0.045 || KNOWN.has(name)) continue;
        const [px, py] = toScreen(ux, uy);
        if (px < 0 || py < 0 || px > w || py > h) continue;
        const tw = ctx.measureText(name).width;
        const box: Box = [px - 4, py - 8, px + 7 + tw, py + 8];
        if (taken.some((t) => overlaps(box, t))) continue;
        ctx.fillStyle = c["ink-3"];
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
        write(name, px + 6, py, c["ink-3"], 2.5);
        taken.push(box);
      }
    }

    // A scale, true for the middle of the map
    const kmPerPx = (111.32 * Math.cos((latitude(y) * Math.PI) / 180)) / 400 / k;
    const km = [1000, 500, 200, 100, 50, 20, 10, 5, 2].find((n) => n / kmPerPx < 110) ?? 1;
    const bar = km / kmPerPx;
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(14, h - 20);
    ctx.lineTo(14, h - 14);
    ctx.lineTo(14 + bar, h - 14);
    ctx.lineTo(14 + bar, h - 20);
    ctx.stroke();
    ctx.font = `12px ${getComputedStyle(document.body).fontFamily}`;
    ctx.textAlign = "left";
    write(`${km} km`, 20, h - 25, c.ink);
  }, [places, selected, route, layers, theme]);

  const drawSoon = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  const latest = useRef(drawSoon);
  useEffect(() => {
    latest.current = drawSoon;
    drawSoon();
  }, [drawSoon]);

  const move = useCallback(
    (next: View) => {
      cancelAnimationFrame(flight.current);
      view.current = clamp(next);
      latest.current();
    },
    [clamp],
  );

  const flyTo = useCallback(
    (target: View) => {
      cancelAnimationFrame(flight.current);
      const from = view.current;
      const to = clamp(target);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        view.current = to;
        latest.current();
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 700);
        const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        const k = from.k * (to.k / from.k) ** e;
        // Move in step with the zoom, so the target slides in instead of racing past.
        const s = Math.abs(to.k - from.k) < 1e-6 ? e : (1 / k - 1 / from.k) / (1 / to.k - 1 / from.k);
        view.current = { k, x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s };
        latest.current();
        if (t < 1) flight.current = requestAnimationFrame(step);
      };
      flight.current = requestAnimationFrame(step);
    },
    [clamp],
  );

  const fit = useCallback((f: Focus): View => {
    const { w, h } = size.current;
    const xy = f.points.map((p) => project(p));
    const [x1, x2] = [Math.min(...xy.map((p) => p[0])), Math.max(...xy.map((p) => p[0]))];
    const [y1, y2] = [Math.min(...xy.map((p) => p[1])), Math.max(...xy.map((p) => p[1]))];
    const room = Math.min((w - 130) / Math.max(x2 - x1, 1), (h - 90) / Math.max(y2 - y1, 1));
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, k: Math.min(room, f.zoom ?? 1.1) };
  }, []);

  const focused = useRef<Focus | null>(null);
  useEffect(() => {
    const el = wrap.current!;
    const watch = new ResizeObserver(() => {
      const first = !size.current.w;
      size.current = { w: el.clientWidth, h: el.clientHeight };
      view.current = clamp(first && focused.current ? fit(focused.current) : view.current);
      latest.current();
    });
    watch.observe(el);
    Promise.all([loadBase(), document.fonts.ready]).then(([b]) => {
      base.current = b;
      setReady(true);
      latest.current();
      loadRelief().then(
        (r) => {
          hills.current = r;
          latest.current();
        },
        () => {}, // The map is fine without its hills.
      );
    });
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(flight.current);
      frame.current = 0;
    };
  }, [clamp, fit]);

  useEffect(() => {
    const first = !focused.current;
    focused.current = focus;
    if (!size.current.w) return;
    if (first) move(fit(focus));
    else flyTo(fit(focus));
  }, [focus, fit, flyTo, move]);

  const zoomAt = useCallback(
    (factor: number, px = size.current.w / 2, py = size.current.h / 2, smooth = false) => {
      const { w, h } = size.current;
      const v = view.current;
      const k = clamp({ ...v, k: v.k * factor }).k;
      const next = { k, x: v.x + (px - w / 2) * (1 / v.k - 1 / k), y: v.y + (py - h / 2) * (1 / v.k - 1 / k) };
      if (smooth) flyTo(next);
      else move(next);
    },
    [clamp, flyTo, move],
  );
  useImperativeHandle(ref, () => ({ zoomBy: (f) => zoomAt(f, undefined, undefined, true) }), [zoomAt]);

  // React listens to wheel passively, and this one must stop the page from scrolling.
  useEffect(() => {
    const el = wrap.current!;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(
        Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015) * (e.ctrlKey ? 4 : 1)),
        e.clientX - r.left,
        e.clientY - r.top,
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(0);
  const local = (e: React.PointerEvent | React.MouseEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const now = local(e);
    const others = [...fingers.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    fingers.current.set(e.pointerId, now);
    dragged.current += Math.abs(now.x - was.x) + Math.abs(now.y - was.y);
    if (dragged.current > 4) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const v = view.current;
    if (others.length) {
      const o = others[0];
      const before = Math.hypot(was.x - o.x, was.y - o.y);
      const after = Math.hypot(now.x - o.x, now.y - o.y);
      if (before > 1) zoomAt(after / before, (now.x + o.x) / 2, (now.y + o.y) / 2);
    }
    const share = others.length ? 0.5 : 1;
    move({
      ...view.current,
      x: view.current.x - ((now.x - was.x) * share) / v.k,
      y: view.current.y - ((now.y - was.y) * share) / v.k,
    });
  };
  const lift = (e: React.PointerEvent) => fingers.current.delete(e.pointerId);

  return (
    <div
      ref={wrap}
      className="serif relative h-full w-full touch-none select-none overflow-hidden bg-[var(--sea)] -outline-offset-2"
      role="group"
      aria-label={label}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button) return;
        cancelAnimationFrame(flight.current);
        dragged.current = 0;
        fingers.current.set(e.pointerId, local(e));
      }}
      onPointerMove={onPointerMove}
      onPointerUp={lift}
      onPointerCancel={lift}
      onPointerLeave={lift}
      onClick={(e) => {
        if (dragged.current > 4) return;
        const { x, y } = local(e);
        const hit = hits.current.find(({ box }) => x > box[0] && x < box[2] && y > box[1] && y < box[3]);
        if (hit) onSelect?.(hit.id);
      }}
      onDoubleClick={(e) => zoomAt(2, local(e).x, local(e).y, true)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const by = 80 / view.current.k;
        const v = view.current;
        const go: Record<string, () => void> = {
          ArrowLeft: () => move({ ...v, x: v.x - by }),
          ArrowRight: () => move({ ...v, x: v.x + by }),
          ArrowUp: () => move({ ...v, y: v.y - by }),
          ArrowDown: () => move({ ...v, y: v.y + by }),
          "+": () => zoomAt(1.5, undefined, undefined, true),
          "=": () => zoomAt(1.5, undefined, undefined, true),
          "-": () => zoomAt(1 / 1.5, undefined, undefined, true),
        };
        if (go[e.key]) {
          e.preventDefault();
          e.stopPropagation();
          go[e.key]();
        }
      }}
    >
      <canvas
        ref={canvas}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        aria-hidden="true"
      />
      {!ready && <p className="dim absolute inset-0 grid place-items-center">Loading the map</p>}
      {onSelect &&
        places.map((p) => (
          <button
            key={p.id}
            ref={(el) => {
              if (el) buttons.current.set(p.id, el);
              else buttons.current.delete(p.id);
            }}
            aria-label={p.name}
            title={p.name}
            aria-pressed={p.id === selected}
            onClick={(e) => {
              e.stopPropagation();
              if (dragged.current <= 4) onSelect(p.id);
            }}
            className="invisible absolute left-0 top-0 h-8 w-8"
          />
        ))}
    </div>
  );
}
