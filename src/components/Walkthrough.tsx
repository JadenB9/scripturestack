"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LOCATION_BY_ID } from "@/lib/data/locations";
import { ERA_ORDER, WALKTHROUGH, type WalkthroughEra, type WalkthroughStop } from "@/lib/data/walkthrough";
import { getJson, useJson } from "@/lib/use-json";
import { parseReference, readHref, refLabel } from "@/lib/reference";
import { yearLabel } from "@/lib/year";
import { BibleMap, type Focus, type MapHandle, type MapPlace } from "./BibleMap";
import { MapControls, useMapLayers } from "./MapControls";

const PACES = [
  ["Slow", 14000],
  ["Normal", 9000],
  ["Fast", 5000],
] as const;
const LAST = WALKTHROUGH.length - 1;
const NO_PLACE = "somewhere";

type Loaded = { verses: Array<{ verse: number; text: string }> };

function placeOf(stop: WalkthroughStop): MapPlace {
  const at = LOCATION_BY_ID.get(stop.locationId ?? "");
  if (at) return at;
  const [lon, lat] = stop.fallbackLonLat!;
  return { id: NO_PLACE, name: stop.title, lon, lat };
}

export function Walkthrough() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pace, setPace] = useState<number>(9000);
  const [era, setEra] = useState<WalkthroughEra | "">("");
  const [layers, setLayers] = useMapLayers();
  const map = useRef<MapHandle>(null);
  const strip = useRef<HTMLDivElement>(null);
  const passage = useRef<HTMLDivElement>(null);

  const stop = WALKTHROUGH[index];
  const place = useMemo(() => placeOf(stop), [stop]);
  const mapPlaces = useMemo(() => (place.id === NO_PLACE ? [] : [place]), [place]);
  const focus = useMemo<Focus>(
    () => ({ points: [[place.lon, place.lat]], zoom: place.id === NO_PLACE ? 0.1 : 0.2 }),
    [place],
  );
  const known = LOCATION_BY_ID.get(stop.locationId ?? "");
  const highlightAt = parseReference(stop.highlightRef);
  const { data, failed, retry } = useJson<Loaded>(`/api/walkthrough/${stop.id}`);

  const go = useCallback((i: number) => {
    const to = Math.max(0, Math.min(LAST, i));
    setIndex(to);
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

  useEffect(() => {
    passage.current?.scrollTo({ top: 0 });
    strip.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
    if (index < LAST) getJson(`/api/walkthrough/${WALKTHROUGH[index + 1].id}`).catch(() => {});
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
      const el = e.target as HTMLElement;
      if (
        /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      // Space already presses the button or link that has the focus.
      if (e.key === " " && /^(BUTTON|A)$/.test(el.tagName)) return;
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

  return (
    <div className="flex flex-col lg:h-[calc(100dvh-57px)] lg:min-h-[620px]">
      <h1 className="sr-only">Walkthrough: the Bible in the order it happened</h1>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative h-[34dvh] min-h-[230px] border-b lg:h-auto lg:flex-1 lg:border-0">
          <BibleMap
            ref={map}
            label={`Map, showing ${known ? known.name : "no exact place"}`}
            places={mapPlaces}
            selected={place.id}
            focus={focus}
            layers={layers}
          />
          <MapControls map={map} layers={layers} onChange={setLayers} />
        </div>

        <section
          aria-live={playing ? "off" : "polite"}
          className="flex min-h-0 flex-col border-[var(--ink)] lg:w-[27rem] lg:shrink-0 lg:border-l"
        >
          <div ref={passage} className="flex-1 overflow-y-auto px-5 pb-6 pt-5 sm:px-6">
            <p className="dim">
              {yearLabel(stop.year)}, {known ? `${known.name}` : "place unknown"}
              {known?.modernName && !known.modernName.startsWith(known.name) && (
                <span className="faint"> (today {known.modernName.split(",")[0]})</span>
              )}
            </p>
            <h2 className="mt-1 text-[2rem]">{stop.title}</h2>
            <p className="mt-2">{stop.summary}</p>
            <blockquote className="serif red mt-5 text-[1.45rem] leading-[1.4]">
              “{stop.highlight.replace(/^[“‘]|[”’]$/g, "").replace(/[,;]$/, "")}”{" "}
              {highlightAt && (
                <Link
                  href={readHref(highlightAt)}
                  className="link small whitespace-nowrap font-[family-name:var(--sans)]"
                >
                  {stop.highlightRef}
                </Link>
              )}
            </blockquote>
            <div className="serif mt-5 border-t pt-4 text-[1.1rem] leading-[1.6]">
              {data ? (
                data.verses.map((v) => (
                  <span key={v.verse}>
                    <sup className="vn num">{v.verse}</sup>
                    {v.text}{" "}
                  </span>
                ))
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
            <p className="mt-4">
              <Link href={readHref({ ...stop.passage, verse: stop.passage.verseStart })} className="link py-2">
                Read all of {refLabel({ book: stop.passage.book, chapter: stop.passage.chapter })}
              </Link>
            </p>
          </div>
          <div className="flex items-center gap-2 border-t bg-[var(--paper)] px-5 py-3 max-lg:sticky max-lg:bottom-0 sm:px-6">
            <button className="btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous event">
              ‹
            </button>
            <button className="btn btn-main min-w-[5.25rem]" onClick={() => setPlaying(!playing)}>
              {playing ? "Pause" : "Play"}
            </button>
            <button className="btn" onClick={() => go(index + 1)} disabled={index === LAST} aria-label="Next event">
              ›
            </button>
            <select aria-label="Pace" value={pace} onChange={(e) => setPace(Number(e.target.value))} className="h-10">
              {PACES.map(([name, ms]) => (
                <option key={ms} value={ms}>
                  {name}
                </option>
              ))}
            </select>
            <span className="num dim ml-auto whitespace-nowrap">
              {index + 1} of {LAST + 1}
            </span>
          </div>
        </section>
      </div>

      <div className="flex items-stretch border-t border-[var(--ink)]">
        <label className="shrink-0 self-center px-3 max-sm:hidden">
          <span className="sr-only">Show only</span>
          <select
            value={era}
            onChange={(e) => setEra(e.target.value as WalkthroughEra | "")}
            className="h-10 max-w-[10rem]"
          >
            <option value="">All periods</option>
            {ERA_ORDER.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <div ref={strip} className="flex flex-1 overflow-x-auto">
          {ERA_ORDER.filter((name) => !era || era === name).map((name) => (
            <div key={name} className="shrink-0 border-l">
              <button
                className={`serif block h-10 w-full lg:h-8 whitespace-nowrap px-2.5 text-left italic hover:text-[var(--red)] ${stop.era === name ? "red" : ""}`}
                onClick={() => go(WALKTHROUGH.findIndex((s) => s.era === name))}
              >
                {name}
              </button>
              <ol className="flex">
                {WALKTHROUGH.map((s, i) =>
                  s.era === name ? (
                    <li key={s.id}>
                      <button
                        onClick={() => go(i)}
                        aria-current={i === index ? "step" : undefined}
                        className="small block h-10 whitespace-nowrap border-t px-2.5 hover:text-[var(--red)] aria-[current]:border-[var(--ink)] aria-[current]:bg-[var(--ink)] aria-[current]:text-[var(--paper)]"
                      >
                        {s.title}
                      </button>
                    </li>
                  ) : null,
                )}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
