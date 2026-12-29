"use client";

import { useMemo, useState } from "react";
import { chapterAt, FIRST_CHAPTER } from "@/lib/chapters";
import { BOOKS } from "@/lib/data/books";
import type { Arcs } from "@/lib/wall";
import { chapterLabel, type Pick } from "./pick";

const PAGE = 60;

/** The wall as plain lists, for reading and for screen readers. */
export function WallList({
  arcs,
  titles,
  shown,
  book,
  pick,
  onPick,
}: {
  arcs: Arcs;
  titles: string[];
  /** the arcs that match the filters, the strongest first */
  shown: number[];
  book: number | null;
  pick: Pick | null;
  onPick: (pick: Pick) => void;
}) {
  const [count, setCount] = useState(PAGE);
  const first = book === null ? 0 : FIRST_CHAPTER[book];
  const list = useMemo(() => {
    if (book === null) return shown;
    const inside = (c: number) => c >= first && c < first + BOOKS[book].chapters;
    return shown.filter((i) => inside(arcs.a[i]) || inside(arcs.b[i]));
  }, [arcs, shown, book, first]);

  return (
    <div className="wall-list">
      {book === null ? (
        <section>
          <h2 className="h2">Books</h2>
          <ol className="list-books">
            {BOOKS.map((b, i) => (
              <li key={b.name}>
                <button className="link" onClick={() => onPick({ kind: "book", book: i, other: null })}>
                  {b.name}
                </button>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <section>
          <h2 className="h2">Chapters of {BOOKS[book].name}</h2>
          <p className="small dim">With the number of references each one has.</p>
          <ol className="list-chapters">
            {Array.from({ length: BOOKS[book].chapters }, (_, k) => first + k).map((c) => (
              <li key={c}>
                <button
                  className="leader"
                  aria-pressed={pick?.kind === "chapter" && pick.chapter === c}
                  onClick={() => onPick({ kind: "chapter", chapter: c })}
                >
                  <span>
                    <span className="num">{chapterAt(c).chapter}</span> {titles[c]}
                  </span>
                  <span className="num">{arcs.totals[c].toLocaleString("en-US")}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section>
        <h2 className="h2">Chapters joined by the most references</h2>
        <p className="small dim">With the number of references between them.</p>
        <ol className="list-arcs">
          {list.slice(0, count).map((i) => (
            <li key={i}>
              <button
                className="leader"
                aria-pressed={pick?.kind === "arc" && pick.a === arcs.a[i] && pick.b === arcs.b[i]}
                onClick={() => onPick({ kind: "arc", a: arcs.a[i], b: arcs.b[i] })}
              >
                <span>
                  {chapterLabel(arcs.a[i])} and {chapterLabel(arcs.b[i])}
                </span>
                <span className="num">{arcs.n[i]}</span>
              </button>
            </li>
          ))}
        </ol>
        {!list.length && <p className="dim">No chapters match. Ask for fewer references.</p>}
        {count < list.length && (
          <button className="btn mt-3" onClick={() => setCount(count + PAGE)}>
            Show more
          </button>
        )}
      </section>
    </div>
  );
}
