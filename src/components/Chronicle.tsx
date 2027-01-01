import Link from "next/link";
import { type Covenant, COVENANTS } from "@/lib/data/timeline";
import { WALL_EVENTS, yearsIn, type WallEvent } from "@/lib/data/wall";
import { shortYear } from "@/lib/data/wall/light";
import { type Period, PERIODS } from "@/lib/data/wall/periods";
import { parseReference, readHref, refLabel } from "@/lib/reference";
import { thisYear, yearLabel, yearSpan } from "@/lib/year";
import { ListTools } from "./wall/ListTools";

const W = 1040;
const NOW = thisYear();
const LAST = yearsIn(NOW + 1);
const x = (year: number) => 1 + (yearsIn(year) / LAST) * (W - 2);

/** Events that tell the same as a covenant's own row */
const SAME: Record<string, string> = { rainbow: "noahic", "abraham-covenant": "abrahamic", "davidic-covenant": "davidic" };
const GROUP = (e: WallEvent) => (e.band === "bible" || e.band === "church" ? e.band : "world");

const periodOf = (year: number) => [...PERIODS].reverse().find((p) => year >= p.from) ?? PERIODS[0];

/** Every event of the wall chart as a plain list, for reading, searching, printing and screen readers. */
export function Chronicle() {
  const rows = new Map<Period, { year: number; event?: WallEvent; covenant?: Covenant }[]>(PERIODS.map((p) => [p, []]));
  for (const event of WALL_EVENTS) rows.get(periodOf(event.year))!.push({ year: event.year, event });
  for (const covenant of COVENANTS) {
    const list = rows.get(periodOf(covenant.year))!;
    const i = list.findIndex((r) => r.year > covenant.year);
    list.splice(i < 0 ? list.length : i, 0, { year: covenant.year, covenant });
  }
  return (
    <>
      <Scale />
      <ListTools total={WALL_EVENTS.length} />
      {PERIODS.map((p) => (
        <section
          key={p.id}
          id={p.id}
          data-period
          className="grid scroll-mt-4 gap-x-10 border-t border-[var(--ink)] pb-12 pt-4 md:grid-cols-[14rem_1fr]"
        >
          <div className="mb-4 self-start md:sticky md:top-4">
            <h2 className="text-[1.55rem]">{p.name}</h2>
            <p className="num dim">{yearSpan(p.from, Math.min(NOW, p.to))}</p>
          </div>
          <ol>
            {rows
              .get(p)!
              .map((r) =>
                r.event ? <Event key={r.event.id} e={r.event} /> : <CovenantRow key={r.covenant!.id} c={r.covenant!} />,
              )}
          </ol>
        </section>
      ))}
    </>
  );
}

function Event({ e }: { e: WallEvent }) {
  return (
    <li
      id={e.id}
      data-row={GROUP(e)}
      data-main={(e.rank ?? 0) > 1 || undefined}
      data-same={SAME[e.id]}
      hidden={!!SAME[e.id]}
      className="grid scroll-mt-4 grid-cols-[4.75rem_1fr] gap-x-4 border-b py-3 last:border-0"
    >
      <span className="num dim pt-0.5">{shortYear(e.year)}</span>
      <div>
        <h3 className={`text-[1.2rem] ${e.rank === 3 ? "font-bold" : ""}`}>{e.name}</h3>
        {e.when && <p className="small dim">{e.when}</p>}
        <p className="mt-0.5">{e.text}</p>
        <p className="flex flex-wrap gap-x-5">
          {e.refs?.map((r) => {
            const ref = parseReference(r)!;
            return (
              <Link key={r} href={readHref(ref)} prefetch={false} className="link py-1.5">
                {refLabel(ref)}
              </Link>
            );
          })}
          {e.place && (
            <Link href={`/atlas?place=${e.place}`} prefetch={false} className="link py-1.5">
              On the map
            </Link>
          )}
          <Link href={`/timeline#e=${e.id}`} prefetch={false} className="link no-print py-1.5">
            On the chart
          </Link>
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
      data-row="covenant"
      data-main
      className="grid scroll-mt-4 grid-cols-[4.75rem_1fr] gap-x-4 border-b bg-[var(--raised)] py-3 last:border-0"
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
          <Link href={readHref(c.passage)} prefetch={false} className="link inline-block py-1.5">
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
function Scale() {
  return (
    <div className="no-print mb-8 overflow-x-auto" tabIndex={0} role="group" aria-label="All periods to scale">
      <svg viewBox={`0 0 ${W} 118`} className="block w-full min-w-[760px]" fontSize="12.5">
        {PERIODS.map((p, i) => {
          const left = x(p.from);
          const width = x(Math.min(NOW, p.to)) - left;
          return (
            <a key={p.id} href={`#${p.id}`} className="group" aria-label={`${p.name}, ${yearSpan(p.from, Math.min(NOW, p.to))}`}>
              <rect
                x={left}
                y="40"
                width={width}
                height="34"
                fill={i % 2 ? "var(--paper)" : "var(--raised)"}
                stroke="var(--rule-2)"
                className="group-hover:fill-[var(--red-wash)]"
              />
              {width > (p.id === "intertestamental" ? 60 : p.name.length * 7) && (
                <text x={left + width / 2} y="62" textAnchor="middle" className="serif fill-[var(--ink)]" fontSize="14">
                  {p.id === "intertestamental" ? "Between" : p.name}
                </text>
              )}
              <title>{p.name}</title>
            </a>
          );
        })}
        {([3, 2, 0] as const).map((rank) => (
          <path
            key={rank}
            d={WALL_EVENTS.filter((e) => (rank ? e.rank === rank : (e.rank ?? 0) < 2))
              .map((e) => `M${x(e.year).toFixed(1)} 40v${-6 - rank * 5}`)
              .join("")}
            stroke="var(--ink)"
            strokeWidth={rank === 3 ? 1.5 : 0.7}
          />
        ))}
        {(
          [
            ["Creation", -4004, "start"],
            ["Abraham", -2091, "middle"],
            ["Exodus", -1446, "middle"],
            ["David", -1010, "middle"],
            ["Exile", -586, "middle"],
            ["Jesus", 15, "middle"],
            ["Reformation", 1517, "middle"],
            ["Today", NOW, "end"],
          ] as const
        ).map(([name, year, anchor]) => (
          <text key={name} x={x(year)} y="13" textAnchor={anchor} fill="var(--ink-2)">
            {name}
          </text>
        ))}
        {COVENANTS.map((c) => (
          <a key={c.id} href={`#covenant-${c.id}`}>
            <circle cx={x(c.year)} cy="74" r="5" fill="var(--red)" stroke="var(--paper)" strokeWidth="1.5" />
            <title>{c.name}</title>
          </a>
        ))}
        {[-4000, -3000, -2000, -1000, 1, 1000, 2000].map((y) => (
          <g key={y}>
            <path d={`M${x(y)} 82v5`} stroke="var(--ink-3)" />
            <text x={x(y)} y="102" textAnchor={y === -4000 ? "start" : y === 2000 ? "end" : "middle"} fill="var(--ink-2)">
              {yearLabel(y)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
