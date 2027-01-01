"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { VerseStudy } from "@/app/api/verse/[book]/[chapter]/[verse]/route";
import {
  ANN_TYPES,
  type Annotation,
  deleteAnnotation,
  isHighlight,
  NOT_SAVED,
  toggleHighlight,
} from "@/lib/annotations";
import type { CommentaryEntry } from "@/lib/commentary";
import type { TextualVariant } from "@/lib/data/manuscripts";
import { readHref } from "@/lib/reference";
import { diffWords, TRANSLATIONS, type TranslationId } from "@/lib/translations";
import { useJson } from "@/lib/use-json";
import { NoteEditor, readDraft, Swatches } from "./NoteEditor";
import { Readings } from "./Readings";

export type Range = { from: number; to: number };
export type StudyTab = "notes" | "references" | "words" | "commentary" | "translations" | "variants";

type Props = {
  book: string;
  chapter: number;
  verses: Array<{ verse: number; text: string }>;
  translation: TranslationId;
  range: Range | null;
  setRange: (r: Range | null) => void;
  tab: StudyTab;
  setTab: (t: StudyTab) => void;
  annotations: Annotation[];
  variants: TextualVariant[];
  onClose: () => void;
};

const TABS: Array<[StudyTab, string]> = [
  ["notes", "Notes"],
  ["references", "References"],
  ["words", "Words"],
  ["commentary", "Commentary"],
  ["translations", "Translations"],
];

export function StudyPanel(props: Props) {
  const { book, chapter, verses, range, setRange, tab, setTab, variants, onClose } = props;
  const name = book === "Psalms" ? "Psalm" : book;
  const label = `${name} ${chapter}${range ? `:${range.from}${range.to > range.from ? `–${range.to}` : ""}` : ""}`;
  const here = variants.filter(
    (v) =>
      !range ||
      variantVerse(v, verses) === range.from ||
      (v.verseStart <= range.to && (v.verseEnd ?? v.verseStart) >= range.from),
  );
  const tabs = here.length ? [...TABS, ["variants", "Variants"] as [StudyTab, string]] : TABS;
  const shown = tabs.some(([t]) => t === tab) ? tab : "notes";
  const row = useRef<HTMLDivElement>(null);
  // On a phone the last tabs can lie past the edge.
  useEffect(() => {
    row.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [shown]);
  const at = range ? verses.findIndex((v) => v.verse === range.from) : -1;
  const step = (d: number) => {
    const next = verses[at + d];
    if (next) setRange({ from: next.verse, to: next.verse });
  };

  return (
    <aside
      aria-label="Study panel"
      className="study no-print fixed inset-x-0 bottom-0 z-20 flex max-h-[62dvh] flex-col border-t border-[var(--ink)] bg-[var(--paper)] beside:sticky beside:top-[53px] beside:h-[calc(100dvh-53px)] beside:max-h-none beside:w-[340px] beside:shrink-0 beside:border-l beside:border-t-0 beside:border-[var(--rule-2)] lg:!w-[400px]"
    >
      <div className="study-head flex shrink-0 items-center gap-1 px-4 pt-2">
        <h2 className="mr-auto text-[1.35rem]">{label}</h2>
        {range && (
          <>
            <button
              className="plain-btn w-9 px-0 pointer-coarse:w-11"
              onClick={() => step(-1)}
              disabled={at <= 0}
              aria-label="Verse before"
            >
              ‹
            </button>
            <button
              className="plain-btn w-9 px-0 pointer-coarse:w-11"
              onClick={() => step(1)}
              disabled={at >= verses.length - 1}
              aria-label="Verse after"
            >
              ›
            </button>
          </>
        )}
        <button className="plain-btn" onClick={onClose}>
          Close
        </button>
      </div>
      {range && <VerseActions {...props} range={range} label={label} />}
      <div
        ref={row}
        role="tablist"
        aria-label="Study"
        className="choices small shrink-0 !gap-x-3.5 overflow-x-auto border-b px-4 max-lg:flex-nowrap"
      >
        {tabs.map(([id, text]) => (
          <button key={id} role="tab" aria-selected={shown === id} onClick={() => setTab(id)}>
            {text}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4">
        {shown === "notes" && <Notes {...props} />}
        {shown === "references" && <References {...props} />}
        {shown === "words" && <Words {...props} />}
        {shown === "commentary" && <Commentary {...props} />}
        {shown === "translations" && <Translations {...props} />}
        {shown === "variants" &&
          here.map((v) => (
            <section key={v.id} className="mb-8">
              <h3 className="mb-2 text-[1.15rem]">{v.passage}</h3>
              <Readings variant={v} />
              <p className="mt-3">{v.note}</p>
            </section>
          ))}
      </div>
    </aside>
  );
}

/** Where to hang the mark for a variant: its verse, or the one before when the text leaves it out. */
export function variantVerse(v: TextualVariant, verses: Array<{ verse: number }>) {
  return verses.reduce((best, x) => (x.verse <= v.verseStart ? x.verse : best), verses[0]?.verse ?? 1);
}

function VerseActions({
  book,
  chapter,
  verses,
  translation,
  range,
  setRange,
  annotations,
  label,
}: Props & { range: Range; label: string }) {
  const [said, setSaid] = useState("");
  useEffect(() => setSaid(""), [range.from, range.to]);

  const text = verses
    .filter((v) => v.verse >= range.from && v.verse <= range.to)
    .map((v) => v.text)
    .join(" ");
  const url = () =>
    `${location.origin}/read/${encodeURIComponent(book)}/${chapter}${translation === "BSB" ? "" : `?v=${translation}`}#v${range.from}${range.to > range.from ? `-${range.to}` : ""}`;
  const copy = async (what: string, done: string) => {
    try {
      await navigator.clipboard.writeText(what);
      setSaid(done);
    } catch {
      window.prompt("Copy this", what);
    }
  };
  const highlight = annotations.find((a) => isHighlight(a) && a.verse === range.from);

  return (
    <div className="study-actions shrink-0 px-4 pb-1">
      <div className="small flex flex-wrap items-center">
        <button className="plain-btn link !pl-0" onClick={() => copy(`${text}\n${label} (${translation})`, "Copied")}>
          Copy text
        </button>
        <button className="plain-btn link" onClick={() => copy(url(), "Link copied")}>
          Copy link
        </button>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button
            className="plain-btn link"
            onClick={() =>
              navigator.share({ title: label, text: `${text}\n${label} (${translation})`, url: url() }).catch(() => {})
            }
          >
            Share
          </button>
        )}
        <button
          className="plain-btn link"
          disabled={range.to >= (verses[verses.length - 1]?.verse ?? 0)}
          onClick={() => setRange({ from: range.from, to: range.to + 1 })}
        >
          Add next verse
        </button>
        <span role="status" className="faint ml-1">
          {said}
        </span>
      </div>
      <div className="-ml-1.5">
        <Swatches
          value={highlight?.color ?? null}
          onPick={(color) => {
            const clear = highlight?.color === color;
            let kept = true;
            for (const v of verses) {
              if (v.verse < range.from || v.verse > range.to) continue;
              const mark = annotations.find((a) => isHighlight(a) && a.verse === v.verse);
              if (clear ? mark?.color === color : mark?.color !== color)
                kept = toggleHighlight({ book, chapter, verse: v.verse }, color) && kept;
            }
            setSaid(kept ? "" : NOT_SAVED);
          }}
        />
      </div>
    </div>
  );
}

function Notes({ book, chapter, range, setRange, annotations }: Props) {
  const [writing, setWriting] = useState<"new" | string | null>(null);
  useEffect(() => setWriting(null), [range?.from]);
  const notes = annotations
    .filter((a) => !isHighlight(a) && (!range || (a.verse >= range.from && a.verse <= range.to)))
    .sort((a, b) => a.verse - b.verse || a.createdAt - b.createdAt);

  return (
    <div className="grid gap-5">
      {notes.map((a) =>
        writing === a.id ? (
          <NoteEditor key={a.id} at={a} editing={a} onDone={() => setWriting(null)} />
        ) : (
          <article key={a.id}>
            <p className="whitespace-pre-wrap">{a.text}</p>
            <p className="small faint mt-1 flex flex-wrap items-center gap-x-3">
              <span className="border-b-4" style={{ borderColor: `var(--hl-${a.color})` }}>
                {ANN_TYPES.find((t) => t.value === a.type)?.label}
              </span>
              {!range && (
                <button className="link min-h-8 pointer-coarse:min-h-11" onClick={() => setRange({ from: a.verse, to: a.verse })}>
                  verse {a.verse}
                </button>
              )}
              {a.tags.length > 0 && <span>{a.tags.join(", ")}</span>}
              <button className="link min-h-8 pointer-coarse:min-h-11" onClick={() => setWriting(a.id)}>
                Edit
              </button>
              <button className="link min-h-8 pointer-coarse:min-h-11" onClick={() => confirm("Delete this note?") && deleteAnnotation(a.id)}>
                Delete
              </button>
            </p>
          </article>
        ),
      )}
      {range ? (
        writing === "new" ? (
          <NoteEditor at={{ book, chapter, verse: range.from }} onDone={() => setWriting(null)} />
        ) : (
          <button className="btn justify-self-start" onClick={() => setWriting("new")}>
            {readDraft({ book, chapter, verse: range.from }) ? "Go on with your note" : "Write a note"} on verse {range.from}
          </button>
        )
      ) : (
        <p className="dim">
          {notes.length
            ? "Pick a verse to add another."
            : "Pick a verse in the text to color it or write a note on it."}{" "}
          Notes stay in this browser.{" "}
          <Link href="/annotations" className="link">
            See them all
          </Link>
        </p>
      )}
    </div>
  );
}

function Loading({ failed, retry }: { failed: boolean; retry: () => void }) {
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

const PickAVerse = ({ what }: { what: string }) => <p className="dim">Pick a verse in the text to see {what}.</p>;

const useVerse = ({ book, chapter, range }: Props) =>
  useJson<VerseStudy>(range ? `/api/verse/${encodeURIComponent(book)}/${chapter}/${range.from}` : null);

function References(props: Props) {
  const { data, failed, retry } = useVerse(props);
  if (!props.range) return <PickAVerse what="the verses it points to" />;
  if (!data) return <Loading failed={failed} retry={retry} />;
  if (!data.references.length) return <p className="dim">No cross-references for this verse.</p>;
  return (
    <ul className="grid gap-4">
      {data.references.map((r) => (
        <li key={r.label}>
          <Link href={readHref(r)} className="link tap">
            {r.label}
          </Link>
          <p className="serif mt-0.5 text-[1.05rem] leading-normal">{r.text}</p>
        </li>
      ))}
      <li>
        <Link
          href={`/graph?verse=${encodeURIComponent(`${props.book} ${props.chapter}:${props.range.from}`)}`}
          className="link tap"
        >
          See them on the wall
        </Link>
      </li>
    </ul>
  );
}

function Words(props: Props) {
  const { data, failed, retry } = useVerse(props);
  if (!props.range) return <PickAVerse what="its Hebrew or Greek words" />;
  if (!data) return <Loading failed={failed} retry={retry} />;
  if (!data.words.length) return <p className="dim">There is no word list for this verse.</p>;
  const hebrew = data.words.some((w) => w.strongs.startsWith("H"));
  return (
    <>
      <p className="small dim mb-3">
        In the order of the {hebrew ? "Hebrew" : "Greek"}, with how the BSB translates each word.
      </p>
      <table className="table">
        <tbody>
          {data.words.map((w, i) => (
            <tr key={i}>
              <td className="w-[45%]">
                <span className={hebrew ? "hebrew" : "serif text-[1.1rem]"} lang={hebrew ? "he" : "el"}>
                  {w.original}
                </span>
                <br />
                <span className="small faint">{w.transliteration}</span>
              </td>
              <td className="!pr-0">
                {/[a-z]/i.test(w.english) ? w.english : <span className="faint">not translated</span>}
                <br />
                <span className="small faint">
                  {w.strongs && (
                    <Link href={`/lexicon/${w.strongs}`} className="link tap mr-2">
                      {w.strongs}
                    </Link>
                  )}
                  {w.grammar}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Commentary({ book, chapter, range }: Props) {
  const { data, failed, retry } = useJson<{ entries: CommentaryEntry[] }>(
    `/api/commentary?book=${encodeURIComponent(book)}&chapter=${chapter}`,
  );
  const [author, setAuthor] = useState<string>("henry");
  if (!data) return <Loading failed={failed} retry={retry} />;
  const entry = data.entries.find((e) => e.id === author) ?? data.entries[0];
  const on = entry.notes.filter((n) => !range || (n.from <= range.to && n.to >= range.from));
  // Sections sometimes run on past the verses in their heading, so the one before is worth showing.
  const before = range && !on.length ? entry.notes.findLast((n) => n.to < range.from) : undefined;
  const notes = before ? [before] : on;
  return (
    <div>
      <label className="small mb-4 flex items-center gap-2">
        By
        <select value={entry.id} onChange={(e) => setAuthor(e.target.value)} className="min-w-0 flex-1">
          {data.entries.map((e) => (
            <option key={e.id} value={e.id}>
              {e.author}, {e.year}
            </option>
          ))}
        </select>
      </label>
      {before && <p className="dim mb-4">No heading for this verse. This is the section before it.</p>}
      {notes.length ? (
        <div className="serif text-[1.05rem] leading-[1.55]">
          {notes.map((n, i) => (
            <section key={i} className="prose mb-6">
              <h3 className="text-[1.05rem] font-bold">
                {n.from === n.to ? `Verse ${n.from}` : `Verses ${n.from}–${n.to}`}
              </h3>
              {n.paragraphs.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <p className="dim mb-6">
          {entry.author} has nothing on {range ? "this verse" : "this chapter"}.
        </p>
      )}
      <p className="small faint">
        From {entry.author}, <i>{entry.work}</i>, {entry.year}. Public domain.{" "}
        <a href={entry.source} className="link">
          Source
        </a>
      </p>
    </div>
  );
}

function Translations({ book, chapter, range, translation, verses }: Props) {
  const [other, setOther] = useState<TranslationId>(translation === "KJV" ? "BSB" : "KJV");
  if (range) {
    return (
      <ul className="grid gap-5">
        {TRANSLATIONS.map((t) => (
          <OneTranslation
            key={t.id}
            id={t.id}
            base={t.id === translation ? null : verses}
            {...{ book, chapter, range }}
          />
        ))}
        <li className="small faint">Words that differ from the {translation} are underlined.</li>
      </ul>
    );
  }
  return (
    <div>
      <label className="small mb-4 flex items-center gap-2">
        Beside the {translation}
        <select value={other} onChange={(e) => setOther(e.target.value as TranslationId)} className="min-w-0 flex-1">
          {TRANSLATIONS.filter((t) => t.id !== translation).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <ul>
        <OneTranslation id={other} base={verses} book={book} chapter={chapter} range={null} />
      </ul>
      <p className="mt-4">
        <Link href={`/compare?book=${encodeURIComponent(book)}&chapter=${chapter}`} className="link tap">
          Compare more than two
        </Link>
      </p>
    </div>
  );
}

function OneTranslation({
  id,
  base,
  book,
  chapter,
  range,
}: {
  id: TranslationId;
  base: Array<{ verse: number; text: string }> | null;
  book: string;
  chapter: number;
  range: Range | null;
}) {
  const { data, failed, retry } = useJson<{ verses: Array<{ verse: number; text: string }> }>(
    `/api/read/${encodeURIComponent(book)}/${chapter}?translation=${id}`,
  );
  const verses = data?.verses.filter((v) => !range || (v.verse >= range.from && v.verse <= range.to));
  const from = new Map(base?.map((v) => [v.verse, v.text]));
  return (
    <li>
      <h3 className="small mb-1 font-[family-name:var(--sans)] font-semibold">
        {TRANSLATIONS.find((t) => t.id === id)!.name}
      </h3>
      {!verses ? (
        <Loading failed={failed} retry={retry} />
      ) : (
        <div className="serif text-[1.08rem] leading-[1.55]">
          {verses.map((v) => (
            <span key={v.verse}>
              {(!range || range.to > range.from) && <sup className="vn num">{v.verse}</sup>}
              {!v.text && <span className="small faint">not in this text </span>}
              {base
                ? diffWords(from.get(v.verse) ?? "", v.text).map((t, i) => (
                    <span key={i}>
                      <span className={t.differs ? "differs" : undefined}>{t.text}</span>{" "}
                    </span>
                  ))
                : `${v.text} `}
            </span>
          ))}
        </div>
      )}
    </li>
  );
}
