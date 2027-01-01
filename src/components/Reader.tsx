"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Annotation, isHighlight, listForChapter } from "@/lib/annotations";
import type { BookMeta } from "@/lib/data/books";
import type { TextualVariant } from "@/lib/data/manuscripts";
import { recordLastRead } from "@/lib/last-read";
import { FONT_PX, FONT_SIZES, useReadingSettings } from "@/lib/reading-settings";
import { isHeading, plainVerses, type Chapter } from "@/lib/scripture-text";
import { sideBySide } from "@/lib/screen";
import { parseTranslation, TRANSLATIONS, type TranslationId, translationName } from "@/lib/translations";
import { useJson } from "@/lib/use-json";
import { ChapterPicker } from "./ChapterPicker";
import { Footnotes, ScriptureText } from "./ScriptureText";
import { type Range, StudyPanel, type StudyTab, variantVerse } from "./StudyPanel";

type Place = { book: string; chapter: number };
type Props = {
  meta: BookMeta;
  chapter: number;
  /** The BSB, so the page is there before any script runs */
  text: Chapter;
  variants: TextualVariant[];
  prev: Place | null;
  next: Place | null;
};

const href = (p: Place) => `/read/${encodeURIComponent(p.book)}/${p.chapter}`;
const title = (p: Place) => `${p.book === "Psalms" ? "Psalm" : p.book} ${p.chapter}`;

function fromHash(): Range | null {
  const m = /^#v(\d+)(?:-(\d+))?$/.exec(window.location.hash);
  if (!m) return null;
  const from = Number(m[1]);
  return { from, to: Math.max(from, Number(m[2] ?? from)) };
}

/** Section headings with the verse each one starts at. */
function outline(chapter: Chapter) {
  const out: Array<{ title: string; verse: number }> = [];
  let pending: string | null = null;
  for (const [kind, ...items] of chapter.b) {
    if (kind[0] === "H") pending = items.filter((x) => typeof x === "string").join("");
    else if (pending && !isHeading(kind)) {
      const verse = items.find((x) => typeof x === "number");
      if (verse) out.push({ title: pending, verse });
      pending = null;
    }
  }
  return out;
}

export function Reader({ meta, chapter, text, variants, prev, next }: Props) {
  const book = meta.name;
  const router = useRouter();
  const { settings, change, ready } = useReadingSettings();
  // ?v=KJV in a shared link wins over the saved translation, for that visit.
  const [asked, setAsked] = useState<TranslationId | null>(null);
  const translation = asked ?? settings.translation;
  const [range, setRange] = useState<Range | null>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<StudyTab>("notes");
  const [found, setFound] = useState<number | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [footnote, setFootnote] = useState<{ index: number; x: number; y: number } | null>(null);
  const [aaOpen, setAaOpen] = useState(false);
  const aaRef = useRef<HTMLDivElement>(null);

  const other = useJson<{ blocks: Chapter["b"]; notes: Chapter["n"] }>(
    ready && translation !== "BSB"
      ? `/api/read/${encodeURIComponent(book)}/${chapter}?translation=${translation}&layout=1`
      : null,
  );
  const shown = useMemo<Chapter | null>(
    () => (translation === "BSB" ? text : other.data ? { b: other.data.blocks, n: other.data.notes } : null),
    [translation, text, other.data],
  );
  const verses = useMemo(() => plainVerses(shown ?? text), [shown, text]);
  const headings = useMemo(() => outline(shown ?? text), [shown, text]);
  const variantVerses = useMemo(() => variants.map((v) => variantVerse(v, verses)), [variants, verses]);
  const highlights = useMemo(
    () =>
      new Map(
        [...annotations].sort((a, b) => a.updatedAt - b.updatedAt).map((a) => [a.verse, a.color as string] as const),
      ),
    [annotations],
  );
  const noted = useMemo(() => new Set(annotations.filter((a) => !isHighlight(a)).map((a) => a.verse)), [annotations]);

  useEffect(() => {
    recordLastRead({ book, chapter, ts: Date.now() });
    const load = () => setAnnotations(listForChapter(book, chapter));
    load();
    window.addEventListener("ss-annotations-updated", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("ss-annotations-updated", load);
      window.removeEventListener("storage", load);
    };
  }, [book, chapter]);

  const goToVerse = useCallback((verse: number) => {
    document.getElementById(`v${verse}`)?.scrollIntoView({ block: "center" });
    setFound(null);
    requestAnimationFrame(() => setFound(verse));
  }, []);

  useEffect(() => {
    setAsked(parseTranslation(new URLSearchParams(window.location.search).get("v")));
    const arrive = () => {
      const at = fromHash();
      if (!at) return;
      goToVerse(at.from);
      if (at.to > at.from) setRange(at);
    };
    arrive();
    window.addEventListener("hashchange", arrive);
    return () => window.removeEventListener("hashchange", arrive);
  }, [book, chapter, goToVerse]);

  // The saved text size and layout, or a chapter in another translation, move the verse after the link went there.
  useEffect(() => {
    if (ready || other.data) {
      const at = fromHash();
      if (at) goToVerse(at.from);
    }
  }, [ready, other.data, goToVerse]);

  const pick = useCallback((r: Range | null) => {
    setRange(r);
    const hash = r ? `#v${r.from}${r.to > r.from ? `-${r.to}` : ""}` : "";
    history.replaceState(history.state, "", window.location.pathname + window.location.search + hash);
  }, []);

  const setTranslation = (id: TranslationId) => {
    change({ translation: id });
    setAsked(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("v");
    history.replaceState(history.state, "", url);
  };

  const resize = useCallback(
    (d: 1 | -1) => {
      const at = FONT_SIZES.indexOf(settings.size) + d;
      if (FONT_SIZES[at]) change({ size: FONT_SIZES[at] });
    },
    [settings.size, change],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (
        /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
        el.isContentEditable ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        if (footnote) setFootnote(null);
        else if (aaOpen) setAaOpen(false);
        else {
          setOpen(false);
          pick(null);
        }
      } else if (el.getAttribute("role") === "tab") return;
      else if (e.key === "ArrowLeft" && prev) router.push(href(prev));
      else if (e.key === "ArrowRight" && next) router.push(href(next));
      else if (e.key === "+" || e.key === "=") resize(1);
      else if (e.key === "-" || e.key === "_") resize(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router, resize, pick, footnote, aaOpen]);

  useEffect(() => {
    if (!aaOpen && !footnote) return;
    const away = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!aaRef.current?.contains(t)) setAaOpen(false);
      if (!t.closest("[data-note], [data-footnote]")) setFootnote(null);
    };
    const scroll = () => setFootnote(null);
    document.addEventListener("pointerdown", away);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("scroll", scroll);
    };
  }, [aaOpen, footnote]);

  const onTextClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    const note = t.closest<HTMLElement>("[data-note]");
    if (note) {
      const box = note.getBoundingClientRect();
      const index = Number(note.dataset.note);
      setFootnote(footnote?.index === index ? null : { index, x: box.left, y: box.bottom });
      return;
    }
    const variant = t.closest<HTMLElement>("[data-variant]");
    const mark = t.closest<HTMLElement>("[data-open-notes]");
    if (variant || mark) {
      const v = Number(variant?.dataset.variant ?? mark?.dataset.openNotes);
      pick({ from: v, to: v });
      setTab(variant ? "variants" : "notes");
      setOpen(true);
      return;
    }
    if (t.closest("a[href^='/']")) return;
    const verse = t.closest<HTMLElement>("[data-v]");
    if (!verse) return;
    const isNumber = !!t.closest("a");
    if (isNumber) e.preventDefault();
    // Dragging across text to select it isn't a click on the verse.
    else if (!window.getSelection()?.isCollapsed) return;
    const v = Number(verse.dataset.v);
    if (e.shiftKey && range) {
      window.getSelection()?.removeAllRanges();
      pick({ from: Math.min(range.from, v), to: Math.max(range.to, v) });
    } else if (range?.from === v && range.to === v && open) {
      pick(null);
      return;
    } else pick({ from: v, to: v });
    setOpen(true);
    // On a phone the panel covers the lower part of the page.
    const top = verse.getBoundingClientRect().top;
    if (!sideBySide() && top > window.innerHeight * 0.3) window.scrollBy({ top: top - 130 });
  };

  const flag = (key: "byVerse" | "numbers" | "notes" | "redLetters", label: string, hint?: string) => (
    <label className="flex min-h-(--tap) cursor-pointer items-center gap-3">
      <input type="checkbox" checked={settings[key]} onChange={(e) => change({ [key]: e.target.checked })} />
      <span>
        {label}
        {hint && <span className="small faint block">{hint}</span>}
      </span>
    </label>
  );

  return (
    <div style={{ "--reading": `${FONT_PX[settings.size]}px` } as React.CSSProperties}>
      <div className="no-print sticky top-0 z-20 border-b bg-[var(--paper)]">
        <div className="mx-auto flex h-[52px] max-w-[1240px] items-center gap-1 px-2 sm:px-4">
          <Step to={prev} label="Previous chapter" sign="‹" />
          <ChapterPicker book={book} chapter={chapter} />
          <Step to={next} label="Next chapter" sign="›" />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <TranslationSelect value={translation} onChange={setTranslation} className="h-(--tap) max-sm:hidden" />
            <div ref={aaRef} className="relative">
              <button
                className="btn serif pointer-coarse:min-w-(--tap) !px-2.5"
                aria-expanded={aaOpen}
                aria-label="Reading settings"
                onClick={() => setAaOpen(!aaOpen)}
              >
                Aa
              </button>
              {aaOpen && (
                <div className="menu right-0 top-[calc(100%+0.4rem)] w-72 p-4 max-sm:-right-[5.25rem]">
                  <TranslationSelect
                    value={translation}
                    onChange={setTranslation}
                    long
                    className="mb-3 h-(--tap) w-full sm:hidden"
                  />
                  <div className="mb-2 flex items-center justify-between">
                    <span>Text size</span>
                    <span className="flex">
                      <button
                        className="btn serif"
                        onClick={() => resize(-1)}
                        disabled={settings.size === FONT_SIZES[0]}
                        aria-label="Smaller text"
                      >
                        A
                      </button>
                      <button
                        className="btn serif -ml-px text-[1.4rem]"
                        onClick={() => resize(1)}
                        disabled={settings.size === FONT_SIZES[FONT_SIZES.length - 1]}
                        aria-label="Larger text"
                      >
                        A
                      </button>
                    </span>
                  </div>
                  {flag("byVerse", "Start each verse on a new line")}
                  {flag("numbers", "Verse numbers")}
                  {flag("notes", "Footnote letters")}
                  {flag("redLetters", "Words of Jesus in red", "In the BSB, KJV and WEB")}
                  <button className="link mt-2 min-h-(--tap)" onClick={() => window.print()}>
                    Print this chapter
                  </button>
                  <p className="small faint mt-1 max-sm:hidden pointer-coarse:hidden">
                    Keys: ← and → change the chapter, + and − the text size, Esc closes the panel.
                  </p>
                </div>
              )}
            </div>
            <button className={`btn ${open ? "on" : ""}`} aria-pressed={open} onClick={() => setOpen(!open)}>
              Study
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1240px]">
        {headings.length > 1 && (
          <nav
            aria-label="In this chapter"
            className="no-print sticky top-[53px] hidden max-h-[calc(100dvh-53px)] w-[230px] shrink-0 self-start overflow-y-auto py-12 pl-5 pr-2 xl:block"
          >
            <ul className="small">
              {headings.map((h) => (
                <li key={h.verse}>
                  <a
                    href={`#v${h.verse}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goToVerse(h.verse);
                    }}
                    className="dim flex gap-2 py-1.5 leading-snug hover:text-[var(--red)]"
                  >
                    <span className="num w-6 shrink-0 text-right">{h.verse}</span>
                    {h.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className={`min-w-0 flex-1 ${open ? "stacked:pb-[62dvh]" : ""}`}>
          <article className="mx-auto max-w-[40rem] px-5 pb-16 pt-8 sm:pt-10">
            {chapter === 1 ? (
              <header className="mb-8 text-center">
                <h1 className="text-[2.6rem]">{book}</h1>
                <p className="dim mt-1">{meta.theme}</p>
                <p className="small faint mt-1">
                  {meta.author === "Unknown"
                    ? "Writer unknown"
                    : `By tradition ${meta.author.replace(" (tradition)", "")}`}
                  ,{" "}
                  {meta.dateWritten === "Unknown" || meta.dateWritten === "Uncertain"
                    ? "date uncertain"
                    : meta.dateWritten}
                </p>
              </header>
            ) : (
              <h1 className="sr-only">{title({ book, chapter })}</h1>
            )}
            <p className="print-only mb-4">
              {title({ book, chapter })}, {translationName(translation)}
            </p>
            {shown ? (
              <div
                onClick={onTextClick}
                className={[
                  "scripture",
                  settings.byVerse && "by-verse",
                  !settings.numbers && "no-numbers",
                  !settings.notes && "no-notes",
                  !settings.redLetters && "black",
                ]
                  .filter(Boolean)
                  .join(" ")}
                lang="en"
              >
                <ScriptureText
                  chapter={shown}
                  number={chapter}
                  byVerse={settings.byVerse}
                  from={range?.from}
                  to={range?.to}
                  highlights={highlights}
                  noted={noted}
                  variants={variantVerses}
                  found={found}
                />
              </div>
            ) : other.failed ? (
              <p>
                The {translationName(translation)} didn’t load.{" "}
                <button className="link" onClick={other.retry}>
                  Try again
                </button>{" "}
                or{" "}
                <button className="link" onClick={() => (setAsked(null), change({ translation: "BSB" }))}>
                  read the BSB
                </button>
                .
              </p>
            ) : (
              <p className="faint">Loading the {translationName(translation)}</p>
            )}
            {settings.notes && shown && <Footnotes notes={shown.n} />}
            <nav
              aria-label="Chapters"
              className="no-print serif mt-10 flex justify-between gap-6 border-t border-[var(--ink)] pt-3 text-[1.2rem]"
            >
              {prev ? (
                <Link href={href(prev)} className="link py-2.5">
                  {title(prev)}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link href={href(next)} className="link py-2.5">
                  {title(next)}
                </Link>
              )}
            </nav>
          </article>
        </div>
        {open && (
          <StudyPanel
            {...{ book, chapter, verses, translation, range, tab, setTab, annotations, variants }}
            setRange={(r) => {
              pick(r);
              if (r) document.getElementById(`v${r.to}`)?.scrollIntoView({ block: "nearest" });
            }}
            onClose={() => {
              setOpen(false);
              pick(null);
            }}
          />
        )}
      </div>

      {footnote && shown?.n[footnote.index] && (
        <p
          data-footnote
          role="note"
          className="no-print small fixed z-30 max-w-[17rem] border border-[var(--ink)] bg-[var(--paper)] px-3 py-2"
          style={{
            left: Math.max(8, Math.min(footnote.x - 20, window.innerWidth - 290)),
            top: Math.min(footnote.y + 6, window.innerHeight - 110),
          }}
        >
          {shown.n[footnote.index][1]}
        </p>
      )}
    </div>
  );
}

function TranslationSelect({
  value,
  onChange,
  long,
  className,
}: {
  value: TranslationId;
  onChange: (id: TranslationId) => void;
  long?: boolean;
  className: string;
}) {
  return (
    <select
      aria-label="Translation"
      value={value}
      onChange={(e) => onChange(e.target.value as TranslationId)}
      className={className}
    >
      {TRANSLATIONS.map((t) => (
        <option key={t.id} value={t.id} title={t.name}>
          {long ? t.name : t.id}
        </option>
      ))}
    </select>
  );
}

function Step({ to, label, sign }: { to: Place | null; label: string; sign: string }) {
  return to ? (
    <Link
      href={href(to)}
      aria-label={`${label}, ${title(to)}`}
      title={title(to)}
      className="grid h-(--tap) w-9 shrink-0 place-items-center text-[1.4rem] hover:text-[var(--red)] min-[360px]:pointer-coarse:w-11"
    >
      {sign}
    </Link>
  ) : (
    <span className="h-(--tap) w-9 shrink-0 min-[360px]:pointer-coarse:w-11" />
  );
}
