"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHAPTERS, FIRST_CHAPTER } from "@/lib/chapters";
import { BOOKS, GENRE_COLORS } from "@/lib/data/books";
import type { Arcs } from "@/lib/wall";
import { chapterLabel } from "./pick";
import { type Colors, drawLit, type Lit, type Look } from "./draw";
import type { Painter } from "./painter";
import type { View } from "./WallChart";

const HEIGHT = 40;

/** The whole wall in one strip, with a frame around the part that is on screen. */
export function Overview({
  arcs,
  painter,
  colors,
  lit,
  look,
  view,
  chosen,
  onMove,
}: {
  arcs: Arcs;
  painter: Painter;
  colors: Colors;
  lit: Lit | null;
  look: Omit<Look, "unit" | "height">;
  view: View;
  chosen: { from: number; to: number } | null;
  /** the chapter that should be in the middle */
  onMove: (chapter: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const grab = useRef<number | null>(null);

  useLayoutEffect(() => {
    const measure = () => setWidth(box.current!.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    let current = true;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    painter.paint("strip", 0, width, scale, { ...look, unit: width / CHAPTERS, height: HEIGHT }).then((picture) => {
      const el = canvas.current;
      if (!picture) return;
      if (!current || !el) return picture.close();
      el.width = picture.width;
      el.height = picture.height;
      el.getContext("bitmaprenderer")!.transferFromImageBitmap(picture);
    });
    return () => {
      current = false;
    };
  }, [painter, look, width]);

  useEffect(() => {
    const el = over.current;
    if (!el || !width) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(width * scale);
    el.height = HEIGHT * scale;
    const ctx = el.getContext("2d")!;
    ctx.scale(scale, scale);
    if (lit) drawLit(ctx, arcs, lit, width / CHAPTERS, HEIGHT, colors, 0, width);
  }, [arcs, lit, colors, width]);

  const middle = (view.from + view.to) / 2;
  const span = view.to - view.from;
  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * CHAPTERS;
  };
  const percent = (chapter: number) => `${(chapter / CHAPTERS) * 100}%`;
  const last = Math.min(CHAPTERS - 1, Math.max(0, Math.ceil(view.to) - 1));
  const first = Math.min(CHAPTERS - 1, Math.max(0, Math.floor(view.from)));

  return (
    <div
      ref={box}
      className="wall-overview"
      role="scrollbar"
      tabIndex={0}
      aria-label="Where you are in the Bible"
      aria-controls="wall-chapters"
      aria-orientation="horizontal"
      aria-valuemin={1}
      aria-valuemax={CHAPTERS}
      aria-valuenow={Math.min(CHAPTERS, Math.max(1, Math.round(middle)))}
      aria-valuetext={`${chapterLabel(first)} to ${chapterLabel(last)}`}
      onPointerDown={(e) => {
        const c = at(e);
        // On the frame it is dragged from where it was taken. Beside it, it jumps there.
        grab.current = c >= view.from && c <= view.to ? middle - c : 0;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (!grab.current) onMove(c);
      }}
      onPointerMove={(e) => grab.current !== null && onMove(at(e) + grab.current)}
      onPointerUp={() => (grab.current = null)}
      onPointerCancel={() => (grab.current = null)}
      onKeyDown={(e) => {
        const to =
          e.key === "ArrowRight"
            ? middle + span * 0.2
            : e.key === "ArrowLeft"
              ? middle - span * 0.2
              : e.key === "PageDown"
                ? middle + span * 0.9
                : e.key === "PageUp"
                  ? middle - span * 0.9
                  : e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? CHAPTERS
                      : null;
        if (to === null) return;
        e.preventDefault();
        onMove(to);
      }}
    >
      <canvas ref={canvas} data-quiet={!!lit || undefined} style={{ height: HEIGHT }} aria-hidden="true" />
      <canvas ref={over} className="wall-overview-lit" style={{ height: HEIGHT }} aria-hidden="true" />
      <div className="wall-overview-books" aria-hidden="true">
        {BOOKS.map((b, i) => (
          <span
            key={b.name}
            style={{ left: percent(FIRST_CHAPTER[i]), width: percent(b.chapters), background: GENRE_COLORS[b.genre] }}
          />
        ))}
      </div>
      {chosen && (
        <span
          className="wall-overview-chosen"
          style={{ left: percent(chosen.from), width: `max(3px, ${percent(chosen.to - chosen.from + 1)})` }}
        />
      )}
      <span className="wall-overview-view" style={{ left: percent(view.from), width: percent(span) }} />
    </div>
  );
}
