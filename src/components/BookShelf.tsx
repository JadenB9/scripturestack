"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BOOKS, type BookMeta, GENRE_COLORS, type Genre, type Testament } from "@/lib/data/books";
import { getLastRead } from "@/lib/last-read";
import { Pick, SearchField } from "./Pick";
import { smoothly } from "./steps";

const GENRES = Object.keys(GENRE_COLORS) as Genre[];
const TESTAMENTS: Array<[Testament, string]> = [
  ["OT", "Old Testament"],
  ["NT", "New Testament"],
];

/** Books of a kind stand equally tall. */
const HEIGHT: Record<Genre, number> = {
  Law: 184,
  History: 170,
  Poetry: 178,
  Wisdom: 162,
  Prophecy: 174,
  Gospel: 184,
  Epistle: 164,
  Apocalyptic: 178,
};

export function BookShelf() {
  const [picked, setPicked] = useState<BookMeta>(BOOKS[0]);
  const [testament, setTestament] = useState<Testament | "">("");
  const [genre, setGenre] = useState<Genre | "">("");
  const [query, setQuery] = useState("");
  const chapters = useRef<HTMLElement>(null);

  const take = (b: BookMeta) => {
    setPicked(b);
    // On a phone the shelves are longer than the screen, and the chapters stand below them.
    const el = chapters.current!;
    if (el.getBoundingClientRect().top > window.innerHeight * 0.8) el.scrollIntoView({ behavior: smoothly() });
  };

  useEffect(() => {
    const last = BOOKS.find((b) => b.name === getLastRead()?.book);
    if (last) setPicked(last);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOOKS.filter(
      (b) =>
        (!testament || b.testament === testament) &&
        (!genre || b.genre === genre) &&
        (!q || `${b.name} ${b.abbr} ${b.author} ${b.theme}`.toLowerCase().includes(q)),
    );
  }, [testament, genre, query]);
  const on = useMemo(() => new Set(matches), [matches]);

  return (
    <>
      {TESTAMENTS.map(([id, name]) => (
        <section key={id} aria-label={name} className="mb-6">
          <h2 className="mb-1 text-[1.2rem] italic">{name}</h2>
          <div className="shelf">
            {BOOKS.filter((b) => b.testament === id).map((b) => (
              <button
                key={b.name}
                className="spine"
                aria-pressed={b === picked}
                aria-label={`${b.name}, ${b.genre}, ${b.chapters} ${b.chapters === 1 ? "chapter" : "chapters"}`}
                title={b.name}
                onClick={() => take(b)}
                data-off={!on.has(b) || undefined}
                style={{
                  width: Math.round(25 + b.verses * 0.019),
                  height: HEIGHT[b.genre],
                  marginTop: 190 - HEIGHT[b.genre],
                  background: GENRE_COLORS[b.genre],
                }}
              >
                <span>{b.name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}

      <section ref={chapters} aria-live="polite" className="mb-14 grid scroll-mt-4 gap-x-12 gap-y-5 border-b pb-10 md:grid-cols-[19rem_1fr]">
        <div>
          <h2 className="text-[1.9rem]">{picked.name}</h2>
          <p className="mt-1">{picked.theme}</p>
          <p className="small dim mt-3">
            By tradition: {about(picked)}
            <br />
            {picked.chapters} {picked.chapters === 1 ? "chapter" : "chapters"}, {picked.verses.toLocaleString("en-US")}{" "}
            verses
          </p>
          {picked.scholars && <p className="small dim mt-2">{picked.scholars}</p>}
        </div>
        <nav
          aria-label={`Chapters of ${picked.name}`}
          className="num grid max-h-[17rem] grid-cols-[repeat(auto-fill,minmax(max(42px,var(--tap)),1fr))] content-start overflow-y-auto pointer-coarse:max-h-none"
        >
          {Array.from({ length: picked.chapters }, (_, i) => (
            <Link
              key={i}
              href={`/read/${encodeURIComponent(picked.name)}/${i + 1}`}
              prefetch={false}
              className="grid h-(--tap) place-items-center hover:bg-[var(--raised)] hover:text-[var(--red)]"
            >
              {i + 1}
            </Link>
          ))}
        </nav>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end gap-x-5 gap-y-3">
          <h2 className="h2 mr-auto">List</h2>
          <Pick
            label="Testament"
            value={testament}
            onChange={setTestament}
            options={[
              ["", "Both"],
              ["OT", "Old"],
              ["NT", "New"],
            ]}
          />
          <Pick
            label="Kind"
            value={genre}
            onChange={setGenre}
            options={[["", "All"], ...GENRES.map((g) => [g, g] as const)]}
          />
          <SearchField label="Name, writer or subject" value={query} onChange={setQuery} />
        </div>
        {matches.length === 0 ? (
          <p>
            No book matches.{" "}
            <button className="link" onClick={() => (setTestament(""), setGenre(""), setQuery(""))}>
              Show all 66
            </button>
          </p>
        ) : (
          <table className="table">
            <thead className="max-md:hidden">
              <tr>
                <th>Book</th>
                <th>Kind</th>
                <th>Writer and date, by tradition</th>
                <th>Subject</th>
                <th className="!pr-0 !text-right">Chapters</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((b) => (
                <tr key={b.name}>
                  <td className="md:w-[11rem]">
                    <Link href={`/read/${encodeURIComponent(b.name)}/1`} prefetch={false} className="link tap">
                      {b.name}
                    </Link>
                    <span className="small dim block md:hidden">
                      {b.theme} {about(b)}.
                    </span>
                  </td>
                  <td className="max-md:hidden">
                    <span
                      className="mr-2 inline-block h-[0.8em] w-[5px] translate-y-[1px]"
                      style={{ background: GENRE_COLORS[b.genre] }}
                    />
                    {b.genre}
                  </td>
                  <td className="dim max-md:hidden md:w-[15rem]">{about(b)}</td>
                  <td className="max-md:hidden">{b.theme}</td>
                  <td className="num dim !pr-0 text-right">{b.chapters}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

function about(b: BookMeta) {
  const writer = b.author === "Unknown" ? "Writer unknown" : b.author.replace(" (tradition)", "");
  return `${writer}, ${/^un/i.test(b.dateWritten) ? "date uncertain" : b.dateWritten}`;
}
