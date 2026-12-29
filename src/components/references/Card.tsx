"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { bookOf, chapterAt, CHAPTERS } from "@/lib/chapters";
import { BOOK_PICTURES, creditLine } from "@/lib/data/book-pictures";
import { BOOKS } from "@/lib/data/books";
import { THREADS } from "@/lib/data/threads";
import { readHref, type Reference, refLabel } from "@/lib/reference";
import type { Pair, Verse, VerseLinks } from "@/lib/references";
import { useJson } from "@/lib/use-json";
import { type Arcs, arcsOf, otherEnd } from "@/lib/wall";
import counts from "../../../data/xrefs/books.json";
import { chapterLabel, type Pick, steps, type VerseAt } from "./pick";

/** The card that opens beside the wall when something on it is clicked. */

type Props = {
  pick: Pick;
  arcs: Arcs;
  titles: string[];
  /** the arcs on the wall now, the strongest first */
  shown: number[];
  onPick: (pick: Pick | null) => void;
};
type Turn = { label: string; go: () => void } | null;

const api = (book: string, q: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined) query.set(k, String(v));
  return `/api/references/${encodeURIComponent(book)}${query.size ? `?${query}` : ""}`;
};
const number = (n: number) => n.toLocaleString("en-US");

export function Card(props: Props) {
  const { pick, arcs, shown, onPick } = props;
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, []);
  const key = JSON.stringify(pick);
  useEffect(() => {
    if (key) box.current?.querySelector(".card-body")?.scrollTo(0, 0);
  }, [key]);

  let title = "";
  let kind = "";
  let before: Turn = null;
  let after: Turn = null;
  const turn = (label: string, next: Pick): Turn => ({ label, go: () => onPick(next) });

  if (pick.kind === "book") {
    title = BOOKS[pick.book].name;
    kind = `Book ${pick.book + 1} of ${BOOKS.length}`;
    const at = (b: number) => (BOOKS[b] ? turn(BOOKS[b].name, { kind: "book", book: b, other: null }) : null);
    before = at(pick.book - 1);
    after = at(pick.book + 1);
  } else if (pick.kind === "chapter") {
    title = chapterLabel(pick.chapter);
    kind = props.titles[pick.chapter];
    const at = (c: number) => (c >= 0 && c < CHAPTERS ? turn(chapterLabel(c), { kind: "chapter", chapter: c }) : null);
    before = at(pick.chapter - 1);
    after = at(pick.chapter + 1);
  } else if (pick.kind === "arc") {
    title = `${chapterLabel(pick.a)} and ${chapterLabel(pick.b)}`;
    const here = shown.findIndex((i) => arcs.a[i] === pick.a && arcs.b[i] === pick.b);
    const n = here < 0 ? 0 : arcs.n[shown[here]];
    kind = n ? `${number(n)} references join them` : "One arc of the wall";
    const at = (k: number) => {
      const i = shown[k];
      if (here < 0 || i === undefined) return null;
      return turn(`${chapterLabel(arcs.a[i])} and ${chapterLabel(arcs.b[i])}`, { kind: "arc", a: arcs.a[i], b: arcs.b[i] });
    };
    before = at(here - 1);
    after = at(here + 1);
  } else if (pick.kind === "verse") {
    title = refLabel(pick.at);
    kind = "What this verse points to";
  } else {
    const thread = THREADS.find((t) => t.id === pick.id)!;
    title = thread.title;
    kind = `Step ${pick.step + 1} of ${thread.steps.length}`;
    const at = (step: number) =>
      thread.steps[step] ? turn(`Step ${step + 1}`, { kind: "thread", id: pick.id, step }) : null;
    before = at(pick.step - 1);
    after = at(pick.step + 1);
  }

  return (
    <section ref={box} role="dialog" aria-label={title} tabIndex={-1} className="wall-card-open">
      <header>
        <div>
          <h2>{title}</h2>
          <p>{kind}</p>
        </div>
        <button onClick={() => onPick(null)} aria-label="Close" title="Close" className="card-close">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3.5 3.5l11 11M14.5 3.5l-11 11" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </header>
      <div className="card-body">
        {pick.kind === "book" && <BookBody {...props} pick={pick} />}
        {pick.kind === "chapter" && <ChapterBody {...props} pick={pick} />}
        {pick.kind === "arc" && <ArcBody {...props} pick={pick} />}
        {pick.kind === "verse" && <VerseBody {...props} pick={pick} />}
        {pick.kind === "thread" && <ThreadBody {...props} pick={pick} />}
      </div>
      {(before || after) && (
        <nav aria-label="Previous and next">
          {before && (
            <button onClick={before.go}>
              <small>Previous</small>
              {before.label}
            </button>
          )}
          {after && (
            <button onClick={after.go} className="card-next">
              <small>Next</small>
              {after.label}
            </button>
          )}
        </nav>
      )}
    </section>
  );
}

function BookBody({ pick, onPick }: Props & { pick: Extract<Pick, { kind: "book" }> }) {
  const book = BOOKS[pick.book];
  const picture = BOOK_PICTURES[pick.book];
  const partners = useMemo(
    () =>
      counts
        .filter(([a, b]) => a === pick.book || b === pick.book)
        .map(([a, b, n]) => [a === pick.book ? b : a, n] as const),
    [pick.book],
  );
  const [all, setAll] = useState(false);
  const other = pick.other === null ? null : BOOKS[pick.other].name;
  return (
    <>
      <figure>
        <img src={`/references/books/${picture.file}`} alt={picture.alt} width={picture.width} height={picture.height} />
        <figcaption>
          <a href={picture.page} className="link">
            {creditLine(picture)}
          </a>
        </figcaption>
      </figure>
      <p>{book.theme}</p>
      <p className="card-links">
        <Link href={readHref({ book: book.name, chapter: 1 })} className="link">
          Read {book.name}
        </Link>
      </p>
      <h3>Tied most often to</h3>
      <ul className="card-partners">
        {partners.slice(0, all ? 65 : 8).map(([p, n]) => (
          <li key={p}>
            <button
              aria-pressed={p === pick.other}
              onClick={() => onPick({ ...pick, other: p === pick.other ? null : p })}
            >
              {BOOKS[p].name} <span className="num">{number(n)}</span>
            </button>
          </li>
        ))}
        {!all && partners.length > 8 && (
          <li>
            <button onClick={() => setAll(true)}>All {partners.length}</button>
          </li>
        )}
      </ul>
      <h3>{other ? `Between ${book.name} and ${other}` : "The strongest links to other books"}</h3>
      <Pairs url={api(book.name, { with: other ?? undefined })} onPick={onPick} />
    </>
  );
}

function ChapterBody({ pick, arcs, onPick }: Props & { pick: Extract<Pick, { kind: "chapter" }> }) {
  const at = chapterAt(pick.chapter);
  const partners = useMemo(() => arcsOf(arcs, pick.chapter), [arcs, pick.chapter]);
  return (
    <>
      <p className="card-links">
        <Link href={readHref(at)} className="link">
          Read {refLabel(at)}
        </Link>
        <button className="link" onClick={() => onPick({ kind: "book", book: bookOf(pick.chapter), other: null })}>
          All of {at.book}
        </button>
      </p>
      <h3>Tied most often to</h3>
      <ul className="card-partners">
        {partners.slice(0, 8).map((i) => {
          const c = otherEnd(arcs, i, pick.chapter, pick.chapter);
          return (
            <li key={i}>
              <button onClick={() => onPick({ kind: "arc", a: arcs.a[i], b: arcs.b[i] })}>
                {chapterLabel(c)} <span className="num">{arcs.n[i]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <h3>The strongest links to other chapters</h3>
      <Pairs url={api(at.book, { chapter: at.chapter })} onPick={onPick} />
    </>
  );
}

function ArcBody({ pick, titles, onPick }: Props & { pick: Extract<Pick, { kind: "arc" }> }) {
  const [a, b] = [chapterAt(pick.a), chapterAt(pick.b)];
  return (
    <>
      <ul className="card-ends">
        {[pick.a, pick.b].map((c) => (
          <li key={c}>
            <button className="link" onClick={() => onPick({ kind: "chapter", chapter: c })}>
              {chapterLabel(c)}
            </button>{" "}
            {titles[c]}
          </li>
        ))}
      </ul>
      <Pairs
        url={api(a.book, { chapter: a.chapter, with: b.book, withChapter: b.chapter })}
        onPick={onPick}
        none="No reference joins these two chapters."
      />
    </>
  );
}

function VerseBody({ pick, onPick }: Props & { pick: Extract<Pick, { kind: "verse" }> }) {
  const { at } = pick;
  const url = api(at.book, { chapter: at.chapter, verse: at.verse });
  const { data, failed, retry } = useJson<VerseLinks>(url);
  const [more, setMore] = useState<string | null>(null);
  if (!data) return <Status failed={failed} retry={retry} />;
  const some = more === url ? data.references : data.references.slice(0, 8);
  return (
    <>
      <blockquote>
        {data.from.text}
        <Link href={readHref(at)} className="link">
          Read {refLabel(at)}
        </Link>
      </blockquote>
      {!data.references.length && <p>No cross-references for this verse.</p>}
      <ul className="card-pairs">
        {some.map((r) => (
          <li key={r.label}>
            <div className="card-one">
              <Side verse={r} />
              <p className="card-votes">
                {votes(r.votes)}
                <Follow verse={r} onPick={onPick} />
              </p>
            </div>
          </li>
        ))}
      </ul>
      {some.length < data.references.length && (
        <button className="btn" onClick={() => setMore(url)}>
          Show {data.references.length - some.length} more
        </button>
      )}
      {data.total > data.references.length && some.length === data.references.length && (
        <p className="dim">These are the {data.references.length} with the most votes, of {data.total}.</p>
      )}
    </>
  );
}

function ThreadBody({ pick, onPick }: Props & { pick: Extract<Pick, { kind: "thread" }> }) {
  const thread = THREADS.find((t) => t.id === pick.id)!;
  const both = steps(pick.id);
  const [from, to] = both[pick.step];
  return (
    <>
      <p className="card-note">{thread.steps[pick.step].note}</p>
      <div className="card-two">
        <Passage at={from} />
        <Passage at={to} />
      </div>
      <p className="card-links">
        <button className="link" onClick={() => onPick({ kind: "verse", at: from })}>
          More from {refLabel(from)}
        </button>
        <button className="link" onClick={() => onPick({ kind: "verse", at: to })}>
          More from {refLabel(to)}
        </button>
      </p>
      <h3>{thread.about}</h3>
      <ol className="card-steps">
        {both.map(([a, b], i) => (
          <li key={thread.steps[i].note}>
            <button
              aria-current={i === pick.step ? "step" : undefined}
              onClick={() => onPick({ kind: "thread", id: pick.id, step: i })}
            >
              <span className="num">{i + 1}</span>
              {refLabel(a)} and {refLabel(b)}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

/** A passage of a thread in the words of the BSB, one verse or two. */
function Passage({ at }: { at: VerseAt }) {
  const { data, failed, retry } = useJson<{ verses: Array<{ verse: number; text: string }> }>(
    `/api/read/${encodeURIComponent(at.book)}/${at.chapter}`,
  );
  const text = data?.verses
    .filter((v) => v.verse >= at.verse && v.verse <= (at.end ?? at.verse))
    .map((v) => v.text)
    .join(" ");
  return (
    <div>
      <Link href={readHref(at)} className="link">
        {refLabel(at)}
      </Link>
      {text ? <p>{text}</p> : <Status failed={failed} retry={retry} />}
    </div>
  );
}

const votes = (n: number) => `${number(n)} ${n === 1 ? "vote" : "votes"}`;

function Pairs({ url, onPick, none }: { url: string; onPick: Props["onPick"]; none?: string }) {
  const { data, failed, retry } = useJson<{ pairs: Pair[] }>(url);
  if (!data) return <Status failed={failed} retry={retry} />;
  if (!data.pairs.length) return <p className="dim">{none ?? "There are none."}</p>;
  return (
    <ul className="card-pairs">
      {data.pairs.map((p) => (
        <li key={`${p.from.label} ${p.to.label}`}>
          <div className="card-two">
            <Side verse={p.from} />
            <Side verse={p.to} />
          </div>
          <p className="card-votes">
            {votes(p.votes)}
            <Follow verse={p.to} onPick={onPick} />
          </p>
        </li>
      ))}
    </ul>
  );
}

const Side = ({ verse }: { verse: Verse }) => (
  <div>
    <Link href={readHref(verse)} className="link">
      {verse.label}
    </Link>
    <p>{verse.text}</p>
  </div>
);

const Follow = ({ verse, onPick }: { verse: Reference & { verse: number }; onPick: Props["onPick"] }) => (
  <button
    className="link"
    onClick={() => onPick({ kind: "verse", at: { book: verse.book, chapter: verse.chapter, verse: verse.verse } })}
  >
    Follow {refLabel({ book: verse.book, chapter: verse.chapter, verse: verse.verse })}
  </button>
);

function Status({ failed, retry }: { failed: boolean; retry: () => void }) {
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

