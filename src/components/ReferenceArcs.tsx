"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { VerseStudy } from "@/app/api/verse/[book]/[chapter]/[verse]/route";
import { BOOKS, GENRE_COLORS } from "@/lib/data/books";
import { parseReference, readHref, type Reference, refLabel } from "@/lib/reference";
import type { Pair } from "@/lib/references";
import { useJson } from "@/lib/use-json";
import counts from "../../data/xrefs/books.json";
import { Pick } from "./Pick";

const STEP = 18;
const W = BOOKS.length * STEP + 24;
const BASE = 372;
const H = BASE + 128;
const NT = BOOKS.findIndex((b) => b.testament === "NT");
const x = (book: number) => 12 + (book + 0.5) * STEP;
const MOST = Math.max(...counts.map((c) => c[2]));

const arc = (a: number, b: number) => {
  const [l, r] = a < b ? [a, b] : [b, a];
  const rx = (x(r) - x(l)) / 2;
  return `M${x(l)} ${BASE}A${rx} ${rx * 0.62} 0 0 1 ${x(r)} ${BASE}`;
};

type Side = "" | "OT" | "NT" | "across";
type VerseAt = Reference & { verse: number };

export function ReferenceArcs() {
  const [book, setBook] = useState<number | null>(null);
  const [other, setOther] = useState<number | null>(null);
  const [verse, setVerse] = useState<VerseAt | null>(null);
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const [side, setSide] = useState<Side>("");
  const [least, setLeast] = useState(100);

  // /graph?book=Isaiah and /graph?verse=Romans 8:28
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const at = parseReference(q.get("verse") ?? "");
    const b = BOOKS.findIndex((x) => x.name === q.get("book"));
    if (at?.verse) setVerse(at as VerseAt);
    else if (b >= 0) setBook(b);
  }, []);

  const show = (next: { book?: number | null; other?: number | null; verse?: VerseAt | null }) => {
    setBook(next.book ?? null);
    setOther(next.other ?? null);
    setVerse(next.verse ?? null);
    const q = new URLSearchParams();
    if (next.verse) q.set("verse", refLabel(next.verse).replace("–", "-"));
    else if (next.book != null) q.set("book", BOOKS[next.book].name);
    history.replaceState(history.state, "", window.location.pathname + (q.size ? `?${q}` : ""));
  };

  const study = useJson<VerseStudy>(
    verse ? `/api/verse/${encodeURIComponent(verse.book)}/${verse.chapter}/${verse.verse}` : null,
  );
  const links = useJson<{ pairs: Pair[] }>(
    book === null
      ? null
      : `/api/references/${encodeURIComponent(BOOKS[book].name)}${other === null ? "" : `?with=${encodeURIComponent(BOOKS[other].name)}`}`,
  );

  const arcs = useMemo(
    () =>
      counts
        .filter(([a, b, n]) => {
          if (book !== null) return a === book || b === book;
          const kind: Side = a < NT !== b < NT ? "across" : a < NT ? "OT" : "NT";
          return n >= least && (!side || kind === side);
        })
        .reverse(),
    [book, side, least],
  );
  const partners = useMemo(
    () =>
      book === null
        ? []
        : counts.filter(([a, b]) => a === book || b === book).map(([a, b, n]) => [a === book ? b : a, n] as const),
    [book],
  );
  const home = verse ? BOOKS.findIndex((b) => b.name === verse.book) : -1;
  const targets =
    verse && study.data
      ? [...new Set(study.data.references.map((r) => BOOKS.findIndex((b) => b.name === r.book)))]
      : [];

  const lookUp = (e: React.FormEvent) => {
    e.preventDefault();
    const at = parseReference(typed);
    setWrong(!at?.verse);
    if (at?.verse) show({ verse: at as VerseAt });
  };

  return (
    <>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <form onSubmit={lookUp} className="flex items-end">
          <label className="small">
            <span className="block">Verse</span>
            <input
              value={typed}
              onChange={(e) => (setTyped(e.target.value), setWrong(false))}
              placeholder="Romans 8:28"
              aria-invalid={wrong}
              className="mt-1 h-10 w-44"
            />
          </label>
          <button className="btn -ml-px h-10">Look up</button>
        </form>
        <Pick
          label="Book"
          value={book === null ? "" : BOOKS[book].name}
          onChange={(name) => show({ book: name ? BOOKS.findIndex((b) => b.name === name) : null })}
          options={[["", "All"], ...BOOKS.map((b) => [b.name, b.name] as const)]}
        />
        {book === null && !verse && (
          <>
            <Pick
              label="Between"
              value={side}
              onChange={setSide}
              options={[
                ["", "All books"],
                ["OT", "Old Testament books"],
                ["NT", "New Testament books"],
                ["across", "The two Testaments"],
              ]}
            />
            <label className="small">
              <span className="block">
                At least <span className="num">{least}</span> references
              </span>
              <input
                type="range"
                min={10}
                max={1000}
                step={10}
                value={least}
                onChange={(e) => setLeast(Number(e.target.value))}
                className="mt-1 block h-10 w-44"
              />
            </label>
          </>
        )}
        {(book !== null || verse) && (
          <button className="link h-10" onClick={() => show({})}>
            Show all books
          </button>
        )}
      </div>
      {wrong && (
        <p role="alert" className="small mt-2">
          That isn’t a verse this page can find. Write it like Romans 8:28 or 1 Cor 13:4.
        </p>
      )}

      <div className="mt-4 overflow-x-auto" tabIndex={0} role="group" aria-label="Arcs between the books of the Bible">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[960px]">
          <g fill="none">
            {!verse &&
              arcs.map(([a, b, n]) => (
                <path
                  key={`${a}-${b}`}
                  d={arc(a, b)}
                  stroke={a < NT !== b < NT ? "var(--red)" : "var(--ink)"}
                  strokeWidth={0.4 + 7 * Math.sqrt(n / MOST)}
                  opacity={
                    other !== null
                      ? a === other || b === other
                        ? 0.9
                        : 0.06
                      : book === null
                        ? 0.1 + 0.4 * Math.sqrt(n / MOST)
                        : 0.15 + 0.6 * Math.sqrt(n / MOST)
                  }
                />
              ))}
            {verse &&
              targets.map((t) =>
                t === home ? (
                  <circle key={t} cx={x(t)} cy={BASE - 9} r="8" stroke="var(--red)" strokeWidth="2" />
                ) : (
                  <path key={t} d={arc(home, t)} stroke="var(--red)" strokeWidth="2" />
                ),
              )}
          </g>
          {BOOKS.map((b, i) => {
            const on = i === book || i === home || targets.includes(i) || i === other;
            const near = book === null && !verse ? true : on || (book !== null && partners.some(([p]) => p === i));
            return (
              <g
                key={b.name}
                role="button"
                tabIndex={0}
                aria-label={b.name}
                aria-pressed={i === book}
                className="cursor-pointer hover:fill-[var(--red)]"
                fill={on ? "var(--red)" : "var(--ink)"}
                opacity={near ? 1 : 0.4}
                onClick={() => show({ book: i === book ? null : i })}
                onKeyDown={(e) =>
                  (e.key === "Enter" || e.key === " ") && (e.preventDefault(), show({ book: i === book ? null : i }))
                }
              >
                <rect x={x(i) - STEP / 2} y={BASE} width={STEP} height={H - BASE} fill="transparent" />
                <rect x={x(i) - STEP / 2 + 1} y={BASE + 1} width={STEP - 2} height="6" fill={GENRE_COLORS[b.genre]} />
                <text
                  transform={`translate(${x(i) + 4} ${BASE + 14}) rotate(90)`}
                  className="serif"
                  fontSize="13.5"
                  fontWeight={on ? 700 : 400}
                >
                  {b.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {book !== null && (
        <section className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-[18rem_1fr]">
          <div>
            <h2 className="h2">{BOOKS[book].name}</h2>
            <p className="dim mb-2">is tied most often to</p>
            <ol>
              {partners.slice(0, 12).map(([p, n]) => (
                <li key={p}>
                  <button
                    aria-pressed={p === other}
                    className="leader w-full text-left hover:text-[var(--red)] aria-pressed:text-[var(--red)]"
                    onClick={() => show({ book, other: p === other ? null : p })}
                  >
                    <span>{BOOKS[p].name}</span>
                    <span className="num">{n.toLocaleString("en-US")}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="h2 mb-3">
              {other === null
                ? "The strongest links to other books"
                : `From ${BOOKS[book].name} to ${BOOKS[other].name}`}
            </h2>
            <Status {...links} />
            {links.data && !links.data.pairs.length && (
              <p className="dim">
                Only the ten best references of each verse are kept here, and none of them join these two.
              </p>
            )}
            <ul>
              {links.data?.pairs.map((p) => (
                <li key={`${refLabel(p.from)}${p.to.label}`} className="border-t py-3">
                  <button className="link" onClick={() => show({ verse: p.from })}>
                    {refLabel(p.from)}
                  </button>
                  <span className="dim"> and </span>
                  <Link href={readHref(p.to)} className="link">
                    {p.to.label}
                  </Link>
                  <p className="serif mt-1 text-[1.08rem] leading-normal">{p.to.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {verse && (
        <section className="mt-6 max-w-[46rem]">
          <h2 className="h2 mb-3">
            <Link href={readHref(verse)} className="link">
              {refLabel(verse)}
            </Link>{" "}
            points to
          </h2>
          <Status {...study} />
          {study.data && !study.data.references.length && <p>No cross-references for this verse.</p>}
          <ul>
            {study.data?.references.map((r) => (
              <li key={r.label} className="border-t py-3">
                <Link href={readHref(r)} className="link">
                  {r.label}
                </Link>
                <button className="link small dim ml-4 min-h-[32px]" onClick={() => show({ verse: r })}>
                  Follow from here
                </button>
                <p className="serif mt-1 text-[1.08rem] leading-normal">{r.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="small faint mt-8">
        References and votes from{" "}
        <a href="https://www.openbible.info/labs/cross-references/" className="link">
          OpenBible.info
        </a>{" "}
        (CC BY).
      </p>
    </>
  );
}

function Status({ data, failed, retry }: { data?: unknown; failed: boolean; retry: () => void }) {
  if (data) return null;
  return failed ? (
    <p>
      That didn’t load.{" "}
      <button className="link" onClick={retry}>
        Try again
      </button>
    </p>
  ) : (
    <p className="faint">Loading</p>
  );
}
