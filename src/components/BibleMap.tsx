"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  type Base,
  type Box,
  type MapLayers,
  type MapPlace,
  type MapRoute,
  overlaps,
  paint,
  type Painted,
  toScreen,
  type View,
} from "@/lib/map/paint";
import { HEIGHT, project, WIDTH } from "@/lib/map/projection.mjs";
import relief from "@/lib/map/relief.webp";
import { useTheme } from "./ThemeProvider";

export type { MapLayers, MapPlace, MapRoute };
type LonLat = [lon: number, lat: number];
/** What the map shows at first: these points with room around them, no closer than `zoom`. */
export type Focus = { points: LonLat[]; zoom?: number };
export type MapHandle = { zoomBy: (factor: number) => void; overview: () => void };

type Props = {
  places: MapPlace[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  route?: MapRoute;
  /** The map moves here whenever this changes. */
  focus: Focus;
  /** A ring marks this spot. The map only moves for it when it is out of view. */
  ping?: { lon: number; lat: number } | null;
  /** A small label beside the ring */
  tip?: React.ReactNode;
  layers: MapLayers;
  label: string;
  ref?: React.Ref<MapHandle>;
};

const MAX_ZOOM = 3;
/** Jerusalem has a plan of its own, so there the map may come closer. */
const JERUSALEM = project([35.2375, 31.7755]);
const closest = (x: number, y: number) => {
  const far = Math.hypot(x - JERUSALEM[0], y - JERUSALEM[1]);
  return MAX_ZOOM * 20 ** Math.min(1, Math.max(0, (40 - far) / 26));
};
const within = (v: number, low: number, high: number) => Math.min(Math.max(v, low), Math.max(low, high));

/** Loads something once, or again when it failed. */
function once<T>(load: () => Promise<T>) {
  let kept: Promise<T> | null = null;
  return () =>
    (kept ??= load().catch((e) => {
      kept = null;
      throw e;
    }));
}

const loadBase = once<Base>(() =>
  import("@/lib/map/base.json").then(({ default: d }) => ({
    land: new Path2D(d.land),
    lakes: new Path2D(d.lakes),
    rivers: new Path2D(d.rivers),
    streams: new Path2D(d.streams),
    borders: new Path2D(d.borders),
    cities: d.cities as Base["cities"],
  })),
);

/** The hills are a grey picture where 128 is flat; darker becomes shade and lighter becomes light. */
const loadRelief = once(async () => {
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
});

export function BibleMap(props: Props) {
  const { places, selected, onSelect, route, focus, ping, tip, layers, label, ref } = props;
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const side = useRef(0);
  const view = useRef<View>({ x: WIDTH / 2, y: HEIGHT / 2, k: 0.06 });
  /** Where the view is, or is flying to */
  const goal = useRef<View>(view.current);
  /** The reader moved the map since it was last placed. */
  const moved = useRef(false);
  const size = useRef({ w: 0, h: 0 });
  const base = useRef<Base | null>(null);
  const hills = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef(0);
  const flight = useRef(0);
  const painted = useRef<Painted>({ marks: [], names: [] });
  const hovered = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const { theme } = useTheme();

  const clamp = useCallback((v: View): View => {
    const { w, h } = size.current;
    const k = Math.max(Math.min(v.k, closest(v.x, v.y)), w / WIDTH, h / HEIGHT);
    const [halfW, halfH] = [w / 2 / k, h / 2 / k];
    return {
      k,
      x: Math.min(WIDTH - halfW, Math.max(halfW, v.x)),
      y: Math.min(HEIGHT - halfH, Math.max(halfH, v.y)),
    };
  }, []);

  /** Puts the ring on its spot and the label beside it, where it covers the least. */
  const placePing = useCallback((): Box | null => {
    const { w, h } = size.current;
    if (!ring.current || !ping) return null;
    const at = toScreen(view.current, w, h, [ping.lon, ping.lat]);
    const seen = at[0] > 0 && at[1] > 0 && at[0] < w && at[1] < h;
    ring.current.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    ring.current.style.visibility = seen ? "visible" : "hidden";
    const el = card.current;
    if (!el) return null;
    el.style.visibility = seen ? "visible" : "hidden";
    if (!seen) return null;
    const [tw, th, gap] = [el.offsetWidth, el.offsetHeight, 22];
    const x = within(at[0] - tw / 2, 8, w - tw - 8);
    const spots = [
      [x, at[1] - gap - th],
      [x, at[1] + gap],
      [at[0] + gap, at[1] - th / 2],
      [at[0] - gap - tw, at[1] - th / 2],
    ].map(([l, t]): Box => [l, t, l + tw, t + th]);
    const now = route?.at ?? -1;
    const stops = (route?.stops ?? []).map((s, i) => ({
      at: toScreen(view.current, w, h, [s.place.lon, s.place.lat]),
      weight: i === now ? 0 : i === now + 1 ? 5 : i === now - 1 ? 3 : 1,
    }));
    const next = stops[now + 1];
    // The way to the next stop should stay open too.
    if (now >= 0 && next)
      for (const t of [0.3, 0.55, 0.8])
        stops.push({ at: [at[0] + (next.at[0] - at[0]) * t, at[1] + (next.at[1] - at[1]) * t], weight: 1.5 });
    const controls: Box = [w - 296, 0, w, 60];
    const cost = spots.map((box, i) => {
      const out = Math.max(0, 6 - box[0], box[2] - w + 6) + Math.max(0, 6 - box[1], box[3] - h + 30);
      const over = stops.reduce(
        (sum, s) => sum + (overlaps(box, [s.at[0] - 9, s.at[1] - 9, s.at[0] + 9, s.at[1] + 9]) ? s.weight : 0),
        0,
      );
      return out * 0.6 + over + (overlaps(box, controls) ? 8 : 0) + i * 0.1 - (i === side.current ? 1 : 0);
    });
    side.current = cost.indexOf(Math.min(...cost));
    const [left, top] = spots[side.current];
    const seenAt = [within(left, 6, w - tw - 6), within(top, 6, h - th - 6)];
    const box: Box = [seenAt[0], seenAt[1], seenAt[0] + tw, seenAt[1] + th];
    el.style.transform = `translate(${Math.round(box[0])}px, ${Math.round(box[1])}px)`;
    return box;
  }, [ping, route]);

  const draw = useCallback(() => {
    frame.current = 0;
    const el = canvas.current;
    const { w, h } = size.current;
    if (!el || !base.current || !w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    painted.current = paint(el, {
      view: view.current,
      width: w,
      height: h,
      dpr,
      base: base.current,
      hills: hills.current,
      dark: theme === "dark",
      places,
      route,
      selected,
      hovered: hovered.current,
      layers,
      label: placePing(),
    });
  }, [places, selected, route, layers, theme, placePing]);

  const drawSoon = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  const latest = useRef(drawSoon);
  useEffect(() => {
    latest.current = drawSoon;
    // A frame that was asked for before this change would still draw the old state.
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    drawSoon();
  }, [drawSoon]);

  const move = useCallback(
    (next: View) => {
      cancelAnimationFrame(flight.current);
      goal.current = view.current = clamp(next);
      latest.current();
    },
    [clamp],
  );

  const flyTo = useCallback(
    (target: View) => {
      cancelAnimationFrame(flight.current);
      const from = view.current;
      const to = clamp(target);
      goal.current = to;
      const same = Math.abs(to.k / from.k - 1) < 1e-4 && Math.hypot(to.x - from.x, to.y - from.y) * to.k < 0.5;
      if (same || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        view.current = to;
        latest.current();
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, now - start) / 900);
        const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        const k = from.k * (to.k / from.k) ** e;
        // Move in step with the zoom, so the target slides in instead of racing past.
        const s = Math.abs(to.k / from.k - 1) < 1e-3 ? e : (1 / k - 1 / from.k) / (1 / to.k - 1 / from.k);
        view.current = { k, x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s };
        latest.current();
        if (t < 1) flight.current = requestAnimationFrame(step);
      };
      flight.current = requestAnimationFrame(step);
    },
    [clamp],
  );

  /** The view with all points of the focus in it and room around them */
  const fit = useCallback(
    (f: Focus): View => {
      const { w, h } = size.current;
      const xy = f.points.map((p) => project(p));
      const [x1, x2] = [Math.min(...xy.map((p) => p[0])), Math.max(...xy.map((p) => p[0]))];
      const [y1, y2] = [Math.min(...xy.map((p) => p[1])), Math.max(...xy.map((p) => p[1]))];
      const small = w < 640;
      const [side, top, bottom] = [small ? 34 : 130, small ? 60 : 95, small ? 40 : 80];
      const room = Math.min((w - 2 * side) / Math.max(x2 - x1, 1), (h - top - bottom) / Math.max(y2 - y1, 1));
      const k = clamp({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, k: Math.min(room, f.zoom ?? 0.9) }).k;
      return clamp({ k, x: (x1 + x2) / 2, y: (y1 + y2) / 2 + (bottom - top) / 2 / k });
    },
    [clamp],
  );

  /** The same view, or one moved just far enough to have the spot well inside it */
  const reach = useCallback(
    (v: View, spot?: { lon: number; lat: number } | null): View => {
      if (!spot) return v;
      const { w, h } = size.current;
      const [x, y] = toScreen(v, w, h, [spot.lon, spot.lat]);
      const inside = (left: number, top: number, bottom: number) =>
        [within(x, left, w - left), within(y, top, h - bottom)] as const;
      // The buttons lie over the upper right corner.
      const edge = inside(Math.min(44, w / 8), x > w - 300 ? 78 : 40, 36);
      if (edge[0] === x && edge[1] === y) return v;
      const to = inside(w * 0.28, h * 0.3, h * 0.25);
      return clamp({ ...v, x: v.x + (x - to[0]) / v.k, y: v.y + (y - to[1]) / v.k });
    },
    [clamp],
  );

  const placed = useRef<{ focus: Focus; ping: Props["ping"] } | null>(null);
  const aim = useRef({ focus, ping, fit, reach });
  useEffect(() => {
    aim.current = { focus, ping, fit, reach };
    if (!size.current.w) return;
    const was = placed.current;
    placed.current = { focus, ping };
    if (!was || was.focus !== focus) {
      moved.current = false;
      flyTo(reach(fit(focus), ping));
    } else if (was.ping !== ping) flyTo(reach(goal.current, ping));
  }, [focus, ping, fit, reach, flyTo]);

  useEffect(() => {
    const el = wrap.current!;
    const watch = new ResizeObserver(() => {
      size.current = { w: el.clientWidth, h: el.clientHeight };
      const a = aim.current;
      placed.current = { focus: a.focus, ping: a.ping };
      move(moved.current ? view.current : a.reach(a.fit(a.focus), a.ping));
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(flight.current);
      frame.current = 0;
    };
  }, [move]);

  useEffect(() => {
    if (ready || failed) return;
    Promise.all([loadBase(), document.fonts.ready]).then(
      ([b]) => {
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
      },
      () => setFailed(true),
    );
  }, [ready, failed]);

  const zoomAt = useCallback(
    (factor: number, px = size.current.w / 2, py = size.current.h / 2, smooth = false) => {
      const { w, h } = size.current;
      const v = smooth ? goal.current : view.current;
      const spot = { x: v.x + (px - w / 2) / v.k, y: v.y + (py - h / 2) / v.k };
      const k = Math.min(Math.max(v.k * factor, w / WIDTH, h / HEIGHT), closest(spot.x, spot.y));
      const next = { k, x: spot.x - (px - w / 2) / k, y: spot.y - (py - h / 2) / k };
      moved.current = true;
      if (smooth) flyTo(next);
      else move(next);
    },
    [flyTo, move],
  );
  /** Zooms in on the marked spot if there is one, so that it stays where it is. */
  const zoomStep = useCallback(
    (factor: number) => {
      const { w, h } = size.current;
      const at = aim.current.ping && toScreen(goal.current, w, h, [aim.current.ping.lon, aim.current.ping.lat]);
      const seen = at && at[0] > 0 && at[1] > 0 && at[0] < w && at[1] < h;
      zoomAt(factor, seen ? at[0] : undefined, seen ? at[1] : undefined, true);
    },
    [zoomAt],
  );
  useImperativeHandle(
    ref,
    () => ({
      zoomBy: zoomStep,
      overview: () => {
        moved.current = false;
        flyTo(aim.current.fit(aim.current.focus));
      },
    }),
    [zoomStep, flyTo],
  );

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
  /** Where the first finger or the button went down, and whether it has moved since */
  const start = useRef({ x: 0, y: 0 });
  const dragged = useRef(false);
  const touched = useRef(false);
  const tapped = useRef({ time: -1000, x: 0, y: 0 });
  const local = (e: React.PointerEvent | React.MouseEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  /** The mark or name at a point, with some room for a thumb */
  const hit = ({ x, y }: { x: number; y: number }, room: number) => {
    const near = painted.current.marks
      .map((m) => ({ id: m.id, off: Math.hypot(m.x - x, m.y - y) - m.r }))
      .filter((m) => m.off < room)
      .sort((a, b) => a.off - b.off)[0];
    if (near && near.off < 4) return near.id;
    const name = painted.current.names.find(({ box: b }) => x > b[0] && x < b[2] && y > b[1] && y < b[3]);
    return name?.id ?? near?.id ?? null;
  };
  const hover = (id: string | null) => {
    if (hovered.current === id) return;
    hovered.current = id;
    canvas.current!.style.cursor = id ? "pointer" : "";
    latest.current();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) {
      if (onSelect && e.pointerType === "mouse") hover(e.target === canvas.current ? hit(local(e), 6) : null);
      return;
    }
    const now = local(e);
    const others = [...fingers.current].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    fingers.current.set(e.pointerId, now);
    // A finger never holds quite still. The map waits until it means to move, so that a tap stays a tap.
    if (!dragged.current) {
      const far = Math.hypot(now.x - start.current.x, now.y - start.current.y);
      if (far > (touched.current ? 9 : 4)) dragged.current = true;
      else if (touched.current) return;
    }
    if (dragged.current) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    moved.current = true;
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
      className="bible-map serif"
      role="group"
      aria-label={label}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button || card.current?.contains(e.target as Node)) return;
        cancelAnimationFrame(flight.current);
        goal.current = view.current;
        touched.current = e.pointerType === "touch";
        // Two fingers are never a tap.
        dragged.current = fingers.current.size > 0;
        if (!dragged.current) start.current = local(e);
        fingers.current.set(e.pointerId, local(e));
      }}
      onPointerMove={onPointerMove}
      onPointerUp={lift}
      onPointerCancel={lift}
      onPointerLeave={(e) => {
        lift(e);
        hover(null);
      }}
      onClick={(e) => {
        if (dragged.current || e.target !== canvas.current) return;
        const at = local(e);
        if (touched.current) {
          // Safari has no double click for fingers.
          const last = tapped.current;
          const twice = e.timeStamp - last.time < 350 && Math.hypot(at.x - last.x, at.y - last.y) < 30;
          tapped.current = { time: twice ? -1000 : e.timeStamp, ...at };
          if (twice) return zoomAt(2, at.x, at.y, true);
        }
        const id = hit(at, touched.current ? 22 : 14);
        if (id) onSelect?.(id);
      }}
      onDoubleClick={(e) =>
        !touched.current && e.target === canvas.current && zoomAt(2, local(e).x, local(e).y, true)
      }
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const by = 80 / view.current.k;
        const v = view.current;
        const pan = (x: number, y: number) => () => {
          moved.current = true;
          move({ ...v, x: v.x + x * by, y: v.y + y * by });
        };
        const go: Record<string, () => void> = {
          ArrowLeft: pan(-1, 0),
          ArrowRight: pan(1, 0),
          ArrowUp: pan(0, -1),
          ArrowDown: pan(0, 1),
          "+": () => zoomStep(1.5),
          "=": () => zoomStep(1.5),
          "-": () => zoomStep(1 / 1.5),
        };
        if (go[e.key] && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          e.stopPropagation();
          go[e.key]();
        }
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {!ready && (
        <p className="dim absolute inset-0 grid place-items-center">
          {failed ? (
            <span>
              The map didn’t load.{" "}
              <button className="link" onClick={() => setFailed(false)}>
                Try again
              </button>
            </span>
          ) : (
            "Loading the map"
          )}
        </p>
      )}
      {ready && ping && (
        <>
          <span
            ref={ring}
            // A new ring for each spot starts its pulse afresh.
            key={`${ping.lon} ${ping.lat}`}
            className="map-ping"
            aria-hidden="true"
          />
          {tip && (
            <div ref={card} className="map-tip">
              {tip}
            </div>
          )}
        </>
      )}
    </div>
  );
}
