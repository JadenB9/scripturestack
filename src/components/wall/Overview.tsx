"use client";

import { type ReactNode, type Ref, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import type { WallData } from "@/lib/data/wall/light";
import type { Period } from "@/lib/data/wall/periods";

const yearsIn = (year: number) => (year < 0 ? year : year - 1) + 4004;
const text = (at: number) => {
  const y = Math.floor(at) - 4004;
  return y < 0 ? `${-y} BC` : y + 1 < 1000 ? `AD ${y + 1}` : String(y + 1);
};
const MARKS: ReadonlyArray<readonly [string, number]> = [
  ["4000 BC", -4000],
  ["3000 BC", -3000],
  ["2000 BC", -2000],
  ["1000 BC", -1000],
  ["AD 1", 1],
  ["1000", 1000],
  ["2000", 2000],
];

type Props = {
  ref: Ref<{ move: (left: number) => void }>;
  data: WallData;
  periods: Period[];
  pad: number;
  ppy: number;
  width: number;
  view: number;
  go: (x: number, smooth: boolean) => void;
  step: (by: number) => void;
  children?: ReactNode;
};

/** All of the years in one strip, with a frame around the part in view. */
export function Overview({ ref, data, pad, ppy, width, view, go, step, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const says = useRef<HTMLOutputElement>(null);
  const at = useRef(0);
  const { last } = data;

  const move = (left: number) => {
    at.current = left;
    const a = Math.max(0, (left - pad) / ppy);
    const b = Math.min(last, Math.max(0, (left + view - pad) / ppy));
    if (win.current) {
      win.current.style.left = `${(a / last) * 100}%`;
      win.current.style.width = `${(Math.max(0, b - a) / last) * 100}%`;
    }
    const span = `${text(a)} to ${text(Math.min(last - 0.01, b))}`;
    if (says.current) says.current.textContent = span;
    box.current?.setAttribute("aria-valuenow", String(Math.round(a)));
    box.current?.setAttribute("aria-valuetext", span);
  };
  useImperativeHandle(ref, () => ({ move }));
  useEffect(() => move(at.current));

  const marks = useMemo(() => {
    const line = (up: boolean) =>
      data.items
        .filter((e) => (e.band === "bible" || e.band === "church") === up)
        .map((e) => `M${((e.at / last) * 1000).toFixed(1)} ${up ? 15 : 17}v${(up ? -1 : 1) * (3 + e.rank * 3)}`)
        .join("");
    return [line(true), line(false)];
  }, [data.items, last]);

  const toX = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    return pad + ((clientX - r.left) / r.width) * last * ppy - view / 2;
  };
  const drag = useRef(false);
  return (
    <div className="wall-over no-print">
      <output ref={says} className="wall-says" aria-hidden="true" />
      <div
        ref={box}
        className="wall-strip"
        role="slider"
        tabIndex={0}
        aria-label="Place in time"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={0}
        onPointerDown={(e) => {
          if (e.button) return;
          drag.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          go(toX(e.clientX), false);
        }}
        onPointerMove={(e) => drag.current && go(toX(e.clientX), false)}
        onPointerUp={() => (drag.current = false)}
        onPointerCancel={() => (drag.current = false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") step(view * 0.4);
          else if (e.key === "ArrowLeft" || e.key === "ArrowDown") step(-view * 0.4);
          else if (e.key === "PageUp") step(view * 3);
          else if (e.key === "PageDown") step(-view * 3);
          else if (e.key === "Home") go(0, true);
          else if (e.key === "End") go(width, true);
          else return;
          e.preventDefault();
        }}
      >
        <svg viewBox="0 0 1000 32" preserveAspectRatio="none" aria-hidden="true">
          <path className="up" d={marks[0]} />
          <path className="down" d={marks[1]} />
          <path className="mid" d="M0 16h1000" />
        </svg>
        {MARKS.map(([name, y]) => (
          <span key={y} style={{ left: `${(yearsIn(y) / last) * 100}%` }}>
            {name}
          </span>
        ))}
        <div ref={win} className="wall-win" />
      </div>
      {children}
    </div>
  );
}
