"use client";

import { useEffect, useRef, useState } from "react";
import type { MapHandle, MapLayers } from "./BibleMap";

const KEY = "ss-atlas-layers";
const ALL_ON: MapLayers = { labels: true, modernNames: true, borders: true };

const LAYERS: Array<[keyof MapLayers, string, string]> = [
  ["labels", "Names in the Bible", "Places, lands and seas"],
  ["modernNames", "Modern cities", ""],
  ["borders", "Modern borders", ""],
];

/** What the map shows, kept for the next visit. */
export function useMapLayers() {
  const [layers, setLayers] = useState(ALL_ON);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      setLayers({
        labels: saved.labels !== false,
        modernNames: saved.modernNames !== false,
        borders: saved.borders !== false,
      });
    } catch {
      // Keep everything on.
    }
  }, []);
  const change = (patch: Partial<MapLayers>) => {
    const next = { ...layers, ...patch };
    setLayers(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Not saved, but still switched.
    }
  };
  return [layers, change] as const;
}

export function MapControls({
  map,
  layers,
  onChange,
}: {
  map: React.RefObject<MapHandle | null>;
  layers: MapLayers;
  onChange: (patch: Partial<MapLayers>) => void;
}) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  return (
    <>
      <div className="absolute right-3 top-3 z-10 flex items-start gap-2">
        {/* On a phone the menu hangs from all of the buttons, or it would reach past the left edge. */}
        <div
          ref={menu}
          className="sm:relative"
          onKeyDown={(e) => {
            if (e.key !== "Escape" || !open) return;
            setOpen(false);
            menu.current?.querySelector("button")?.focus();
          }}
        >
          <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
            Layers
          </button>
          {open && (
            <div className="menu right-0 top-[calc(100%+0.25rem)] w-60 px-4 py-2">
              {LAYERS.map(([key, label, hint]) => (
                <label key={key} className="flex min-h-(--tap) cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={layers[key]}
                    onChange={(e) => onChange({ [key]: e.target.checked })}
                  />
                  <span>
                    {label}
                    {hint && <span className="small faint block">{hint}</span>}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
        <button className="btn" onClick={() => map.current?.overview()}>
          Overview
        </button>
        <div className="flex">
          <button
            className="btn w-(--tap) !rounded-r-none !px-0 text-[1.2rem]"
            aria-label="Zoom out"
            onClick={() => map.current?.zoomBy(1 / 1.6)}
          >
            −
          </button>
          <button
            className="btn -ml-px w-(--tap) !rounded-l-none !px-0 text-[1.2rem]"
            aria-label="Zoom in"
            onClick={() => map.current?.zoomBy(1.6)}
          >
            +
          </button>
        </div>
      </div>
      <p className="map-credit">
        <a href="https://www.naturalearthdata.com" className="tap">Natural Earth</a>,{" "}
        <a href="https://www.openbible.info/geo/" className="tap">OpenBible.info</a>
      </p>
    </>
  );
}
