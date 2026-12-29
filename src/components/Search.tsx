"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BOOKS_BY_NAME } from "@/lib/data/books";
import { parseReference, readHref, refLabel } from "@/lib/reference";
import type { SearchResult } from "@/lib/search";
import { useJson } from "@/lib/use-json";
import { Marked } from "./Marked";
import { PassageMap, type Spot } from "./PassageMap";
import { Pick } from "./Pick";

const EXAMPLES = [
  "love your enemies",
  "strength when I am tired",
  "how to treat foreigners",
  "the valley of dry bones",
  "money is the root of evil",
];
const SMALL = new Set(
  "the and for are was were not you your with that this from but his her him she they them who how what when where why have has had can will shall should does did about into".split(
    " ",
  ),
);
const FIRST = 15;

type Answer = SearchResult & { queryTerms: string[] };
type Part = "" | "OT" | "NT";

export function Search() {
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState("");
  const [part, setPart] = useState<Part>("");
  const [all, setAll] = useState(false);
  const [active, setActive] = useState<Spot | null>(null);
  const { data, failed, retry } = useJson<Answer>(query ? `/api/search?q=${encodeURIComponent(query)}&limit=50` : null);

  const run = (text: string) => {
    const q = text.trim().replace(/\s+/g, " ");
    if (!q) return;
    setTyped(q);
    setQuery(q);
    setAll(false);
    setActive(null);
  };
  const submit = (text: string) => {
    run(text);
    if (text.trim() && text.trim() !== query)
      history.pushState(history.state, "", `?q=${encodeURIComponent(text.trim())}`);
  };

  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search).get("q") ?? "";
      if (q) run(q);
      else {
        setTyped("");
        setQuery("");
      }
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const inPart = (book: string) => !part || BOOKS_BY_NAME.get(book)?.testament === part;
  const verses = useMemo(() => (data?.results ?? []).filter((r) => inPart(r.book)), [data, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => (all ? verses : verses.slice(0, FIRST)), [all, verses]);
  const passages = (data?.passages ?? []).filter((p) => inPart(p.book));
  const words = (data?.queryTerms ?? []).filter((w) => !SMALL.has(w));
  const reference = parseReference(query);

  return (
    <>
      <form
        role="search"
        className="flex max-w-[46rem]"
        onSubmit={(e) => {
          e.preventDefault();
          submit(typed);
          // Puts the keyboard of a phone away, which lies over the answers.
          (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <input
          type="search"
          name="q"
          aria-label="Search the Bible by meaning"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="search"
          className="serif h-12 min-w-0 flex-1 px-3 text-[1.2rem]"
        />
        <button className="btn btn-main h-12 px-5">Search</button>
      </form>

      <div className="mt-6 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div aria-live="polite" aria-busy={!!query && !data && !failed}>
          {!query && (
            <>
              <p className="dim">For example</p>
              <ul>
                {EXAMPLES.map((e) => (
                  <li key={e}>
                    <button className="serif link min-h-(--tap) text-[1.15rem]" onClick={() => submit(e)}>
                      {e}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {reference && (
            <p className="mb-4">
              Looking for a place? Go to{" "}
              <Link href={readHref(reference)} className="link">
                {refLabel(reference)}
              </Link>
              .
            </p>
          )}
          {query && failed && (
            <p>
              The search didn’t go through.{" "}
              <button className="link" onClick={retry}>
                Try again
              </button>
            </p>
          )}
          {query && !data && !failed && <p className="faint">Searching</p>}
          {data && (
            <>
              {data.mode === "words" && (
                <p className="mb-4">
                  Searching by meaning isn’t working right now, so these are verses that use your words.
                </p>
              )}
              {data.results.length > 0 && (
                <div className="mb-4">
                  <Pick
                    label="Look in"
                    value={part}
                    onChange={setPart}
                    options={[
                      ["", "The whole Bible"],
                      ["OT", "Old Testament"],
                      ["NT", "New Testament"],
                    ]}
                  />
                </div>
              )}
              {passages.length > 0 && (
                <>
                  <h2 className="h2">Passages</h2>
                  <ul className="mb-8">
                    {passages.map((p) => (
                      <li key={`${p.book}${p.chapter}${p.from}`}>
                        <Link
                          href={readHref({ book: p.book, chapter: p.chapter, verse: p.from })}
                          className="leader"
                          onMouseEnter={() => setActive({ ...p, verse: p.from })}
                          onMouseLeave={() => setActive(null)}
                        >
                          <span className="serif text-[1.15rem]">{p.title}</span>
                          <span className="num whitespace-nowrap">
                            {refLabel({ ...p, verse: p.from, end: p.to > p.from ? p.to : undefined })}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h2 className="h2">Verses</h2>
              {!verses.length && <p className="mt-2">Nothing found. Try other words, or say it as a sentence.</p>}
              <ol>
                {shown.map((r) => (
                  <li
                    key={r.id}
                    className="border-b py-3.5"
                    onMouseEnter={() => setActive(r)}
                    onMouseLeave={() => setActive(null)}
                  >
                    <Link href={readHref(r)} className="link tap">
                      {refLabel(r)}
                    </Link>
                    <p className="serif mt-0.5 text-[1.15rem] leading-[1.5]">
                      <Marked text={r.text} words={words} />
                    </p>
                  </li>
                ))}
              </ol>
              {verses.length > shown.length && (
                <button className="btn mt-5" onClick={() => setAll(true)}>
                  Show {verses.length - shown.length} more
                </button>
              )}
            </>
          )}
        </div>
        <div className="lg:sticky lg:top-6">
          <PassageMap found={shown} active={active} />
        </div>
      </div>
    </>
  );
}
