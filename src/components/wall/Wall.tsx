"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { BandId } from "@/lib/data/wall/types";
import type { WallData, WallItem } from "@/lib/data/wall/light";
import type { Period } from "@/lib/data/wall/periods";
import type { WallTexts } from "@/lib/data/wall/texts";
import { useJson } from "@/lib/use-json";
import { flow, riverLabels } from "./flow";
import { frameFor } from "./frame";
import { crowd, gaps, lanes, place, type Placed } from "./layout";
import { Overview } from "./Overview";
import { LinePopup, Popup } from "./Popup";
import { Sheet } from "./Sheet";
import { Tools, Zoom } from "./Tools";

/** On a smaller screen the chart keeps this height, and a finger moves it up and down as well. */
const LEAST = 410;
/** Pixels in a year at each zoom step. One more comes before them: all of the years in one window. */
const ZOOMS = [0.25, 0.75, 1.8, 5, 18, 45, 120];
const START = 18;

export type Show = { bible: boolean; church: boolean; science: boolean; people: boolean } & Record<
  Exclude<BandId, "bible" | "church">,
  boolean
>;

const yearsIn = (year: number) => (year < 0 ? year : year - 1) + 4004;
/** Years from the left end → the calendar year, with no year 0 */
export const yearOf = (at: number) => {
  const y = Math.floor(at) - 4004;
  return y < 0 ? y : y + 1;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isUp = (e: WallItem) => e.band === "bible" || e.band === "church" || (e.science && e.year > 1400);

export function Wall({ data, periods, jumps }: { data: WallData; periods: Period[]; jumps: ReadonlyArray<readonly [string, number]> }) {
  const view = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 1440, h: 700 });
  /** Pixels in a year, or 0 for the whole chart in the window */
  const [level, setLevel] = useState(START);
  const [show, setShow] = useState<Show>(
    () =>
      ({
        bible: true,
        church: true,
        science: true,
        people: true,
        ...Object.fromEntries(data.rivers.map((r) => [r.band, true])),
      }) as Show,
  );
  const [open, setOpen] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [touch, setTouch] = useState(false);
  /** The texts come once the chart is up. */
  const [settled, setSettled] = useState(false);
  const { data: texts, failed, retry } = useJson<WallTexts>(settled ? "/timeline/events.json" : null);
  const [left, setLeft] = useState(0);

  const phone = size.w < 700;
  const { last } = data;
  // Room for the names beside the lines
  const pad = phone ? 62 : 86;
  const all = (size.w - pad - 12) / last;
  const steps = useMemo(() => [all, ...ZOOMS.filter((z) => z > all * 1.8)], [all]);
  const zoom = level ? Math.max(0, steps.indexOf(level)) : 0;
  const ppy = steps[zoom];
  const tall = Math.max(size.h, LEAST);
  const small = phone || size.h < 440;
  const frame = useMemo(() => frameFor(tall, small, show, ppy), [tall, small, show, ppy]);
  const end = !zoom ? 12 : frame.crowd ? (phone ? 60 : 150) : phone ? 260 : 640;
  const width = pad + last * ppy + end;
  const px = useCallback((at: number) => pad + at * ppy, [pad, ppy]);

  const { bars } = useMemo(() => {
    const spans = data.lines.map((l) => ({ id: l.id, name: l.name, from: l.from, to: l.to, group: KIND_ORDER.indexOf(l.kind) }));
    return lanes(spans, { ppy, base: frame.lanes, most: frame.lanes + frame.deep, size: frame.letter, right: last * ppy + end });
  }, [data.lines, last, ppy, end, frame.lanes, frame.deep, frame.letter]);

  const cards = useMemo(() => {
    const shown = data.items.filter(
      (e) => show[e.band] || (e.science && show.science && e.band !== "bible" && e.band !== "church"),
    ).filter((e) => !e.science || show.science || e.band === "bible");
    const [above, below] = [shown.filter(isUp), shown.filter((e) => !isUp(e))];
    if (frame.crowd) {
      const o = { ppy, unit: frame.unit, start: pad, right: width, names: !phone || ppy > 0.5 };
      return { up: crowd(above, { ...o, rows: frame.up }), down: crowd(below, { ...o, rows: frame.down }) };
    }
    // Where many lives overlap, the lanes take the top row of pictures.
    const busy = data.lines.flatMap((l) => {
      const bar = bars.get(l.id);
      return bar && bar.lane >= frame.lanes ? [[px(l.from), px(l.to) + (bar.beside ? bar.name + 6 : 0)]] : [];
    });
    const room = busy.length
      ? (l: number, r: number) => (busy.some(([a, b]) => r > a && l < b) ? frame.up - 1 : frame.up)
      : undefined;
    const o = { ppy, start: pad, narrow: phone };
    return { up: place(above, { ...o, rows: frame.up, room }), down: place(below, { ...o, rows: frame.down }) };
  }, [data, show, ppy, pad, phone, frame, bars, px, width]);

  const items = useMemo(() => new Map(data.items.map((e) => [e.id, e])), [data.items]);
  const empty = useMemo(() => {
    const at = (id: string) => items.get(id)!.at;
    if (frame.crowd) return { up: [], down: [] };
    return { up: gaps(cards.up, ppy, at), down: gaps(cards.down, ppy, at) };
  }, [cards, items, ppy, frame.crowd]);

  const order = useMemo(() => data.rivers.map((r) => r.band).filter((b) => show[b as keyof Show]), [data.rivers, show]);
  const rivers = useMemo(() => flow(data.powers, order, frame.rivers, yearsIn, last), [data.powers, order, frame.rivers, last]);
  const names = useMemo(() => riverLabels(rivers, ppy, ppy < 3 ? 420 : 760, ppy < 1 ? 8 : 10), [rivers, ppy]);

  /* Moving about */

  const goal = useRef<number | null>(null);
  const raf = useRef(0);
  const centre = useRef<number | null>(null);

  const stop = () => {
    goal.current = null;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  };
  const glide = useCallback((to: number) => {
    const el = view.current;
    if (!el) return;
    const most = el.scrollWidth - el.clientWidth;
    goal.current = Math.max(0, Math.min(most, to));
    if (calm()) {
      el.scrollLeft = goal.current;
      return stop();
    }
    if (raf.current) return;
    let at = el.scrollLeft;
    let then = performance.now();
    const step = (now: number) => {
      if (goal.current === null) return;
      const k = 1 - Math.exp(-Math.min(50, now - then) / 95);
      then = now;
      at += (goal.current - at) * k;
      if (Math.abs(goal.current - at) < 0.6) {
        el.scrollLeft = goal.current;
        return stop();
      }
      el.scrollLeft = at;
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  /** Go far: land close by, then glide the rest. */
  const travel = useCallback(
    (to: number) => {
      const el = view.current;
      if (!el) return;
      stop();
      const far = to - el.scrollLeft;
      const near = el.clientWidth * 0.9;
      if (Math.abs(far) > near) el.scrollLeft = to - Math.sign(far) * near;
      glide(to);
    },
    [glide],
  );
  const showYear = useCallback(
    (at: number, share = 0.12) => {
      if (zoom) return travel(at <= 0 ? 0 : px(at) - size.w * share);
      // All of it is in the window already, so come closer.
      centre.current = at <= 0 ? 0 : pad + at * START - size.w * share;
      setLevel(START);
    },
    [travel, px, pad, zoom, size.w],
  );

  const zoomTo = useCallback(
    (next: number, clientX?: number) => {
      const el = view.current;
      const z = Math.max(0, Math.min(steps.length - 1, next));
      if (!el || z === zoom) return;
      stop();
      const offset = clientX === undefined ? el.clientWidth / 2 : clientX - el.getBoundingClientRect().left;
      const at = (el.scrollLeft + offset - pad) / ppy;
      centre.current = pad + at * steps[z] - offset;
      setLevel(z ? steps[z] : 0);
    },
    [zoom, pad, ppy, steps],
  );
  useLayoutEffect(() => {
    if (centre.current === null || !view.current) return;
    view.current.scrollLeft = centre.current;
    setLeft(view.current.scrollLeft);
    centre.current = null;
  }, [level]);

  useLayoutEffect(() => {
    const el = view.current!;
    const measure = () => {
      const box = { w: el.clientWidth, h: el.clientHeight };
      setSize((s) => (s.w === box.w && s.h === box.h ? s : box));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const el = view.current!;
    let turned = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        turned += e.deltaY;
        if (Math.abs(turned) > 40) {
          zoomTo(zoom + (turned < 0 ? 1 : -1), e.clientX);
          turned = 0;
        }
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return stop();
      e.preventDefault();
      const by = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? el.clientWidth : 1);
      if (Math.abs(by) < 40) {
        // A trackpad is smooth already.
        stop();
        el.scrollLeft += by * 1.4;
      } else glide((goal.current ?? el.scrollLeft) + by * 2.2);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [glide, zoomTo, zoom]);

  // Two fingers: one zoom step for each time they are half as far apart again, around the point between them
  const pinch = useRef(0);
  useEffect(() => {
    const el = view.current!;
    const apart = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      pinch.current = apart(e);
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinch.current) return;
      e.preventDefault();
      const by = apart(e) / pinch.current;
      if (by < 1.5 && by > 1 / 1.5) return;
      pinch.current = apart(e);
      zoomTo(zoom + (by > 1 ? 1 : -1), (e.touches[0].clientX + e.touches[1].clientX) / 2);
    };
    const end = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch.current = 0;
    };
    el.addEventListener("touchstart", start, { passive: false });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [zoomTo, zoom]);

  // Drag with a mouse. A finger scrolls sideways by itself; here it also moves through time when it goes up or down.
  type Drag = { finger: boolean; x: number; y: number; from: number; top: number; moved: boolean; v: number; last: number; t: number };
  const drag = useRef<Drag | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    const finger = e.pointerType !== "mouse";
    stop();
    drag.current = null;
    if (finger ? !e.isPrimary || tall > size.h : e.button !== 0) return;
    const { scrollLeft: from, scrollTop: top } = view.current!;
    drag.current = { finger, x: e.clientX, y: e.clientY, from, top, moved: false, v: 0, last: 0, t: performance.now() };
  };
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || pinch.current) return;
      const by = d.finger ? (d.y - e.clientY) * 1.6 : d.x - e.clientX;
      if (!d.moved && Math.abs(by) < (d.finger ? 14 : 5)) return;
      d.moved = true;
      if (!d.finger) document.body.classList.add("wall-dragging");
      const now = performance.now();
      d.v = 0.7 * d.v + (0.3 * (by - d.last)) / Math.max(1, now - d.t);
      d.last = by;
      d.t = now;
      view.current!.scrollLeft = d.from + by;
      if (!d.finger) view.current!.scrollTop = d.top + d.y - e.clientY;
    };
    const up = (e: PointerEvent) => {
      const d = drag.current;
      drag.current = null;
      document.body.classList.remove("wall-dragging");
      // The browser took the finger over and scrolls by itself.
      if (d?.finger && e.type === "pointercancel") return;
      if (d?.moved) {
        if (Math.abs(d.v) > 0.15 && performance.now() - d.t < 60) glide(view.current!.scrollLeft + Math.max(-2.5, Math.min(2.5, d.v)) * 260);
        // The click that ends a drag is not a click on a picture.
        const eat = (ev: MouseEvent) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        window.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", eat, true), 0);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.classList.remove("wall-dragging");
    };
  }, [glide]);

  /* What is drawn: the window and most of a screen on each side */

  const strip = useRef<{ move: (left: number) => void }>(null);
  const beside = useRef<{ move: (left: number) => void }>(null);
  useEffect(() => {
    const el = view.current!;
    let waiting = 0;
    const seen = () => {
      waiting = 0;
      strip.current?.move(el.scrollLeft);
      beside.current?.move(el.scrollLeft);
      setLeft((was) => (Math.abs(el.scrollLeft - was) > 320 ? el.scrollLeft : was));
      if (el.scrollLeft > 240) {
        setHint(false);
        try {
          localStorage.setItem("wall-hint", "seen");
        } catch {}
      }
    };
    const onScroll = () => {
      if (!waiting) waiting = requestAnimationFrame(seen);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    seen();
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(waiting);
    };
  }, [width]);

  /* The address keeps the event, or the year at the left edge */

  const sheetFocus = useRef<string | null>(null);
  const show1 = useCallback((id: string | null) => {
    setOpen(id);
    history.replaceState(null, "", id ? `#e=${id}` : location.pathname);
  }, []);
  const close = useCallback(() => {
    sheetFocus.current = open;
    show1(null);
  }, [open, show1]);

  const cardOf = useMemo(() => new Map([...cards.up, ...cards.down].map((c) => [c.id, c])), [cards]);
  const bringIn = useCallback(
    (c: Placed | undefined, id: string) => {
      const el = view.current;
      const e = items.get(id);
      if (!el || !e) return;
      const [a, b] = c ? [Math.min(c.left, c.x), c.left + c.width] : [px(e.at), px(e.at)];
      if (a < el.scrollLeft + 24 || b > el.scrollLeft + el.clientWidth - 24) travel((a + b - el.clientWidth) / 2);
    },
    [items, px, travel],
  );

  const ready = useRef(false);
  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      const id = h.startsWith("e=") ? h.slice(2) : h.startsWith("covenant-") ? COVENANT[h.slice(9)] : h;
      if (id && items.has(id)) {
        setOpen(id);
        bringIn(cardOf.get(id), id);
      } else if (id && data.lines.some((l) => l.id === id)) {
        setOpen(id);
        showYear(data.lines.find((l) => l.id === id)!.from);
      } else if (/^y=-?\d+$/.test(h)) showYear(yearsIn(Number(h.slice(2))));
    };
    // The first time only once the size is known
    if (!ready.current && size.h !== view.current!.clientHeight) return;
    if (!ready.current) {
      ready.current = true;
      read();
    }
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [items, data.lines, cardOf, bringIn, showYear, size.h]);

  useEffect(() => {
    let known = false;
    try {
      known = localStorage.getItem("wall-hint") === "seen";
    } catch {}
    setHint(!known);
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    const t = setTimeout(() => setSettled(true), 500);
    return () => clearTimeout(t);
  }, []);

  const step = (by: number) => {
    const i = data.items.findIndex((e) => e.id === open);
    const e = data.items[i + by];
    if (!e) return;
    show1(e.id);
    bringIn(cardOf.get(e.id), e.id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const el = view.current!;
    const from = goal.current ?? el.scrollLeft;
    const page = el.clientWidth * 0.85;
    const to: Record<string, number> = {
      ArrowRight: from + 220,
      ArrowLeft: from - 220,
      ArrowDown: from + 220,
      ArrowUp: from - 220,
      PageDown: from + page,
      PageUp: from - page,
    };
    if (e.key in to) glide(to[e.key]);
    else if (e.key === "Home") travel(0);
    else if (e.key === "End") travel(el.scrollWidth);
    else if (e.key === "+" || e.key === "=") zoomTo(zoom + 1);
    else if (e.key === "-") zoomTo(zoom - 1);
    else return;
    e.preventDefault();
  };

  const waiting = failed ? (
    <>
      The text didn’t load.{" "}
      <button className="link" onClick={retry}>
        Try again
      </button>
    </>
  ) : (
    "Loading the text."
  );

  const from = Math.max(0, left - Math.max(700, Math.min(1100, size.w)));
  const to = left + size.w + Math.max(1000, Math.min(1300, size.w * 1.2));

  return (
    <div className="wall" data-phone={phone || undefined}>
      <Tools
        items={data.items}
        jumps={jumps}
        rivers={data.rivers}
        show={show}
        setShow={setShow}
        last={last}
        goYear={(y) => (yearsIn(y) >= last - 1 && zoom ? travel(1e9) : showYear(yearsIn(y)))}
        goEvent={(id) => {
          show1(id);
          bringIn(cardOf.get(id), id);
        }}
      />
      <h1 className="sr-only">Timeline: the Bible and the world, side by side</h1>
      <div className="wall-body">
        <div
          ref={view}
          className="wall-view"
          data-tall={tall > size.h || undefined}
          tabIndex={0}
          role="group"
          aria-label="Timeline from 4004 BC to today. Arrow keys move through time."
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && zoomTo(zoom + 1, e.clientX)}
          onDragStart={(e) => e.preventDefault()}
        >
          <Sheet
            data={data}
            periods={periods}
            items={items}
            frame={frame}
            cards={cards}
            empty={empty}
            bars={bars}
            beside={beside}
            view={size.w}
            rivers={rivers}
            names={names}
            show={show}
            from={from}
            to={to}
            width={width}
            pad={pad}
            ppy={ppy}
            phone={small}
            open={open}
            focus={sheetFocus}
            onOpen={show1}
          />
        </div>
        {hint && (
          <p className="wall-hint" role="status">
            {touch ? "Swipe to travel through time" : "Scroll to travel through time"}
            <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden="true">
              <path d="M0 5h32M28 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </p>
        )}
        <p className="wall-print">
          This chart is too long for paper. The list of all events prints well: scripturestack.j4den.com/timeline/list
        </p>
      </div>
      <Overview ref={strip} data={data} periods={periods} pad={pad} ppy={ppy} width={width} view={size.w} go={(x, smooth) => (smooth ? travel(x) : (stop(), (view.current!.scrollLeft = x)))} step={(by) => glide((goal.current ?? view.current!.scrollLeft) + by)}>
        <Zoom zoom={zoom} last={steps.length - 1} zoomTo={zoomTo} />
      </Overview>
      {open && items.has(open) && (
        <Popup
          id={open}
          data={data}
          items={items}
          texts={texts}
          waiting={waiting}
          close={close}
          step={step}
          go={(id) => {
            show1(id);
            bringIn(cardOf.get(id), id);
          }}
        />
      )}
      {open && data.lines.some((l) => l.id === open) && (
        <LinePopup id={open} data={data} texts={texts} waiting={waiting} close={close} go={show1} />
      )}
    </div>
  );
}

const COVENANT: Record<string, string> = {
  noahic: "rainbow",
  abrahamic: "abraham-covenant",
  mosaic: "sinai",
  davidic: "davidic-covenant",
  new: "last-supper",
};
const KIND_ORDER = ["patriarch", "leader", "judah", "israel", "prophet", "ruler", "church", "book"];
