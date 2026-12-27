"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { type Feast, type FeastType, HEBREW_MONTHS } from "@/lib/data/hebrew-calendar";
import { hebrewDate, nextDate } from "@/lib/hebrew-date";
import { parseReference, readHref, refLabel } from "@/lib/reference";

const SIZE = 520;
const C = SIZE / 2;
const MONTH = 360 / 12;

const TYPES: Partial<Record<FeastType, string>> = {
  pilgrimage: "Pilgrimage feast, kept in Jerusalem",
  feast: "Feast",
  fast: "Fast",
};

/** The months of the Gezer calendar, set beside the months they roughly match. */
const FARMING: Array<[from: number, months: number, what: string]> = [
  [1, 1, "barley"],
  [2, 1, "barley, wheat"],
  [3, 1, "wheat"],
  [4, 2, "tending the vines"],
  [6, 1, "summer fruit"],
  [7, 2, "olives gathered"],
  [9, 2, "sowing"],
  [11, 2, "late sowing"],
];

const at = (degrees: number, radius: number) => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [
    Math.round((C + radius * Math.cos(a)) * 100) / 100,
    Math.round((C + radius * Math.sin(a)) * 100) / 100,
  ] as const;
};
const dayAngle = (month: number, day: number) => (month - 1 + (day - 0.5) / 30) * MONTH;

/** An arc for text to sit on, turned round in the lower half so it is never upside down. */
function textArc(from: number, to: number, radius: number) {
  const mid = ((from + to) / 2) % 360;
  const under = mid > 90 && mid < 270;
  const [a, b] = under ? [to, from] : [from, to];
  const r = under ? radius + 9 : radius;
  const [x1, y1] = at(a, r);
  const [x2, y2] = at(b, r);
  return `M${x1} ${y1}A${r} ${r} 0 0 ${under ? 0 : 1} ${x2} ${y2}`;
}

function sector(from: number, to: number, inner: number, outer: number) {
  const [x1, y1] = at(from, outer);
  const [x2, y2] = at(to, outer);
  const [x3, y3] = at(to, inner);
  const [x4, y4] = at(from, inner);
  return `M${x1} ${y1}A${outer} ${outer} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${inner} ${inner} 0 0 0 ${x4} ${y4}Z`;
}

export function HebrewYear() {
  const [now, setNow] = useState<Date | null>(null);
  const [month, setMonth] = useState(1);

  useEffect(() => {
    const date = new Date();
    setNow(date);
    setMonth(hebrewDate(date).month || 12);
  }, []);

  const today = now && hebrewDate(now);
  const picked = HEBREW_MONTHS[month - 1];
  const feasts = useMemo(
    () =>
      HEBREW_MONTHS.flatMap((m) =>
        m.feasts.map((feast) => ({ feast, month: m, date: now && nextDate(feast, m.index, now) })),
      ).sort((a, b) => (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity)),
    [now],
  );

  return (
    <>
      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_24rem]">
        <figure>
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="mx-auto block w-full max-w-[560px]"
            role="group"
            aria-label="The Hebrew year as a wheel. Nisan, the first month, starts at the top."
          >
            <defs>
              {HEBREW_MONTHS.map((m) => (
                <path key={m.index} id={`m${m.index}`} d={textArc((m.index - 1) * MONTH, m.index * MONTH, 229)} />
              ))}
              {FARMING.map(([from, n]) => (
                <path key={from} id={`f${from}`} d={textArc((from - 1) * MONTH, (from - 1 + n) * MONTH, 133)} />
              ))}
            </defs>
            {HEBREW_MONTHS.map((m) => {
              const on = m.index === month;
              return (
                <g
                  key={m.index}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`${m.name}, ${m.gregorian}`}
                  onClick={() => setMonth(m.index)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setMonth(m.index))}
                  className="wheel-month"
                >
                  <path d={sector((m.index - 1) * MONTH, m.index * MONTH, 155, 255)} />
                  <text className="serif" fontSize="16">
                    <textPath href={`#m${m.index}`} startOffset="50%" textAnchor="middle">
                      {m.name.split(" (")[0]}
                    </textPath>
                  </text>
                </g>
              );
            })}
            <g fill="none" stroke="var(--rule-2)">
              <circle cx={C} cy={C} r="155" stroke="var(--ink)" />
              <circle cx={C} cy={C} r="115" />
              {FARMING.map(([from]) => {
                const [x1, y1] = at((from - 1) * MONTH, 115);
                const [x2, y2] = at((from - 1) * MONTH, 155);
                return <path key={from} d={`M${x1} ${y1}L${x2} ${y2}`} />;
              })}
            </g>
            {FARMING.map(([from, , what]) => (
              <text key={from} fontSize="12.5" fill="var(--ink-2)">
                <textPath href={`#f${from}`} startOffset="50%" textAnchor="middle">
                  {what}
                </textPath>
              </text>
            ))}
            {HEBREW_MONTHS.flatMap((m) =>
              m.feasts.map((f) => {
                const [x, y] = at(dayAngle(m.index, f.starts ?? 17), f.id === "firstfruits" ? 172 : 190);
                return <Mark key={f.id} type={f.type} x={x} y={y} />;
              }),
            )}
            {today && (
              <path
                d={(() => {
                  const [x1, y1] = at(dayAngle(today.month || 12, today.day), 60);
                  const [x2, y2] = at(dayAngle(today.month || 12, today.day), 215);
                  return `M${x1} ${y1}L${x2} ${y2}`;
                })()}
                stroke="var(--red)"
                strokeWidth="1.5"
              />
            )}
            {today && (
              <text x={C} y={C} textAnchor="middle" className="serif" fill="var(--ink)">
                <tspan x={C} dy="-8" fontSize="13" fill="var(--ink-2)">
                  today
                </tspan>
                <tspan x={C} dy="22" fontSize="19">
                  {today.day} {today.monthName}
                </tspan>
                <tspan x={C} dy="20" fontSize="15">
                  {today.year}
                </tspan>
              </text>
            )}
          </svg>
          <figcaption className="small dim mt-4">
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {(Object.keys(TYPES) as FeastType[]).map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="-8 -8 16 16" aria-hidden="true">
                    <Mark type={t} x={0} y={0} />
                  </svg>
                  {TYPES[t]}
                </li>
              ))}
            </ul>
            <p className="mt-2 max-w-[34rem]">
              The inner ring follows the Gezer calendar, a list of the year’s farm work cut into limestone in the tenth
              century BC. How its months line up with these is approximate.
            </p>
          </figcaption>
        </figure>

        <section aria-live="polite">
          <h2 className="flex items-baseline justify-between gap-4 text-[1.7rem]">
            {picked.name}
            <span className="hebrew" lang="he">
              {picked.hebrewName}
            </span>
          </h2>
          <p className="dim border-b pb-3">
            Month {picked.index}, {picked.gregorian.replace("–", " to ")}
          </p>
          {picked.feasts.length ? (
            picked.feasts.map((f) => <FeastEntry key={f.id} feast={f} date={now && nextDate(f, picked.index, now)} />)
          ) : (
            <p className="py-4">No feast or fast falls in this month.</p>
          )}
        </section>
      </div>

      <section className="mt-14">
        <h2 className="h2 mb-2">Coming up</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Feast or fast</th>
              <th>Next date</th>
              <th className="max-sm:hidden">In the Hebrew calendar</th>
              <th className="max-md:hidden">Set in</th>
            </tr>
          </thead>
          <tbody>
            {feasts.map(({ feast, month: m, date }) => (
              <tr key={feast.id}>
                <td>
                  <button
                    className="link text-left max-sm:min-h-[40px]"
                    onClick={() => (setMonth(m.index), window.scrollTo({ top: 0 }))}
                  >
                    {feast.name}
                  </button>
                </td>
                <td className="num">
                  {date ? long(date) : now ? <span className="dim">Within Passover week</span> : ""}
                </td>
                <td className="dim max-sm:hidden">{feast.dayRange}</td>
                <td className="dim max-md:hidden">{feast.leviticalReference}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small dim mt-3">
          Each begins at sundown the evening before. The minor fasts are shown on Sunday when their day is a Sabbath.
        </p>
      </section>

      <Jubilee />
    </>
  );
}

const long = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric" });

function FeastEntry({ feast, date }: { feast: Feast; date: Date | null }) {
  const quoted = feast.fulfillment && parseReference(feast.fulfillment.ref);
  return (
    <article className="border-b py-4 last:border-0">
      <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 text-[1.25rem]">
        {feast.name}
        <span className="hebrew text-[1.1rem]" lang="he">
          {feast.hebrewName}
        </span>
      </h3>
      <p className="small dim">
        {feast.dayRange}
        {date && `. Next: ${long(date)}`}
      </p>
      <p className="mt-2">{feast.significance}</p>
      {feast.fulfillment && quoted && (
        <blockquote className="serif mt-3 text-[1.08rem] leading-normal">
          “{feast.fulfillment.quote.replace(/[,;]$/, "")}”{" "}
          <Link href={readHref(quoted)} className="link small font-[family-name:var(--sans)]">
            {feast.fulfillment.ref}
          </Link>
        </blockquote>
      )}
      <p className="mt-2 flex flex-wrap gap-x-4">
        {feast.passages.map((p, i) => {
          const ref = { book: p.book, chapter: p.chapter, verse: p.verseStart, end: p.verseEnd };
          return (
            <Link key={i} href={readHref(ref)} className="link py-1.5">
              {refLabel(ref)}
            </Link>
          );
        })}
      </p>
    </article>
  );
}

function Mark({ type, x, y }: { type: FeastType; x: number; y: number }) {
  if (type === "fast") return <circle cx={x} cy={y} r="5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.8" />;
  if (type === "pilgrimage") return <path d={`M${x} ${y - 7.5}l7.5 13h-15z`} fill="var(--red)" />;
  return <rect x={x - 5} y={y - 5} width="10" height="10" fill="var(--ink)" />;
}

function Jubilee() {
  return (
    <section className="mt-14 max-w-[46rem]">
      <h2 className="h2 mb-2">The fifty years</h2>
      <p className="mb-4">
        Every seventh year the land was to lie fallow. After seven times seven came the Jubilee, when land went back to
        the families that had sold it and Israelite servants went free (
        <Link href="/read/Leviticus/25" className="link">
          Leviticus 25
        </Link>
        ).
      </p>
      <ol
        className="num grid grid-cols-7 gap-px border border-[var(--rule-2)] bg-[var(--rule-2)] sm:max-w-[26rem]"
        aria-label="A Jubilee cycle"
      >
        {Array.from({ length: 49 }, (_, i) => i + 1).map((y) => (
          <li
            key={y}
            className={`grid h-8 place-items-center ${y % 7 ? "bg-[var(--paper)] dim" : "bg-[var(--ink)] text-[var(--paper)]"}`}
          >
            {y}
          </li>
        ))}
        <li className="col-span-7 grid h-9 place-items-center bg-[var(--red-fill)] text-[var(--on-red)]">
          50, the Jubilee
        </li>
      </ol>
      <p className="small dim mt-2">Black: the years of rest.</p>
    </section>
  );
}
