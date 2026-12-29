"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BOOKS } from "@/lib/data/books";
import { readHref } from "@/lib/reference";
import {
  diffWords,
  parseTranslation,
  TRANSLATION_IDS,
  TRANSLATIONS,
  type TranslationId,
  translationName,
} from "@/lib/translations";
import { getJson } from "@/lib/use-json";

type Verse = { verse: number; text: string };
type Passage = { book: string; chapter: number; from: number | null; to: number | null };

const START: Passage = { book: "John", chapter: 3, from: 16, to: 17 };

function fromUrl() {
  const q = new URLSearchParams(window.location.search);
  const book = BOOKS.find((b) => b.name.toLowerCase() === q.get("book")?.toLowerCase());
  const chapter = Number(q.get("chapter") ?? 1);
  if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) return null;
  const n = (k: string) => (/^\d+$/.test(q.get(k) ?? "") ? Number(q.get(k)) : null);
  const at: Passage = { book: book.name, chapter, from: n("from"), to: n("to") };
  const columns = (q.get("v") ?? "")
    .split(",")
    .map(parseTranslation)
    .filter((t) => t !== null);
  return { at, columns: [...new Set(columns)] };
}

export function Compare() {
  const [at, setAt] = useState<Passage>(START);
  const [columns, setColumns] = useState<TranslationId[]>(["BSB", "KJV"]);
  const [texts, setTexts] = useState<Record<string, Verse[] | "failed">>({});
  const [ready, setReady] = useState(false);
  const meta = BOOKS.find((b) => b.name === at.book)!;
  const key = (t: TranslationId) => `/api/read/${encodeURIComponent(at.book)}/${at.chapter}?translation=${t}`;

  useEffect(() => {
    const asked = fromUrl();
    if (asked) {
      setAt(asked.at);
      if (asked.columns.length) setColumns(asked.columns);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams({ book: at.book, chapter: String(at.chapter) });
    if (at.from) q.set("from", String(at.from));
    if (at.to) q.set("to", String(at.to));
    q.set("v", columns.join(","));
    history.replaceState(history.state, "", `?${q.toString().replace(/%2C/g, ",").replace(/\+/g, "%20")}`);
    for (const t of columns) {
      const url = key(t);
      getJson<{ verses: Verse[] }>(url).then(
        (d) => setTexts((all) => ({ ...all, [url]: d.verses })),
        () => setTexts((all) => ({ ...all, [url]: "failed" })),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, columns, ready]);

  const loaded = columns.map((t) => texts[key(t)]);
  const failed = columns.filter((_, i) => loaded[i] === "failed");
  const byVerse = loaded.map((v) => new Map(Array.isArray(v) ? v.map((x) => [x.verse, x.text] as const) : []));
  const from = at.from ?? 1;
  const to = at.from ? Math.max(at.from, at.to ?? at.from) : Infinity;
  const numbers = [...new Set(byVerse.flatMap((m) => [...m.keys()]))]
    .filter((n) => n >= from && n <= to)
    .sort((a, b) => a - b);
  const toggle = (t: TranslationId) =>
    setColumns(
      columns.includes(t)
        ? columns.filter((c) => c !== t)
        : TRANSLATION_IDS.filter((c) => columns.includes(c) || c === t),
    );

  const verseInput = (field: "from" | "to", label: string) => (
    <label className="small">
      <span className="block">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        value={at[field] ?? ""}
        placeholder={field === "from" ? "all" : ""}
        disabled={field === "to" && !at.from}
        onChange={(e) => setAt({ ...at, [field]: Number(e.target.value) || null })}
        enterKeyHint="done"
        className="mt-1 h-(--tap) w-[4.5rem] max-sm:w-16"
      />
    </label>
  );

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="small max-sm:w-full">
          <span className="block">Book</span>
          <select
            value={at.book}
            onChange={(e) => setAt({ book: e.target.value, chapter: 1, from: null, to: null })}
            className="mt-1 h-(--tap)"
          >
            {BOOKS.map((b) => (
              <option key={b.name}>{b.name}</option>
            ))}
          </select>
        </label>
        <label className="small">
          <span className="block">Chapter</span>
          <select
            value={at.chapter}
            onChange={(e) => setAt({ ...at, chapter: Number(e.target.value), from: null, to: null })}
            className="mt-1 h-(--tap)"
          >
            {Array.from({ length: meta.chapters }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        </label>
        {verseInput("from", "From verse")}
        {verseInput("to", "To")}
        {at.from && (
          <button className="link h-(--tap)" onClick={() => setAt({ ...at, from: null, to: null })}>
            Whole chapter
          </button>
        )}
      </div>
      <fieldset className="mb-8 flex flex-wrap gap-x-6 border-b pb-3">
        <legend className="sr-only">Translations</legend>
        {TRANSLATIONS.map((t) => (
          <label key={t.id} className="flex min-h-(--tap) cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={columns.includes(t.id)}
              disabled={columns.length === 1 && columns[0] === t.id}
              onChange={() => toggle(t.id)}
            />
            {t.name}
          </label>
        ))}
      </fieldset>

      {failed.length > 0 && (
        <p role="alert" className="mb-4">
          {failed.map(translationName).join(" and ")} didn’t load.{" "}
          <button className="link" onClick={() => setColumns([...columns])}>
            Try again
          </button>
        </p>
      )}
      {!numbers.length ? (
        <p className="faint">
          {loaded.every(Array.isArray) ? `${at.book} ${at.chapter} has no verse ${from}.` : "Loading"}
        </p>
      ) : (
        <div className="compare" style={{ "--columns": columns.length } as React.CSSProperties}>
          <div className="compare-head">
            <span />
            {columns.map((c) => (
              <span key={c}>{translationName(c)}</span>
            ))}
          </div>
          {numbers.map((n) => (
            <div key={n} className="compare-row">
              <Link
                href={readHref({ book: at.book, chapter: at.chapter, verse: n })}
                className="num red small tap pt-1"
                aria-label={`Verse ${n}`}
              >
                {n}
              </Link>
              {columns.map((c, i) => {
                const text = byVerse[i].get(n);
                const base = byVerse[0].get(n);
                return (
                  <p key={c}>
                    <span className="small dim block font-[family-name:var(--sans)] md:hidden">
                      {translationName(c)}
                    </span>
                    {!text ? (
                      <span className="small faint">{Array.isArray(loaded[i]) ? "Not in this text" : ""}</span>
                    ) : i === 0 || !base ? (
                      text
                    ) : (
                      diffWords(base, text).map((w, j) => (
                        <span key={j}>
                          <span className={w.differs ? "differs" : undefined}>{w.text}</span>{" "}
                        </span>
                      ))
                    )}
                  </p>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
