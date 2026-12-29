"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { MapPoint } from "@/app/api/analytics/verse-map/route";
import { BOOKS, GENRE_COLORS, type Genre } from "@/lib/data/books";
import { readHref, refLabel } from "@/lib/reference";
import { byTouch } from "@/lib/screen";
import { useJson } from "@/lib/use-json";

export type Spot = { book: string; chapter: number; verse: number };

const GENRES = Object.keys(GENRE_COLORS) as Genre[];
const NAMES: Record<Genre, string> = {
  Law: "Law",
  History: "History",
  Poetry: "Poetry",
  Wisdom: "Wisdom",
  Prophecy: "Prophets",
  Gospel: "Gospels",
  Epistle: "Letters",
  Apocalyptic: "Visions",
};
const EDGE = 1060;

const refOf = ([b, chapter, from, to]: MapPoint) => ({
  book: BOOKS[b].name,
  chapter,
  verse: from,
  end: to > from ? to : undefined,
});

/** Every headed passage as a dot, near the passages that say something alike. */
export function PassageMap({ found, active }: { found: Spot[]; active: Spot | null }) {
  const { data, failed, retry } = useJson<{ points: MapPoint[] }>("/api/analytics/verse-map?compact=1");
  const [near, setNear] = useState<MapPoint | null>(null);
  const [picked, setPicked] = useState<MapPoint | null>(null);
  const points = data?.points;

  // One path per kind of book: a line of no length with round ends is a dot.
  const dots = useMemo(
    () =>
      GENRES.map((g) => ({
        genre: g,
        d: (points ?? [])
          .filter((p) => BOOKS[p[0]].genre === g)
          .map((p) => `M${p[5]} ${p[6]}h0`)
          .join(""),
      })),
    [points],
  );
  const at = (s: Spot) =>
    points?.find((p) => BOOKS[p[0]].name === s.book && p[1] === s.chapter && s.verse >= p[2] && s.verse <= p[3]);
  const matches = useMemo(() => [...new Set(found.map(at).filter((p) => p !== undefined))], [found, points]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = active && at(active);
  const shown = near ?? picked;

  const nearest = (e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 2 * EDGE - EDGE;
    const y = ((e.clientY - box.top) / box.height) * 2 * EDGE - EDGE;
    let best: MapPoint | null = null;
    let least = (byTouch() ? 130 : 60) ** 2;
    for (const p of points ?? []) {
      const d = (p[5] - x) ** 2 + (p[6] - y) ** 2;
      if (d < least) {
        least = d;
        best = p;
      }
    }
    return best;
  };

  return (
    <figure>
      <svg
        viewBox={`${-EDGE} ${-EDGE} ${EDGE * 2} ${EDGE * 2}`}
        className="block aspect-square w-full cursor-crosshair border"
        role="img"
        aria-label={`Map of ${points?.length.toLocaleString("en-US") ?? ""} passages, with the ones found marked`}
        onPointerMove={(e) => e.pointerType === "mouse" && setNear(nearest(e))}
        onPointerLeave={() => setNear(null)}
        onClick={(e) => setPicked(nearest(e))}
      >
        <g fill="none" strokeLinecap="round" strokeWidth="13" opacity={matches.length ? 0.45 : 0.9}>
          {dots.map(({ genre, d }) => (
            <path key={genre} d={d} stroke={GENRE_COLORS[genre]} />
          ))}
        </g>
        {matches.map((p) => (
          <circle
            key={`${p[0]}-${p[1]}-${p[2]}`}
            cx={p[5]}
            cy={p[6]}
            r={p === now ? 34 : 20}
            fill="var(--red)"
            stroke="var(--paper)"
            strokeWidth="6"
          />
        ))}
        {shown && <circle cx={shown[5]} cy={shown[6]} r="26" fill="none" stroke="var(--ink)" strokeWidth="7" />}
      </svg>
      <figcaption className="small mt-2 min-h-[3rem]">
        {failed ? (
          <>
            The map didn’t load.{" "}
            <button className="link" onClick={retry}>
              Try again
            </button>
          </>
        ) : shown ? (
          <>
            {shown[4]},{" "}
            <Link href={readHref(refOf(shown))} className="link tap">
              {refLabel(refOf(shown))}
            </Link>
          </>
        ) : (
          <span className="dim">
            Each dot is a passage, and passages about the same thing sit close together. Pick a dot to see which it is.
          </span>
        )}
      </figcaption>
      <ul className="small dim mt-1 flex flex-wrap gap-x-4 gap-y-1">
        {GENRES.map((g) => (
          <li key={g} className="flex items-center gap-1.5">
            <svg width="9" height="9" aria-hidden="true">
              <rect width="9" height="9" fill={GENRE_COLORS[g]} />
            </svg>
            {NAMES[g]}
          </li>
        ))}
      </ul>
    </figure>
  );
}
