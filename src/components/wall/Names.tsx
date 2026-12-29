"use client";

import { type Ref, useImperativeHandle, useLayoutEffect, useRef } from "react";
import type { WallData } from "@/lib/data/wall/light";
import { type Flow, valueAt } from "./flow";
import type { Frame } from "./frame";
import type { Show } from "./Wall";

/** Christ's death and what follows: from here on the pictures above the years are mostly of the church. */
const CHURCH = 4035;

type Props = {
  ref: Ref<{ move: (left: number) => void }>;
  regions: WallData["rivers"];
  rivers: Flow;
  frame: Frame;
  show: Show;
  pad: number;
  ppy: number;
  phone: boolean;
  /** Years in view at once */
  span: number;
};

/** What each line is, right beside it. The names stay at the left edge and go up and down with their lines. */
export function Names({ ref, regions, rivers, frame, show, pad, ppy, phone, span }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const at = useRef(0);
  const gap = phone ? 10.5 : 14;

  const move = (left: number) => {
    at.current = left;
    // The year at the right end of the names, where the lines come out from under them
    const t = Math.max(0, left / ppy);
    const lines = rivers.rivers.map((r, i) => ({ i, y: (valueAt(r.top, t) + valueAt(r.bottom, t)) / 2, wide: valueAt(r.bottom, t) - valueAt(r.top, t) }));
    // On a low screen not all of the names have room. The thinnest lines go without.
    const named = lines
      .slice()
      .sort((a, b) => b.wide - a.wide || a.i - b.i)
      .slice(0, Math.max(1, Math.floor((rivers.height + 6) / gap)))
      .sort((a, b) => a.i - b.i);
    const y = named.map((l) => l.y);
    // Where the lines run close together the names keep their distance.
    for (let turn = 0; turn < 40; turn++) {
      for (let i = 1; i < y.length; i++) {
        const miss = gap - (y[i] - y[i - 1]);
        if (miss > 0.05) (y[i - 1] -= miss / 2), (y[i] += miss / 2);
      }
      if (y.length) (y[0] = Math.max(y[0], gap / 2 - 1)), (y[y.length - 1] = Math.min(y[y.length - 1], rivers.height - gap / 2 + 1));
    }
    box.current?.querySelectorAll<HTMLElement>("[data-river]").forEach((el, i) => {
      const k = named.findIndex((l) => l.i === i);
      el.hidden = k < 0;
      if (k >= 0) el.style.transform = `translateY(${Math.round((frame.y.rivers + y[k]) * 2) / 2}px) translateY(-50%)`;
    });
    const bible = box.current?.querySelector<HTMLElement>("[data-up=bible]");
    const church = box.current?.querySelector<HTMLElement>("[data-up=church]");
    const both = t < CHURCH && t + span > CHURCH + 200 && span > 1200;
    // Among the crowded pictures these two only have room in front of the first year.
    const room = !frame.crowd || left < 30;
    if (bible) bible.hidden = t >= CHURCH || !room;
    if (church) church.hidden = (t < CHURCH && !both) || !room;
    if (bible) bible.style.transform = `translateY(${frame.y.ruler - (both && church ? gap * 2 : gap) - 3}px)`;
    if (church) church.style.transform = `translateY(${frame.y.ruler - gap - 3}px)`;
    // An empire's name does not run under them.
    box.current?.parentElement?.querySelectorAll<HTMLElement>(".wall-river-name").forEach((el) => {
      el.style.visibility = Number(el.dataset.from) < left + pad - 8 && Number(el.dataset.to) > left ? "hidden" : "";
    });
  };
  useImperativeHandle(ref, () => ({ move }));
  useLayoutEffect(() => move(at.current));

  const short = (name: string) => name.replace(/^The /, "");
  return (
    <div ref={box} className="wall-names">
      {show.bible && (
        <span data-up="bible" data-band="bible">
          Bible
        </span>
      )}
      {show.church && (
        <span data-up="church" data-band="church">
          Church
        </span>
      )}
      {rivers.rivers.map((r) => (
        <span key={r.band} data-river data-band={r.band}>
          {short(regions.find((g) => g.band === r.band)!.name)}
        </span>
      ))}
    </div>
  );
}
