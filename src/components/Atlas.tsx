"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type Journey,
  JOURNEYS,
  type Location,
  LOCATION_BY_ID,
  LOCATIONS,
  type Period,
  PERIOD_DATES,
} from "@/lib/data/locations";
import { TIMELINE_EVENTS } from "@/lib/data/timeline";
import { parseReference, readHref, refLabel } from "@/lib/reference";
import { yearLabel, yearSpan } from "@/lib/year";
import { BibleMap, type Focus, type MapHandle } from "./BibleMap";
import { MapControls, useMapLayers } from "./MapControls";
import { Pick, SearchField } from "./Pick";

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
const EVENTS = TIMELINE_EVENTS.filter((e) => e.locationId).sort((a, b) => a.year - b.year);
const LAND: Focus = {
  points: [
    [34.2, 30.9],
    [36, 33.4],
  ],
};

const around = (places: Location[]): Focus => (places.length ? { points: places.map((p) => [p.lon, p.lat]) } : LAND);
const near = (place: Location): Focus => ({ points: [[place.lon, place.lat]], zoom: 0.55 });

export function Atlas() {
  const [tab, setTab] = useState<Tab>("places");
  const [period, setPeriod] = useState<Period | "">("");
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<Location | null>(null);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [focus, setFocus] = useState<Focus>(LAND);
  const [layers, setLayers] = useMapLayers();
  const map = useRef<MapHandle>(null);
  const panel = useRef<HTMLDivElement>(null);

  // /atlas?place=corinth and /atlas?journey=paul-2
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const asked = LOCATION_BY_ID.get(q.get("place") ?? "");
    const way = JOURNEYS.find((j) => j.id === q.get("journey"));
    if (way) showJourney(way);
    if (asked) showPlace(asked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const address = (at: Location | null, way: Journey | null) => {
    const q = new URLSearchParams();
    if (way) q.set("journey", way.id);
    if (at) q.set("place", at.id);
    history.replaceState(history.state, "", window.location.pathname + (q.size ? `?${q}` : ""));
    panel.current?.scrollTo({ top: 0 });
    if (window.innerWidth < 1024) window.scrollTo({ top: 0 });
  };
  const showPlace = (at: Location) => {
    setPlace(at);
    setFocus(near(at));
    setJourney((way) => {
      const keep = way?.routeLocationIds.includes(at.id) ? way : null;
      address(at, keep);
      return keep;
    });
  };
  const showJourney = (way: Journey) => {
    setJourney(way);
    setPlace(null);
    setTab("journeys");
    setPeriod("");
    setFocus(around(way.routeLocationIds.map((id) => LOCATION_BY_ID.get(id)!)));
    address(null, way);
  };
  const back = () => {
    if (place && journey) return showJourney(journey);
    setPlace(null);
    setJourney(null);
    address(null, null);
  };
  const choosePeriod = (p: Period | "") => {
    setPeriod(p);
    setPlace(null);
    setJourney(null);
    address(null, null);
    setFocus(p ? around(LOCATIONS.filter((l) => l.periods.includes(p))) : LAND);
  };

  const route = useMemo(() => journey?.routeLocationIds.map((id) => LOCATION_BY_ID.get(id)!), [journey]);
  const shown = useMemo(
    // Places that matter in more periods come first, so they win when names would overlap.
    () =>
      (journey
        ? [...new Set(route)]
        : LOCATIONS.filter((l) => !period || l.periods.includes(period) || l === place)
      ).sort((a, b) => b.periods.length - a.periods.length),
    [journey, route, period, place],
  );

  const q = query.trim().toLowerCase();
  const places = LOCATIONS.filter(
    (l) =>
      (!period || l.periods.includes(period)) && (!q || `${l.name} ${l.modernName ?? ""}`.toLowerCase().includes(q)),
  ).sort((a, b) => a.name.localeCompare(b.name));
  const journeys = JOURNEYS.filter(
    (j) => (!period || j.period === period) && (!q || `${j.name} ${j.description}`.toLowerCase().includes(q)),
  );
  const events = EVENTS.filter((e) => {
    const at = LOCATION_BY_ID.get(e.locationId!)!;
    const inPeriod = !period || (e.year >= PERIOD_DATES[period].from && e.year <= PERIOD_DATES[period].to);
    return inPeriod && (!q || `${e.name} ${e.description} ${at.name}`.toLowerCase().includes(q));
  });
  const count = { places: places.length, journeys: journeys.length, events: events.length };

  return (
    <div className="flex flex-col lg:h-[calc(100dvh-57px)] lg:min-h-[560px] lg:flex-row-reverse">
      <div className="relative h-[52dvh] min-h-[300px] border-b lg:h-auto lg:flex-1 lg:border-0">
        <BibleMap
          ref={map}
          label="Map of the lands of the Bible. Drag or use the arrow keys to move, plus and minus to zoom."
          places={shown}
          selected={place?.id}
          onSelect={(id) => showPlace(LOCATION_BY_ID.get(id)!)}
          route={route}
          focus={focus}
          layers={layers}
        />
        <MapControls map={map} layers={layers} onChange={setLayers} />
      </div>

      <div
        ref={panel}
        className="overflow-y-auto border-[var(--ink)] px-5 pb-10 pt-5 lg:w-[23.5rem] lg:shrink-0 lg:border-r"
      >
        {place || journey ? (
          <>
            <button className="link mb-3 min-h-[40px]" onClick={back}>
              {place && journey
                ? journey.name
                : tab === "places"
                  ? "All places"
                  : tab === "journeys"
                    ? "All journeys"
                    : "All events"}
            </button>
            {place ? (
              <PlaceEntry place={place} onJourney={showJourney} current={journey} />
            ) : (
              <JourneyEntry journey={journey!} onPlace={showPlace} />
            )}
          </>
        ) : (
          <>
            <h1 className="text-[1.9rem]">Atlas</h1>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <Pick
                label="Period"
                value={period}
                onChange={choosePeriod}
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
                <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                  {name} <span className="num faint">{count[id]}</span>
                </button>
              ))}
            </div>
            <div role="tabpanel">
              <ul>
                {tab === "places" &&
                  places.map((l) => <Row key={l.id} title={l.name} note={l.modernName} onClick={() => showPlace(l)} />)}
                {tab === "journeys" &&
                  journeys.map((j) => (
                    <Row
                      key={j.id}
                      title={j.name}
                      note={j.dateLabel.replace("–", " to ")}
                      onClick={() => showJourney(j)}
                    />
                  ))}
                {tab === "events" &&
                  events.map((e) => (
                    <Row
                      key={e.id}
                      title={e.name}
                      note={`${yearLabel(e.year)}, ${LOCATION_BY_ID.get(e.locationId!)!.name}`}
                      onClick={() => showPlace(LOCATION_BY_ID.get(e.locationId!)!)}
                    />
                  ))}
                {!count[tab] && (
                  <li className="py-4">
                    Nothing here{q ? ` for “${query}”` : " from this period"}.{" "}
                    <button className="link" onClick={() => (setQuery(""), choosePeriod(""))}>
                      Show all
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ title, note, onClick }: { title: string; note?: string; onClick: () => void }) {
  return (
    <li className="border-b">
      <button className="block w-full py-2.5 text-left hover:text-[var(--red)]" onClick={onClick}>
        {title}
        {note && <span className="small dim block">{note}</span>}
      </button>
    </li>
  );
}

function PlaceEntry({
  place,
  onJourney,
  current,
}: {
  place: Location;
  onJourney: (j: Journey) => void;
  current: Journey | null;
}) {
  const events = EVENTS.filter((e) => e.locationId === place.id);
  const journeys = JOURNEYS.filter((j) => j !== current && j.routeLocationIds.includes(place.id));
  return (
    <article>
      <h1 className="text-[1.9rem]">{place.name}</h1>
      {place.modernName && <p className="dim">Today {place.modernName.replace(" (traditional)", ", by tradition")}</p>}
      <p className="mt-3">{place.description}</p>
      <p className="small dim mt-2">
        In the Bible:{" "}
        {place.dateRange.from === place.dateRange.to
          ? yearLabel(place.dateRange.from)
          : yearSpan(place.dateRange.from, place.dateRange.to)}
        ,{" "}
        {place.periods
          .map((p) =>
            PERIOD_NAME[p].toLowerCase().replace("new testament", "New Testament").replace("exodus", "the Exodus"),
          )
          .join(", ")}
        .
      </p>
      <h2 className="mt-6 text-[1.2rem]">Passages</h2>
      <ul>
        {place.passages.map((p, i) => (
          <li key={i}>
            <Link href={readHref(p)} className="link inline-block py-1.5">
              {refLabel(p)}
            </Link>
          </li>
        ))}
      </ul>
      {events.length > 0 && (
        <>
          <h2 className="mb-1 mt-6 text-[1.2rem]">What happened here</h2>
          <ul>
            {events.map((e) => (
              <li key={e.id} className="border-t py-2.5">
                <Link href={readHref({ ...e.passage, verse: e.passage.verseStart })} className="link">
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
          <h2 className="mt-6 text-[1.2rem]">Journeys through here</h2>
          <ul>
            {journeys.map((j) => (
              <li key={j.id}>
                <button className="link min-h-[36px] text-left" onClick={() => onJourney(j)}>
                  {j.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

function JourneyEntry({ journey, onPlace }: { journey: Journey; onPlace: (l: Location) => void }) {
  return (
    <article>
      <h1 className="text-[1.9rem]">{journey.name}</h1>
      <p className="dim">{journey.dateLabel.replace("–", " to ")}</p>
      <p className="mt-3">{journey.description}</p>
      <h2 className="mt-6 text-[1.2rem]">The way</h2>
      <ol className="route mt-1">
        {journey.routeLocationIds.map((id, i) => {
          const at = LOCATION_BY_ID.get(id)!;
          return (
            <li key={i}>
              <button className="min-h-[36px] text-left hover:text-[var(--red)]" onClick={() => onPlace(at)}>
                {at.name}
              </button>
            </li>
          );
        })}
      </ol>
      <h2 className="mt-6 text-[1.2rem]">Passages</h2>
      <ul>
        {journey.keyPassages.map((p) => {
          const ref = parseReference(p.ref);
          return (
            <li key={p.ref} className="py-1.5">
              {ref ? (
                <Link href={readHref(ref)} className="link">
                  {p.ref}
                </Link>
              ) : (
                p.ref
              )}{" "}
              <span className="dim">{p.label}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
