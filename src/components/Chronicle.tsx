"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { type Covenant, COVENANTS, EPOCHS, TIMELINE_EVENTS, type TimelineEvent } from "@/lib/data/timeline";
import { readHref, refLabel } from "@/lib/reference";
import { yearLabel, yearSpan } from "@/lib/year";
import { SearchField } from "./Pick";

const W = 1040;
const FIRST = -4004;
const LAST = 100;
const x = (year: number) => 1 + ((year - FIRST) / (LAST - FIRST)) * (W - 2);

type Row = { year: number; event?: TimelineEvent; covenant?: Covenant };

const epochOf = (c: Covenant) => EPOCHS.find((e) => c.year >= e.startYear && c.year < e.endYear) ?? EPOCHS[0];

export function Chronicle() {
  const [query, setQuery] = useState("");
  const [mainOnly, setMainOnly] = useState(false);
  const [covenants, setCovenants] = useState(true);

  const periods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EPOCHS.map((epoch) => {
      const rows: Row[] = TIMELINE_EVENTS.filter(
        (e) =>
          e.epochId === epoch.id &&
          !(covenants && e.id === "davidic-covenant") &&
          (!mainOnly || e.importance > 1) &&
          (!q || `${e.name} ${e.description} ${refLabel(e.passage)}`.toLowerCase().includes(q)),
      ).map((event) => ({ year: event.year, event }));
      if (covenants) {
        for (const c of COVENANTS) {
          if (
            epochOf(c) === epoch &&
            (!q || `${c.name} ${c.parties} ${c.promise} ${c.sign}`.toLowerCase().includes(q))
          ) {
            rows.push({ year: c.year, covenant: c });
          }
        }
      }
      return { epoch, rows: rows.sort((a, b) => a.year - b.year) };
    }).filter((p) => p.rows.length || (!q && !mainOnly));
  }, [query, mainOnly, covenants]);

  return (
    <>
      <Scale covenants={covenants} />
      <div className="mb-8 flex flex-wrap items-end gap-x-6 gap-y-2">
        <SearchField value={query} onChange={setQuery} />
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2">
          <input type="checkbox" checked={mainOnly} onChange={(e) => setMainOnly(e.target.checked)} />
          Main events only
        </label>
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2">
          <input type="checkbox" checked={covenants} onChange={(e) => setCovenants(e.target.checked)} />
          Covenants
        </label>
      </div>
      {!periods.length && (
        <p>
          Nothing matches “{query}”.{" "}
          <button className="link" onClick={() => (setQuery(""), setMainOnly(false))}>
            Show everything
          </button>
        </p>
      )}
      {periods.map(({ epoch, rows }) => (
        <section
          key={epoch.id}
          id={epoch.id}
          className="grid scroll-mt-4 gap-x-10 border-t border-[var(--ink)] pb-12 pt-4 md:grid-cols-[14rem_1fr]"
        >
          <div className="mb-4 self-start md:sticky md:top-4">
            <h2 className="text-[1.55rem]">{epoch === EPOCHS[0] ? "Creation to the patriarchs" : epoch.name}</h2>
            <p className="num dim">{yearSpan(epoch === EPOCHS[0] ? FIRST : epoch.startYear, epoch.endYear)}</p>
            <p className="small dim mt-2">
              {epoch === EPOCHS[0] ? "The first chapters of Genesis, then " : ""}
              {epoch.description}
            </p>
          </div>
          <ol>
            {rows.map((r) =>
              r.event ? <Event key={r.event.id} e={r.event} /> : <CovenantRow key={r.covenant!.id} c={r.covenant!} />,
            )}
          </ol>
        </section>
      ))}
    </>
  );
}

function Event({ e }: { e: TimelineEvent }) {
  return (
    <li id={e.id} className="grid grid-cols-[4.75rem_1fr] gap-x-4 border-b py-3 last:border-0">
      <span className="num dim pt-0.5">{yearLabel(e.year)}</span>
      <div>
        <h3 className={`text-[1.2rem] ${e.importance === 3 ? "font-bold" : ""}`}>{e.name}</h3>
        <p className="mt-0.5">{e.description}</p>
        <p className="flex flex-wrap gap-x-5">
          <Link href={readHref({ ...e.passage, verse: e.passage.verseStart })} className="link py-1.5">
            {refLabel({ ...e.passage, verse: e.passage.verseStart })}
          </Link>
          {e.locationId && (
            <Link href={`/atlas?place=${e.locationId}`} className="link py-1.5">
              On the map
            </Link>
          )}
        </p>
      </div>
    </li>
  );
}

const STATUS = {
  active: "Still stands.",
  "fulfilled-expanded": "In Christian reading, carried on in the new covenant.",
};

function CovenantRow({ c }: { c: Covenant }) {
  return (
    <li
      id={`covenant-${c.id}`}
      className="grid grid-cols-[4.75rem_1fr] gap-x-4 border-b bg-[var(--raised)] py-3 last:border-0"
    >
      <span className="num dim pl-2 pt-0.5">{yearLabel(c.year)}</span>
      <div className="grid grid-cols-[1fr_auto] gap-x-4 pr-3">
        <div>
          <h3 className="text-[1.2rem]">{c.name}</h3>
          <p className="mt-0.5">{c.promise}</p>
          <p className="small dim mt-1">
            {c.parties}. Sign:{" "}
            {c.sign.toLowerCase().replace("lord's supper", "Lord's Supper").replace("sabbath", "Sabbath")}.{" "}
            {STATUS[c.status]}
          </p>
          <Link href={readHref(c.passage)} className="link inline-block py-1.5">
            {refLabel(c.passage)}
          </Link>
        </div>
        <CovenantDrawing id={c.id} />
      </div>
    </li>
  );
}

/** The sign of each covenant. */
function CovenantDrawing({ id }: { id: string }) {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {id === "noahic" && (
        <>
          <path d="M6 50a26 26 0 0 1 52 0" stroke="var(--red)" strokeWidth="4" />
          <path d="M12 50a20 20 0 0 1 40 0" stroke="var(--g-wisdom)" strokeWidth="4" />
          <path d="M18 50a14 14 0 0 1 28 0" stroke="var(--g-gospel)" strokeWidth="4" />
          <path d="M3 55c5-3 9 3 14 0s9 3 14 0 9 3 14 0 9 3 15 0" />
        </>
      )}
      {id === "abrahamic" && (
        <>
          <path d="M4 56h56M10 56c4-9 12-13 22-13s18 4 22 13" />
          {[
            [12, 14],
            [24, 8],
            [36, 16],
            [49, 10],
            [18, 27],
            [31, 30],
            [45, 25],
            [55, 32],
            [8, 36],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x - 3} ${y}h6M${x} ${y - 3}v6`} />
          ))}
        </>
      )}
      {id === "mosaic" && (
        <>
          <path d="M8 56V20a11 11 0 0 1 22 0v36zM34 56V20a11 11 0 0 1 22 0v36z" />
          <path
            d="M14 26h10M14 32h10M14 38h10M14 44h10M14 50h7M40 26h10M40 32h10M40 38h10M40 44h10M40 50h7"
            stroke="var(--ink-3)"
          />
        </>
      )}
      {id === "davidic" && (
        <>
          <path d="M10 46 6 18l14 12L32 10l12 20 14-12-4 28z" />
          <path d="M10 46h44v8H10z" fill="var(--red-fill)" />
        </>
      )}
      {id === "new" && (
        <>
          <path d="M16 10h32c0 16-6 25-16 25S16 26 16 10z" />
          <path d="M18 18h28c-2 10-7 15-14 15s-12-5-14-15z" fill="var(--red-fill)" stroke="none" />
          <path d="M32 35v14M22 55c0-4 4-6 10-6s10 2 10 6z" />
        </>
      )}
    </svg>
  );
}

/** All of it to scale, as a way in. */
function Scale({ covenants }: { covenants: boolean }) {
  return (
    <div className="mb-8 overflow-x-auto" tabIndex={0} role="group" aria-label="All periods to scale">
      <svg viewBox={`0 0 ${W} 118`} className="block w-full min-w-[760px]" fontSize="12.5">
        {EPOCHS.map((e, i) => {
          const left = i === 0 ? x(FIRST) : x(e.startYear);
          const width = x(e.endYear) - left;
          return (
            <a
              key={e.id}
              href={`#${e.id}`}
              className="group"
              aria-label={`${e.name}, ${yearSpan(e.startYear, e.endYear)}`}
            >
              <rect
                x={left}
                y="40"
                width={width}
                height="34"
                fill={i % 2 ? "var(--paper)" : "var(--raised)"}
                stroke="var(--rule-2)"
                className="group-hover:fill-[var(--red-wash)]"
              />
              {width > 70 && (
                <text x={left + width / 2} y="62" textAnchor="middle" className="serif fill-[var(--ink)]" fontSize="14">
                  {i === 0 ? "Creation to the patriarchs" : e.id === "intertestamental" ? "Between" : e.name}
                </text>
              )}
              <title>{e.name}</title>
            </a>
          );
        })}
        {TIMELINE_EVENTS.map((e) => (
          <path
            key={e.id}
            d={`M${x(e.year)} 40v${-5 - e.importance * 5}`}
            stroke="var(--ink)"
            strokeWidth={e.importance === 3 ? 2 : 1}
          />
        ))}
        {[
          ["Creation", -4004, "start"],
          ["Abraham", -2091, "middle"],
          ["Exodus", -1446, "middle"],
          ["David", -1010, "middle"],
          ["Exile", -586, "middle"],
          ["Jesus", 15, "middle"],
        ].map(([name, year, anchor]) => (
          <text key={name} x={x(year as number)} y="13" textAnchor={anchor as "start"} fill="var(--ink-2)">
            {name}
          </text>
        ))}
        {covenants &&
          COVENANTS.map((c) => (
            <a key={c.id} href={`#covenant-${c.id}`}>
              <circle cx={x(c.year)} cy="74" r="5" fill="var(--red)" stroke="var(--paper)" strokeWidth="1.5" />
              <title>{c.name}</title>
            </a>
          ))}
        {[-4000, -3500, -3000, -2500, -2000, -1500, -1000, -500, 1].map((y) => (
          <g key={y}>
            <path d={`M${x(y)} 82v5`} stroke="var(--ink-3)" />
            <text x={x(y)} y="102" textAnchor={y === -4000 ? "start" : "middle"} fill="var(--ink-2)">
              {yearLabel(y)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
