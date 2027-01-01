"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import type { WallData, WallItem } from "@/lib/data/wall/light";
import type { Certainty } from "@/lib/data/wall/types";
import type { WallTexts } from "@/lib/data/wall/texts";
import { MAPPED_TO } from "./flow";

const SURE: Record<Certainty, string> = {
  day: "The day is known.",
  year: "The year is well attested.",
  about: "The date is an estimate.",
  traditional: "This is the traditional date.",
  debated: "Scholars give different dates.",
};
const BANDS: Record<string, string> = { bible: "The Bible", church: "The church" };
const yearsIn = (year: number) => (year < 0 ? year : year - 1) + 4004;

/** Focus stays inside, Escape closes, the arrows go to the next one. */
function useDialog(id: string, close: () => void, step?: (by: number) => void) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus({ preventScroll: true }), [id]);
  useEffect(() => {
    const onKey = (k: KeyboardEvent) => {
      if (k.key === "Escape") close();
      else if (k.key === "ArrowRight" && step) step(1);
      else if (k.key === "ArrowLeft" && step) step(-1);
      else if (k.key === "Tab" && box.current) {
        const stops = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)")];
        const [first, last] = [stops[0], stops[stops.length - 1]];
        const here = document.activeElement;
        if (k.shiftKey && (here === first || here === box.current)) last.focus();
        else if (!k.shiftKey && here === last) first.focus();
        else return;
      } else return;
      k.preventDefault();
      k.stopPropagation();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [close, step]);
  return box;
}

const CloseButton = ({ close }: { close: () => void }) => (
  <button onClick={close} className="wall-pop-x" aria-label="Close">
    <span aria-hidden="true">Close</span>
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.5" />
  </svg>
  </button>
);

type Props = {
  id: string;
  data: WallData;
  items: Map<string, WallItem>;
  texts: WallTexts | undefined;
  /** In place of a text that isn't there yet */
  waiting: ReactNode;
  close: () => void;
  step: (by: number) => void;
  go: (id: string) => void;
};

export function Popup({ id, data, items, texts, waiting, close, step, go }: Props) {
  const e = items.get(id)!;
  const t = texts?.events[id];
  const body = useRef<HTMLDivElement>(null);
  const i = data.items.indexOf(e);
  const box = useDialog(id, close, step);

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [id]);

  /* Meanwhile: the nearest event of each other band, no further off than the time allows */
  const meanwhile = useMemo(() => {
    const reach = e.at < 2500 ? 120 : e.at < 4000 ? 70 : e.at < 5500 ? 45 : 15;
    const best = new Map<string, WallItem>();
    for (const o of data.items) {
      if (o.band === e.band || Math.abs(o.at - e.at) > reach) continue;
      const was = best.get(o.band);
      if (!was || Math.abs(o.at - e.at) < Math.abs(was.at - e.at)) best.set(o.band, o);
    }
    return [...best.values()]
      .sort((a, b) => Math.abs(a.at - e.at) - Math.abs(b.at - e.at))
      .slice(0, 5)
      .sort((a, b) => a.at - b.at);
  }, [data.items, e]);
  const alive = data.lines.filter((l) => l.kind !== "book" && l.from <= e.at && l.to >= e.at).slice(0, 8);
  const powers = useMemo(
    () =>
      data.powers
        .map((p) => {
          const pts = p.points.map(([y, a]) => [yearsIn(y), a] as const);
          const k = pts.findIndex((q) => q[0] >= e.at);
          const end = p.points[pts.length - 1];
          if (k < 0 && end[0] === MAPPED_TO) return { p, area: end[1] };
          if (k < 1) return null;
          const [a, b] = [pts[k - 1], pts[k]];
          return { p, area: a[1] + ((b[1] - a[1]) * (e.at - a[0])) / (b[0] - a[0] || 1) };
        })
        .filter((r) => r !== null)
        .sort((a, b) => b.area - a.area)
        .slice(0, 5)
        .map((r) => r.p.name),
    [data.powers, e.at],
  );
  const river = data.rivers.find((r) => r.band === e.band);
  const pic = t?.picture;

  return (
    <div className="wall-pop-back" onPointerDown={(k) => k.target === k.currentTarget && close()}>
      <div ref={box} className="wall-pop" role="dialog" aria-modal="true" aria-labelledby="wall-pop-name" tabIndex={-1} data-band={e.band}>
        <div className="wall-pop-bar">
          <span className="wall-pop-band">
            <i data-band={e.band} />
            {BANDS[e.band] ?? river?.name}
          </span>
          <button onClick={() => step(-1)} disabled={i <= 0}>
            Previous
          </button>
          <button onClick={() => step(1)} disabled={i >= data.items.length - 1}>
            Next
          </button>
          <CloseButton close={close} />
        </div>
        <div ref={body} className="wall-pop-body">
          <figure data-tall={e.aspect < 0.95 || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={id} src={`/timeline/l/${id}.webp`} alt={pic?.title ?? ""} width={pic?.w} height={pic?.h} />
            {pic && (
              <figcaption>
                {pic.title}. {[KIND[pic.kind], pic.author, pic.made].filter(Boolean).join(", ")}.{" "}
                <a href={pic.page} target="_blank" rel="noreferrer">
                  {pic.license === "public domain" ? "Public domain" : pic.license}
                </a>
                {pic.cropped ? ", cropped." : "."}
              </figcaption>
            )}
          </figure>
          <div className="wall-pop-text">
            <h2 id="wall-pop-name">{e.name}</h2>
            <p className="wall-pop-when">
              <b>{t?.when ?? e.label}</b> {t && SURE[t.sure]}
            </p>
            <p>{t?.text ?? waiting}</p>
            {!!t?.refs.length && (
              <p className="wall-pop-refs">
                {t.refs.map((r) => (
                  <Link key={r.label} href={r.href} className="link">
                    {r.label}
                  </Link>
                ))}
                {t.place && (
                  <Link href={`/atlas?place=${t.place}`} className="link">
                    On the map
                  </Link>
                )}
              </p>
            )}
            {t?.covenant && (
              <p className="wall-pop-cov">
                <b>{t.covenant.name}.</b> {t.covenant.promise} Sign: {t.covenant.sign}.
              </p>
            )}
            {meanwhile.length > 0 && (
              <>
                <h3>Around the same time</h3>
                <ul>
                  {meanwhile.map((o) => (
                    <li key={o.id}>
                      <button onClick={() => go(o.id)}>
                        <i data-band={o.band} />
                        <span>{o.label}</span>
                        <span>{o.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {(alive.length > 0 || powers.length > 0) && (
              <p className="wall-pop-more">
                {alive.length > 0 && (
                  <>
                    <b>People of the time:</b> {alive.map((l) => l.name).join(", ")}.{" "}
                  </>
                )}
                {powers.length > 0 && (
                  <>
                    <b>Powers of the time:</b> {powers.join(", ")}.
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const yearText = (y: number) => (y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : String(y));

/** A life, a reign, or the years a book was written in. */
export function LinePopup({ id, data, texts, waiting, close, go }: Pick<Props, "id" | "data" | "texts" | "waiting" | "close"> & { go: (id: string) => void }) {
  const l = data.lines.find((x) => x.id === id)!;
  const t = texts?.lines[id];
  const box = useDialog(id, close);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [id]);
  const book = l.kind === "book";
  const near = data.lines.filter((o) => o !== l && o.from < l.to && o.to > l.from && (o.kind === "book") === book).slice(0, 14);
  return (
    <div className="wall-pop-back" onPointerDown={(k) => k.target === k.currentTarget && close()}>
      <div ref={box} className="wall-pop wall-pop-small" role="dialog" aria-modal="true" aria-labelledby="wall-pop-name" tabIndex={-1}>
        <div className="wall-pop-bar">
          <span className="wall-pop-band">{LINE[l.kind]}</span>
          <CloseButton close={close} />
        </div>
        <div ref={body} className="wall-pop-text">
          <h2 id="wall-pop-name">{l.name}</h2>
          <p className="wall-pop-when">
            {book ? "Written " : ""}
            {t?.about ? "about " : ""}
            {yearText(l.year)}
            {l.year === l.end ? "" : ` to ${yearText(l.end)}`}
          </p>
          <p>{t?.text ?? waiting}</p>
          {!!t?.refs.length && (
            <p className="wall-pop-refs">
              {t.refs.map((r) => (
                <Link key={r.label} href={r.href} className="link">
                  {r.label}
                </Link>
              ))}
            </p>
          )}
          {near.length > 0 && (
            <>
              <h3>{book ? "Written in the same years" : "In the same years"}</h3>
              <p className="wall-pop-near">
                {near.map((o) => (
                  <button key={o.id} onClick={() => go(o.id)}>
                    {o.name}
                  </button>
                ))}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const LINE: Record<WallData["lines"][number]["kind"], string> = {
  patriarch: "A life",
  leader: "A life",
  prophet: "A prophet",
  church: "A life",
  judah: "Ruled Judah",
  israel: "Ruled Israel",
  ruler: "A ruler",
  book: "A book",
};
const KIND: Record<string, string> = {
  painting: "Painting",
  engraving: "Print",
  drawing: "Drawing",
  manuscript: "Manuscript",
  artifact: "",
  place: "Photo",
  photo: "Photo",
  map: "Map",
};
