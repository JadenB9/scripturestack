"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "@/app/atlas.css";
import { LOCATION_BY_ID } from "@/lib/data/locations";
import { ERA_ORDER, WALKTHROUGH, type WalkthroughEra } from "@/lib/data/walkthrough";
import { modernName } from "@/lib/modern-name";
import { getJson, useJson } from "@/lib/use-json";
import { parseReference, readHref, refLabel } from "@/lib/reference";
import { yearLabel } from "@/lib/year";
import { BibleMap, type Focus, type MapHandle, type MapRoute } from "./BibleMap";
import { MapControls, useMapLayers } from "./MapControls";
import { Chevron, smoothly, steppingKey } from "./steps";

const PACES = [
  ["Slow", 14000],
  ["Normal", 9000],
  ["Fast", 5000],
] as const;
const LAST = WALKTHROUGH.length - 1;
/** Verses shown before the reader asks for the rest */
const FIRST_VERSES = 6;

type Loaded = { verses: Array<{ verse: number; text: string }> };

/** The stops that have a place, with their number in the whole walkthrough */
const PLACED = WALKTHROUGH.flatMap((s, index) => {
  const place = LOCATION_BY_ID.get(s.locationId ?? "");
  return place ? [{ index, place }] : [];
});
const PLACES = [...new Set(PLACED.map((p) => p.place))];

/**
 * One view for each part of the story, always wide enough to see where in the
 * Bible lands it plays. The map keeps still from stop to stop and moves when
 * the story does.
 */
const frame = (west: number, south: number, east: number, north: number): Focus => ({
  points: [
    [west, south],
    [east, north],
  ],
});
const NEAR_EAST = frame(29.8, 29.4, 48, 40.4);
const EGYPT = frame(30, 28.2, 37.5, 33);
const CANAAN = frame(33, 30.4, 37.6, 33.8);
const MEDITERRANEAN = frame(11.5, 31, 37.5, 42);
const FRAMES: Record<WalkthroughEra, Focus> = {
  Primeval: NEAR_EAST,
  Patriarchs: NEAR_EAST,
  "Egypt & Exodus": EGYPT,
  Conquest: CANAAN,
  Judges: CANAAN,
  "United Kingdom": CANAAN,
  "Divided Kingdom": CANAAN,
  Exile: NEAR_EAST,
  Return: NEAR_EAST,
  Intertestamental: CANAAN,
  Christ: CANAAN,
  Church: MEDITERRANEAN,
};

/** A line of the text, to stand in quotation marks: speech inside it gets single ones. */
function quoted(line: string) {
  const speech = line.startsWith("“") && line.indexOf("”") === line.length - 1 ? line.slice(1, -1) : line;
  return speech.replace(/[,;]$/, "").replaceAll("“", "‘").replaceAll("”", "’");
}

export function Walkthrough() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pace, setPace] = useState<number>(9000);
  const [reading, setReading] = useState(false);
  const [all, setAll] = useState(false);
  const [layers, setLayers] = useMapLayers();
  const map = useRef<MapHandle>(null);
  const way = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLElement>(null);

  const stop = WALKTHROUGH[index];
  const next = WALKTHROUGH[index + 1];
  const place = LOCATION_BY_ID.get(stop.locationId ?? "");
  const highlightAt = parseReference(stop.highlightRef);
  const chapter = { book: stop.passage.book, chapter: stop.passage.chapter };
  const { data, failed, retry } = useJson<Loaded>(reading ? `/api/walkthrough/${stop.id}` : null);
  const verses = data?.verses ?? [];
  const rest = verses.length - FIRST_VERSES;

  const route = useMemo((): MapRoute => {
    const at = PLACED.findIndex((p) => p.index === index);
    return {
      trail: true,
      // Between two marks while the place of an event is not known
      at: at >= 0 ? at : PLACED.filter((p) => p.index < index).length - 0.5,
      stops: PLACED.map((p) => ({ place: p.place, number: p.index + 1 })),
    };
  }, [index]);

  const go = useCallback((i: number) => {
    const to = Math.max(0, Math.min(LAST, i));
    setIndex(to);
    setReading(false);
    setAll(false);
    history.replaceState(history.state, "", `#${WALKTHROUGH[to].id}`);
  }, []);

  // A link to one event: /walkthrough#gideon
  useEffect(() => {
    const read = () => {
      const at = WALKTHROUGH.findIndex((s) => `#${s.id}` === window.location.hash);
      if (at >= 0) setIndex(at);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // The current stop stands near the left, so that what comes next is in view.
  const placed = useRef(false);
  useEffect(() => {
    const line = way.current;
    const here = line?.querySelector<HTMLElement>("li[data-current]");
    if (line && here) {
      const left = here.getBoundingClientRect().left - line.getBoundingClientRect().left + line.scrollLeft;
      line.scrollTo({ left: left - line.clientWidth * 0.22, behavior: placed.current ? smoothly() : "auto" });
      placed.current = true;
    }
    text.current?.scrollTo({ top: 0 });
    // On a phone the page scrolls instead of the text, and the new event starts at the top.
    if (text.current && getComputedStyle(text.current).overflowY !== "auto") {
      const top = text.current.closest(".walk")!.getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top });
    }
    // Ready before the reader asks for it
    getJson(`/api/walkthrough/${WALKTHROUGH[index].id}`).catch(() => {});
  }, [index]);

  useEffect(() => {
    if (!playing) return;
    if (index === LAST) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => go(index + 1), pace);
    return () => clearTimeout(timer);
  }, [playing, index, pace, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!steppingKey(e)) return;
      // Space already presses the button or link that has the focus.
      if (e.key === " " && /^(BUTTON|A|SUMMARY)$/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "ArrowRight" || e.key === "j" || e.key === " ") {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === "ArrowLeft" || e.key === "k") {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "p") setPlaying((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  // The focus goes along when the arrow keys are used on the line of stops.
  useEffect(() => {
    if (way.current?.contains(document.activeElement))
      way.current.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true });
  }, [index]);

  /** A click on the map goes to the nearest event at that place, onwards first. */
  const onMap = (id: string) => {
    const here = PLACED.filter((p) => p.place.id === id).map((p) => p.index);
    const to = here.find((i) => i > index) ?? here[here.length - 1];
    if (to !== undefined) go(to);
  };

  return (
    <div className="walk" data-playing={playing || undefined}>
      <h1 className="sr-only">Walkthrough: the Bible in the order it happened</h1>
      <div className="walk-top">
        <div className="walk-map">
          <BibleMap
            ref={map}
            label={`Map, showing ${place ? place.name : "no exact place"}`}
            places={PLACES}
            selected={place?.id}
            onSelect={onMap}
            route={route}
            focus={FRAMES[stop.era]}
            ping={place}
            tip={
              place && (
                <>
                  <p className="map-tip-title serif">{place.name}</p>
                  {place.modernName && <p className="map-tip-line">{modernName(place)}</p>}
                </>
              )
            }
            layers={layers}
          />
          <MapControls map={map} layers={layers} onChange={setLayers} />
          {!place && <p className="walk-note">{stop.placeNote ?? "Nobody knows the place of this event."}</p>}
        </div>

        <section ref={text} aria-live={playing ? "off" : "polite"} className="walk-text">
          <p className="dim flex justify-between gap-4">
            <span>
              {yearLabel(stop.year)}
              {place && `, ${place.name}`}
            </span>
            <span className="num shrink-0 beside:hidden">
              {index + 1} of {LAST + 1}
            </span>
          </p>
          <h2 className="mt-1 text-[1.9rem]">{stop.title}</h2>
          <p className="mt-2">{stop.summary}</p>
          {place && stop.placeNote && <p className="small dim mt-2">{stop.placeNote}</p>}
          <blockquote className="walk-key">
            “{quoted(stop.highlight)}”
            {highlightAt && (
              <cite>
                <Link href={readHref(highlightAt)} className="link inline-block py-1 pointer-coarse:py-2.5">
                  {stop.highlightRef}
                </Link>
              </cite>
            )}
          </blockquote>

          <button className="btn mt-5" aria-expanded={reading} onClick={() => setReading(!reading)}>
            {reading ? "Close the passage" : "Read the passage"}
          </button>
          {reading && (
            <div className="walk-verses">
              {data ? (
                <>
                  {verses.slice(0, all || rest < 3 ? undefined : FIRST_VERSES).map((v) => (
                    <p key={v.verse}>
                      <sup className="vn num">{v.verse}</sup>
                      {v.text}
                    </p>
                  ))}
                  {!all && rest >= 3 && (
                    <button
                      className="link mt-2 min-h-(--tap) font-[family-name:var(--sans)] text-base"
                      onClick={() => setAll(true)}
                    >
                      Show {rest} more verses
                    </button>
                  )}
                </>
              ) : failed ? (
                <span className="font-[family-name:var(--sans)] text-base">
                  The passage didn’t load.{" "}
                  <button className="link" onClick={retry}>
                    Try again
                  </button>
                </span>
              ) : (
                <span className="faint">Loading</span>
              )}
            </div>
          )}
          <ul className="mt-4">
            <li>
              <Link
                href={readHref({ ...stop.passage, verse: stop.passage.verseStart })}
                className="link inline-block py-2 pointer-coarse:py-2.5"
              >
                Read all of {refLabel(chapter)}
              </Link>
            </li>
            {place && (
              <li>
                <Link href={`/atlas?place=${place.id}`} className="link inline-block py-2 pointer-coarse:py-2.5">
                  {place.name} in the atlas
                </Link>
              </li>
            )}
            <li>
              <Link href="/timeline" className="link inline-block py-2 pointer-coarse:py-2.5">
                The timeline
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <div className="walk-foot">
        <div className="walk-controls">
          <button className="btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous event">
            <Chevron back />
            <span className="max-lg:hidden">Previous</span>
          </button>
          <button
            className="btn"
            onClick={() => (index === LAST && !playing ? (go(0), setPlaying(true)) : setPlaying(!playing))}
            aria-label={playing ? "Pause" : "Play"}
          >
            <svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true">
              <path d={playing ? "M1 1h4v12H1zM8 1h4v12H8z" : "M1.5 1v12L12 7z"} fill="currentColor" />
            </svg>
            <span className="max-lg:hidden">{playing ? "Pause" : "Play"}</span>
          </button>
          <select
            aria-label="Speed"
            className="walk-speed"
            value={pace}
            onChange={(e) => setPace(Number(e.target.value))}
          >
            {PACES.map(([name, ms]) => (
              <option key={ms} value={ms}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Go to a period"
            value={stop.era}
            onChange={(e) => go(WALKTHROUGH.findIndex((s) => s.era === e.target.value))}
            className="stacked:hidden"
          >
            {ERA_ORDER.filter((name) => WALKTHROUGH.some((s) => s.era === name)).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <p className="num whitespace-nowrap text-center stacked:hidden">
            {index + 1} of {LAST + 1}
          </p>
          {next ? (
            <button className="btn btn-main step-next" onClick={() => go(index + 1)}>
              <span className="line-clamp-2">Next: {next.title}</span>
              <Chevron />
            </button>
          ) : (
            <button className="btn btn-main step-next" onClick={() => go(0)}>
              Back to the start
            </button>
          )}
        </div>
        <div ref={way} className="way" role="group" aria-label="All events in order">
          {ERA_ORDER.map((name) => {
            const stops = WALKTHROUGH.map((s, i) => ({ ...s, i })).filter((s) => s.era === name);
            if (!stops.length) return null;
            return (
              <section key={name} className="way-era" data-current={stop.era === name || undefined}>
                <h2>{name}</h2>
                <ol>
                  {stops.map(({ i, ...s }) => (
                    <li
                      key={s.id}
                      data-passed={i < index || undefined}
                      data-current={i === index || undefined}
                      data-next={i === index + 1 || undefined}
                    >
                      <button
                        onClick={() => go(i)}
                        tabIndex={i === index ? 0 : -1}
                        aria-current={i === index ? "step" : undefined}
                      >
                        <span className="way-number num">{i + 1}</span>
                        <span className="way-title">{s.title}</span>
                        <span className="way-year num">{yearLabel(s.year)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
