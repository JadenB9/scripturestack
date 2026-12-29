"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "@/app/atlas.css";
import { type Journey, JOURNEYS } from "@/lib/data/journeys";
import { type Location, LOCATION_BY_ID, LOCATIONS, type Period, PERIOD_DATES } from "@/lib/data/locations";
import { TIMELINE_EVENTS } from "@/lib/data/timeline";
import { WALKTHROUGH, type WalkthroughStop } from "@/lib/data/walkthrough";
import { modernName } from "@/lib/modern-name";
import { readHref, refLabel, type Reference } from "@/lib/reference";
import { KEYBOARD, keyboardOpen } from "@/lib/screen";
import { yearLabel, yearSpan } from "@/lib/year";
import { BibleMap, type Focus, type MapHandle, type MapRoute } from "./BibleMap";
import { MapControls, useMapLayers } from "./MapControls";
import { Pick, SearchField } from "./Pick";
import { Chevron, reveal, steppingKey, toTop } from "./steps";

type Tab = "places" | "journeys" | "events";
const TABS: Array<[Tab, string]> = [
  ["places", "Places"],
  ["journeys", "Journeys"],
  ["events", "Events"],
];
const PERIOD_NAME: Record<Period, string> = {
  Patriarchal: "Patriarchs",
  Exodus: "Exodus",
  Conquest: "Conquest and judges",
  Monarchy: "Kings",
  Exile: "Exile",
  Return: "Return",
  NT: "New Testament",
};
const PERIODS = Object.keys(PERIOD_NAME) as Period[];
const EVENTS = TIMELINE_EVENTS.filter((e) => e.locationId && LOCATION_BY_ID.has(e.locationId)).sort(
  (a, b) => a.year - b.year,
);
type Event = (typeof EVENTS)[number];

/** From Rome to Susa: the whole world of the Bible */
const WORLD: Focus = {
  points: [
    [12.5, 41.9],
    [48.3, 30],
    [31, 27.5],
  ],
  zoom: 0.4,
};

/** One thing to click through: a stop, a place or an event */
type Item = { id: string; place: Location; title: string; line: string; event?: Event; stop?: number };

const doubt = (l: Location) => (l.site === "debated" ? "site debated" : l.site === "unknown" ? "site unknown" : "");
/** Places that matter in more periods come first, so they win when names would overlap. */
const byWeight = (list: Location[]) => [...list].sort((a, b) => b.periods.length - a.periods.length);
/** "The Upper Room" stands under U. */
const byName = (l: Location) => l.name.replace(/^(The|A) /, "");
const placeLine = (l: Location) => {
  const [now, unsure] = [modernName(l), doubt(l)];
  if (!now) return unsure ? unsure[0].toUpperCase() + unsure.slice(1) : "";
  return unsure ? `${now}, ${unsure}` : now;
};

function journeyFocus(journey: Journey): Focus {
  const points = journey.stops.flatMap((s) => {
    const goal = s.toward && LOCATION_BY_ID.get(s.toward);
    const places = [LOCATION_BY_ID.get(s.at)!, ...(goal ? [goal] : [])];
    return [...places.map((p): [number, number] => [p.lon, p.lat]), ...(s.via ?? [])];
  });
  const [wide, high] = [0, 1].map(
    (axis) => Math.max(...points.map((p) => p[axis])) - Math.min(...points.map((p) => p[axis])),
  );
  const span = Math.hypot(wide, high);
  // A journey through one city needs its plan. All others stay far enough out to see the
  // lands around them, as long as two neighboring stops can still be told apart.
  return { points, zoom: span < 0.08 ? 40 : Math.min(1.2, Math.max(0.5, 0.45 / span)) };
}

const sameChapter = (w: WalkthroughStop, refs: Reference[]) =>
  refs.some((r) => r.book === w.passage.book && r.chapter === w.passage.chapter);
/** Walkthrough events told in these passages, at this place or at one the Bible doesn't name */
const walkthroughAt = (place: string, refs: Reference[]) =>
  WALKTHROUGH.filter((w) => sameChapter(w, refs) && (!w.locationId || w.locationId === place));

export function Atlas() {
  const [tab, setTab] = useState<Tab>("places");
  const [period, setPeriod] = useState<Period | "">("");
  const [query, setQuery] = useState("");
  const [journey, setJourney] = useState<Journey | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const [layers, setLayers] = useMapLayers();
  const map = useRef<MapHandle>(null);
  const panel = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);

  // /atlas?place=corinth, /atlas?journey=paul-2&stop=5 and /atlas?event=babel
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const way = JOURNEYS.find((j) => j.id === q.get("journey"));
    const [place, event] = [q.get("place") ?? "", q.get("event") ?? ""];
    if (way) {
      const stop = q.has("stop") ? Number(q.get("stop")) - 1 : way.routeLocationIds.indexOf(place);
      setTab("journeys");
      setJourney(way);
      setChosen(way.stops[stop] ? String(stop) : null);
    } else if (LOCATION_BY_ID.has(place)) {
      setChosen(place);
    } else if (EVENTS.some((e) => e.id === event)) {
      setTab("events");
      setChosen(event);
    }
  }, []);

  const q = query.trim().toLowerCase();
  const { places, journeys, events } = useMemo(() => {
    const has = (...text: Array<string | undefined>) => !q || text.join(" ").toLowerCase().includes(q);
    return {
      places: LOCATIONS.filter((l) => (!period || l.periods.includes(period)) && has(l.name, l.modernName)).sort(
        (a, b) => byName(a).localeCompare(byName(b)),
      ),
      journeys: JOURNEYS.filter(
        (j) =>
          (!period || j.period === period) &&
          has(j.name, j.description, ...j.routeLocationIds.map((id) => LOCATION_BY_ID.get(id)!.name)),
      ),
      events: EVENTS.filter(
        (e) =>
          (!period || (e.year >= PERIOD_DATES[period].from && e.year <= PERIOD_DATES[period].to)) &&
          has(e.name, e.description, LOCATION_BY_ID.get(e.locationId!)!.name),
      ),
    };
  }, [q, period]);

  const items = useMemo((): Item[] => {
    if (journey)
      return journey.stops.map((s, i) => {
        const place = LOCATION_BY_ID.get(s.at)!;
        return { id: String(i), place, title: place.name, line: s.text, stop: i };
      });
    if (tab === "events")
      return events.map((event) => {
        const place = LOCATION_BY_ID.get(event.locationId!)!;
        return { id: event.id, place, title: event.name, line: `${yearLabel(event.year)}, ${place.name}`, event };
      });
    return tab === "places" ? places.map((l) => ({ id: l.id, place: l, title: l.name, line: placeLine(l) })) : [];
  }, [journey, tab, events, places]);
  const at = items.findIndex((i) => i.id === chosen);
  const item = at < 0 ? null : items[at];

  const choose = useCallback(
    (id: string | null) => {
      setChosen(id);
      setDetails(false);
      const to = new URLSearchParams();
      if (journey) {
        to.set("journey", journey.id);
        if (id) to.set("stop", String(Number(id) + 1));
      } else if (id) to.set(tab === "events" ? "event" : "place", id);
      history.replaceState(history.state, "", window.location.pathname + (to.size ? `?${to}` : ""));
    },
    [journey, tab],
  );
  const open = (next: { tab: Tab; journey?: Journey | null; chosen?: string | null; period?: Period | "" }) => {
    setTab(next.tab);
    setJourney(next.journey ?? null);
    setChosen(next.chosen ?? null);
    setDetails(false);
    if (next.period !== undefined) setPeriod(next.period);
    const to = new URLSearchParams();
    if (next.journey) to.set("journey", next.journey.id);
    else if (next.chosen) to.set(next.tab === "events" ? "event" : "place", next.chosen);
    history.replaceState(history.state, "", window.location.pathname + (to.size ? `?${to}` : ""));
  };
  const step = useCallback(
    (by: 1 | -1) => {
      const to = at < 0 ? items[0] : items[at + by];
      if (to) choose(to.id);
    },
    [at, items, choose],
  );
  const closeDetails = () => {
    setDetails(false);
    requestAnimationFrame(() => more.current?.focus());
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && details && !document.querySelector("dialog[open]")) return closeDetails();
      if (!steppingKey(e)) return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, details]);

  useEffect(() => {
    toTop(panel.current);
  }, [journey, tab, period]);
  // The list follows the map
  useEffect(() => {
    if (details) {
      toTop(panel.current);
      panel.current?.querySelector<HTMLElement>("[data-back]")?.focus({ preventScroll: true });
    } else if (chosen) reveal(panel.current?.querySelector("[data-current]"), panel.current);
  }, [chosen, details]);
  // While someone types on a phone the map makes room. After that it comes back over what was found.
  useEffect(() => {
    const back = () => {
      if (keyboardOpen()) return;
      reveal(panel.current?.querySelector("[data-current]") ?? panel.current?.querySelector("[data-find]"), panel.current);
    };
    window.addEventListener(KEYBOARD, back);
    return () => window.removeEventListener(KEYBOARD, back);
  }, []);

  const route = useMemo((): MapRoute | undefined => {
    if (!journey) return;
    const place = (id: string) => LOCATION_BY_ID.get(id)!;
    return {
      hub: journey.hub,
      at: at < 0 ? undefined : at,
      stops: journey.stops.map((s) => ({
        place: place(s.at),
        // The way to a place never reached belongs to that place, not to the leg before it.
        via: s.toward ? undefined : s.via,
        toward: s.toward ? { place: place(s.toward), via: s.via } : undefined,
      })),
    };
  }, [journey, at]);
  const shown = useMemo(() => {
    if (journey) return [];
    if (tab === "events") return [...new Set(events.map((e) => LOCATION_BY_ID.get(e.locationId!)!))];
    // A search names all it finds, however far out the map is.
    if (q && tab === "places")
      return places.map((p) => ({ ...p, rank: Math.min(p.rank, places.length < 40 ? 1 : 3) }));
    return byWeight(places);
  }, [journey, tab, events, places, q]);
  const focus = useMemo((): Focus => {
    if (journey) return journeyFocus(journey);
    if (!period) return WORLD;
    return { points: LOCATIONS.filter((l) => l.periods.includes(period)).map((l) => [l.lon, l.lat]), zoom: 0.3 };
  }, [journey, period]);

  const onMap = (id: string) => {
    // A place with several visits or events shows the next one with each click.
    const here = items.map((i, n) => ({ ...i, n })).filter((i) => i.place.id === id);
    const next = here.find((i) => i.n > at) ?? here[0];
    if (next) return choose(next.id);
    if (journey) return;
    open({ tab: "places", chosen: id, period: "" });
    setQuery("");
  };

  const count = { places: places.length, journeys: journeys.length, events: events.length };
  const following = items[at < 0 ? 0 : at + 1];
  const noun = journey ? "stop" : tab === "events" ? "event" : "place";

  return (
    <div className="atlas flex flex-col lg:min-h-[560px] beside:h-[calc(100dvh-57px)] beside:flex-row-reverse">
      <div className="atlas-map">
        <div className="relative min-h-0 flex-1">
          <BibleMap
            ref={map}
            label="Map of the lands of the Bible. Drag or use the arrow keys to move, plus and minus to zoom."
            places={shown}
            selected={item?.place.id}
            onSelect={onMap}
            route={route}
            focus={focus}
            ping={item?.place}
            tip={
              item && (
                <>
                  <p className="map-tip-title serif">
                    {item.stop !== undefined && <span className="num">{item.stop + 1}. </span>}
                    {item.title}
                  </p>
                  {item.line && <p className="map-tip-line">{item.line}</p>}
                  <button ref={more} className="map-tip-more" aria-expanded={details} onClick={() => setDetails(true)}>
                    More
                  </button>
                </>
              )
            }
            layers={layers}
          />
          <MapControls map={map} layers={layers} onChange={setLayers} />
        </div>
        <div className="atlas-bar">
          {items.length > 0 && (item || journey) ? (
            <>
              <button className="btn" onClick={() => step(-1)} disabled={at <= 0} aria-label={`Previous ${noun}`}>
                <Chevron back />
                <span className="max-sm:hidden">Previous</span>
              </button>
              <p className="num dim whitespace-nowrap" aria-live="polite">
                {item ? (
                  <>
                    {at + 1} of {items.length}
                    <span className="sr-only">
                      : {item.title}. {item.line}
                    </span>
                  </>
                ) : (
                  `${items.length} stops`
                )}
              </p>
              <button className="btn btn-main step-next" onClick={() => step(1)} disabled={!following}>
                <span className="truncate">
                  {following ? `${item ? "Next" : "Start"}: ${following.title}` : `Last ${noun}`}
                </span>
                {following && <Chevron />}
              </button>
            </>
          ) : (
            <p className="small dim">
              {tab === "journeys"
                ? "Pick a journey from the list."
                : `Pick ${tab === "events" ? "an event" : "a place"} on the map or in the list.`}
            </p>
          )}
        </div>
      </div>

      <div ref={panel} className="atlas-panel">
        {details && item ? (
          <>
            <button data-back className="link mb-3 min-h-(--tap)" onClick={closeDetails}>
              Back to {journey ? journey.name : tab === "events" ? "the events" : "the places"}
            </button>
            <Details item={item} journey={journey} onJourney={(j) => open({ tab: "journeys", journey: j })} />
          </>
        ) : journey ? (
          <>
            <button className="link mb-3 min-h-(--tap)" onClick={() => open({ tab: "journeys" })}>
              All journeys
            </button>
            <JourneyEntry journey={journey} items={items} at={at} onChoose={choose} onMore={() => setDetails(true)} />
          </>
        ) : (
          <>
            <h1 className="text-[1.9rem]">Atlas</h1>
            <div data-find className="mt-3 flex flex-wrap items-end gap-3">
              <Pick
                label="Period"
                value={period}
                onChange={(p) => open({ tab, period: p })}
                options={[["", "All"], ...PERIODS.map((p) => [p, PERIOD_NAME[p]] as const)]}
              />
              <div className="min-w-0 flex-1 [&_input]:!w-full">
                <SearchField value={query} onChange={setQuery} />
              </div>
            </div>
            {period && (
              <p className="small dim mt-3">
                {PERIOD_DATES[period].label.replace("–", " to ")}. {PERIOD_DATES[period].description}{" "}
                {PERIOD_DATES[period].books}.
              </p>
            )}
            <div role="tablist" aria-label="Lists" className="choices mt-3 border-b">
              {TABS.map(([id, name]) => (
                <button key={id} role="tab" aria-selected={tab === id} onClick={() => open({ tab: id })}>
                  {name} <span className="num faint">{count[id]}</span>
                </button>
              ))}
            </div>
            <div role="tabpanel">
              {tab === "journeys" ? (
                PERIODS.map((p) => [p, journeys.filter((j) => j.period === p)] as const)
                  .filter(([, list]) => list.length)
                  .map(([p, list]) => (
                    <section key={p}>
                      <h2 className="mt-5 text-[1.2rem] italic">{PERIOD_NAME[p]}</h2>
                      <ul>
                        {list.map((j) => (
                          <Row
                            key={j.id}
                            title={j.name}
                            note={`${j.dateLabel.replace("–", " to ")}, ${j.stops.length} stops`}
                            onClick={() => open({ tab: "journeys", journey: j })}
                          />
                        ))}
                      </ul>
                    </section>
                  ))
              ) : (
                <ul>
                  {items.map((i) => (
                    <Row
                      key={i.id}
                      title={i.title}
                      note={i.event ? i.line : [i.place.modernName, doubt(i.place)].filter(Boolean).join(", ")}
                      current={i === item}
                      onClick={() => choose(i.id)}
                      onMore={() => setDetails(true)}
                    />
                  ))}
                </ul>
              )}
              {!count[tab] && (
                <p className="py-4">
                  Nothing here{q ? ` for “${query}”` : " from this period"}.{" "}
                  <button className="link" onClick={() => (setQuery(""), open({ tab, period: "" }))}>
                    Show all
                  </button>
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row({
  title,
  note,
  current,
  onClick,
  onMore,
}: {
  title: string;
  note?: string;
  current?: boolean;
  onClick: () => void;
  onMore?: () => void;
}) {
  return (
    <li className="atlas-row" data-current={current || undefined}>
      <button className="atlas-row-main" aria-current={current || undefined} onClick={onClick}>
        {title}
        {note && <span className="small dim block">{note}</span>}
      </button>
      {current && onMore && (
        <button className="atlas-row-more" onClick={onMore} aria-label={`More about ${title}`}>
          More
        </button>
      )}
    </li>
  );
}

function JourneyEntry({
  journey,
  items,
  at,
  onChoose,
  onMore,
}: {
  journey: Journey;
  items: Item[];
  at: number;
  onChoose: (id: string) => void;
  onMore: () => void;
}) {
  const first = journey.stops.flatMap((s) => walkthroughAt(s.at, s.passages))[0];
  return (
    <article>
      <h1 className="text-[1.9rem]">{journey.name}</h1>
      <p className="dim">{journey.dateLabel.replace("–", " to ")}</p>
      <p className="mt-3">{journey.description}</p>
      <ol className="stops mt-4">
        {items.map((i, n) => (
          <li key={i.id} data-current={n === at || undefined} data-passed={n < at || undefined}>
            <button
              className="stops-main"
              aria-current={n === at ? "step" : undefined}
              onClick={() => onChoose(i.id)}
            >
              <span className="stops-number num" aria-hidden="true">
                {n + 1}
              </span>
              <span>
                <span className="stops-name">{i.title}</span>
                <span className="small dim block">{i.line}</span>
              </span>
            </button>
            {n === at && (
              <button className="atlas-row-more" onClick={onMore} aria-label={`More about ${i.title}`}>
                More
              </button>
            )}
          </li>
        ))}
      </ol>
      <p className="small dim mt-4">
        {journey.hub
          ? "The lines join the places that traded with the first one. They are not the exact routes."
          : "The lines show the order of the stops, not the exact roads."}
      </p>
      <details className="mt-4">
        <summary className="atlas-summary">All passages</summary>
        <ul>
          {journey.stops.map((s, n) => (
            <li key={n} className="flex gap-3 border-t py-1.5">
              <span className="num faint w-6 shrink-0 py-1">{n + 1}</span>
              <span>
                <Passages refs={s.passages} />
              </span>
            </li>
          ))}
        </ul>
      </details>
      <Elsewhere walkthrough={first ? [first] : []} />
    </article>
  );
}

function Passages({ refs }: { refs: Reference[] }) {
  return refs.map((p, i) => (
    <span key={i}>
      {i > 0 && ", "}
      <Link href={readHref(p)} className="link inline-block py-1 pointer-coarse:py-2.5">
        {refLabel(p)}
      </Link>
    </span>
  ));
}

function Elsewhere({ walkthrough }: { walkthrough: WalkthroughStop[] }) {
  return (
    <>
      <h2 className="mt-6 text-[1.2rem]">See also</h2>
      <ul>
        {walkthrough.map((w) => (
          <li key={w.id}>
            <Link href={`/walkthrough#${w.id}`} className="link inline-block py-1.5 pointer-coarse:py-2.5">
              {w.title} in the walkthrough
            </Link>
          </li>
        ))}
        <li>
          <Link href="/timeline" className="link inline-block py-1.5 pointer-coarse:py-2.5">
            The timeline
          </Link>
        </li>
      </ul>
    </>
  );
}

const SITE: Record<Location["site"], string> = {
  known: "The site is well established.",
  likely: "This is most likely the right site, but not certain.",
  debated: "The site is debated.",
  unknown: "Nobody knows where this was. The mark is only a guess.",
};
const AREA: Record<Location["site"], string> = {
  known: "The mark is near the middle.",
  likely: "The mark is near the middle. Its borders are not certain.",
  debated: "Where it lay is debated.",
  unknown: "Nobody knows where it lay. The mark is only a guess.",
};

function Details({
  item,
  journey,
  onJourney,
}: {
  item: Item;
  journey: Journey | null;
  onJourney: (j: Journey) => void;
}) {
  const { place, event, stop } = item;
  const events = EVENTS.filter((e) => e.locationId === place.id && e !== event);
  const journeys = JOURNEYS.filter((j) => j !== journey && j.routeLocationIds.includes(place.id));
  const told = event ? [{ ...event.passage, verse: event.passage.verseStart }] : [];
  const passages = stop === undefined ? told : journey!.stops[stop].passages;
  const walkthrough = [
    ...new Set([
      ...walkthroughAt(place.id, passages),
      ...(stop === undefined && !event ? WALKTHROUGH.filter((w) => w.locationId === place.id) : []),
    ]),
  ];
  const area = place.kind === "region" || place.kind === "water";
  const dates = place.dateRange;
  const periods = place.periods
    .map((p) => PERIOD_NAME[p].toLowerCase().replace("new testament", "New Testament").replace("exodus", "the Exodus"))
    .join(", ");
  return (
    <article>
      {event && (
        <div className="mb-6 border-b pb-5">
          <h1 className="text-[1.9rem]">{event.name}</h1>
          <p className="dim num">{yearLabel(event.year)}</p>
          <p className="mt-3">{event.description}</p>
          <p className="mt-2">
            <Passages refs={told} />
          </p>
        </div>
      )}
      {stop !== undefined && (
        <div className="mb-6 border-b pb-5">
          <p className="dim num">
            Stop {stop + 1} of {journey!.stops.length}
          </p>
          <p className="serif mt-1 text-[1.35rem] leading-snug">{item.line}</p>
          <p className="mt-2">
            <Passages refs={passages} />
          </p>
        </div>
      )}
      {event || stop !== undefined ? (
        <h2 className="text-[1.6rem]">{place.name}</h2>
      ) : (
        <h1 className="text-[1.9rem]">{place.name}</h1>
      )}
      {place.modernName && <p className="dim">{modernName(place)}</p>}
      <p className="mt-3">{place.description}</p>
      <p className="small dim mt-2">
        {(area ? AREA : SITE)[place.site]} {place.siteNote}
      </p>
      <p className="small dim mt-2">
        In the Bible:{" "}
        {dates && (dates.from === dates.to ? `${yearLabel(dates.from)}, ` : `${yearSpan(dates.from, dates.to)}, `)}
        {periods}.
      </p>
      <h2 className="mt-6 text-[1.2rem]">{event || stop !== undefined ? "More passages" : "Passages"}</h2>
      <ul>
        {place.passages.map((p, i) => (
          <li key={i}>
            <Link href={readHref(p)} className="link inline-block py-1.5 pointer-coarse:py-2.5">
              {refLabel(p)}
            </Link>
          </li>
        ))}
      </ul>
      {events.length > 0 && (
        <>
          <h2 className="mb-1 mt-6 text-[1.2rem]">{event ? "What else happened here" : "What happened here"}</h2>
          <ul>
            {events.map((e) => (
              <li key={e.id} className="border-t py-2.5">
                <Link href={readHref({ ...e.passage, verse: e.passage.verseStart })} className="link tap">
                  {e.name}
                </Link>{" "}
                <span className="small num dim">{yearLabel(e.year)}</span>
                <p className="small dim mt-0.5">{e.description}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {journeys.length > 0 && (
        <>
          <h2 className="mt-6 text-[1.2rem]">{journey ? "Other journeys through here" : "Journeys through here"}</h2>
          <ul>
            {journeys.map((j) => (
              <li key={j.id}>
                <button className="link min-h-(--tap) text-left" onClick={() => onJourney(j)}>
                  {j.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Elsewhere walkthrough={walkthrough} />
    </article>
  );
}
