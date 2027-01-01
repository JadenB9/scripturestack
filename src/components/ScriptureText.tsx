import Link from "next/link";
import { Fragment, memo, type ReactNode } from "react";
import { BOOKS } from "@/lib/data/books";
import { isHeading, isNoteRef, type Block, type Chapter, type Inline } from "@/lib/scripture-text";

const noteLetter = (i: number) =>
  (i >= 26 ? String.fromCharCode(96 + Math.floor(i / 26)) : "") + String.fromCharCode(97 + (i % 26));

const PARAGRAPH: Record<string, string> = {
  p: "",
  m: "flush",
  c: "center",
  i: "list",
  q: "line",
  r: "line deep",
  e: "right",
  l: "list",
  k: "flush added",
};

/** LORD and GOD stand for the divine name and are set in small capitals. */
function withDivineName(text: string): ReactNode {
  const parts = text.split(/\b(LORD|GOD)(?=\b)/);
  if (parts.length === 1) return text;
  return parts.map((p, i) =>
    i % 2 ? (
      <Fragment key={i}>
        {p[0]}
        <span className="smcp">{p.slice(1)}</span>
      </Fragment>
    ) : (
      p
    ),
  );
}

function styled(item: string | [string, string], key: number): ReactNode {
  if (typeof item === "string") return <Fragment key={key}>{withDivineName(item)}</Fragment>;
  const [style, text] = item;
  const name = `${style.includes("j") ? "jesus " : ""}${style.includes("a") ? "added" : ""}`.trim();
  return name ? (
    <span key={key} className={name}>
      {withDivineName(text)}
    </span>
  ) : (
    <Fragment key={key}>{withDivineName(text)}</Fragment>
  );
}

const PARALLEL = new RegExp(`(${BOOKS.map((b) => b.name).join("|")}|Psalm) (\\d+)(?::(\\d+))?`);

/** "(Matthew 3:1–12; Luke 3:1–20)" with each reference linked. */
function parallels(text: string): ReactNode {
  return text.split(/(; |[()])/).map((part, i) => {
    const m = PARALLEL.exec(part);
    if (!m) return part;
    const book = m[1] === "Psalm" ? "Psalms" : m[1];
    return (
      <Link key={i} className="link tap" href={`/read/${encodeURIComponent(book)}/${m[2]}${m[3] ? `#v${m[3]}` : ""}`}>
        {part}
      </Link>
    );
  });
}

/** One paragraph per verse, with headings left where they are. */
function verseByVerse(blocks: Block[]): Block[] {
  const out: Block[] = [];
  let line: Block | null = null;
  for (const block of blocks) {
    const [kind, ...items] = block;
    if (isHeading(kind)) {
      out.push(block);
      line = null;
      continue;
    }
    let first = true;
    for (const item of items) {
      if (typeof item === "number" || !line) out.push((line = ["m+"]));
      else if (first && !isNoteRef(item)) line.push(" ");
      line.push(item);
      first = false;
    }
  }
  return out;
}

type Props = {
  chapter: Chapter;
  number: number;
  byVerse?: boolean;
  /** The chosen verses */
  from?: number;
  to?: number;
  highlights?: Map<number, string>;
  /** Verses with a note in the margin */
  noted?: Set<number>;
  /** Verses where the manuscripts differ */
  variants?: number[];
  found?: number | null;
};

function ScriptureTextBase({ chapter, number, byVerse, from = 0, to = 0, highlights, noted, variants, found }: Props) {
  const blocks = byVerse ? verseByVerse(chapter.b) : chapter.b;
  const opening = blocks.findIndex(([kind]) => !isHeading(kind));
  // The chapter number drops into the first paragraph. In front of poetry it
  // would break the lines, so there it stands above them.
  const openingLength =
    opening < 0
      ? 0
      : blocks[opening].reduce(
          (n: number, x) => n + (typeof x === "string" ? x.length : Array.isArray(x) ? String(x[1]).length : 0),
          0,
        );
  const drops = !byVerse && openingLength > 140 && /^[pm]/.test(blocks[opening][0]);
  let verse = 0;

  const inline = (items: Inline[], isOpening: boolean) => {
    const out: ReactNode[] = [];
    let run: ReactNode[] = [];
    const close = (key: string) => {
      if (!run.length) return;
      const classes = [
        "verse",
        verse >= from && verse <= to && from ? "picked" : "",
        highlights?.has(verse) ? `hl-${highlights.get(verse)}` : "",
        found === verse ? "found" : "",
      ];
      out.push(
        <span key={key} data-v={verse} className={classes.filter(Boolean).join(" ")}>
          {run}
        </span>,
      );
      run = [];
    };
    items.forEach((item, i) => {
      if (typeof item === "number") {
        close(`t${i}`);
        verse = item;
        run.push(
          <a
            key={i}
            id={`v${item}`}
            href={`#v${item}`}
            data-v={item}
            aria-label={isOpening && drops && i === 0 ? `Chapter ${number}, verse ${item}` : `Verse ${item}`}
            className={isOpening && drops && i === 0 ? "drop num" : "vn num"}
          >
            {isOpening && drops && i === 0 ? number : item}
          </a>,
        );
        if (noted?.has(item)) run.push(<NoteMark key={`n${i}`} verse={item} />);
        if (variants?.includes(item)) {
          run.push(
            <button
              key={`x${i}`}
              data-variant={item}
              className="fn"
              aria-label={`Manuscripts differ at verse ${item}`}
              title="Manuscripts differ here"
            >
              †
            </button>,
          );
        }
      } else if (isNoteRef(item)) {
        run.push(
          <button key={i} data-note={item[1]} className="fn" aria-label={`Footnote ${noteLetter(item[1])}`}>
            {noteLetter(item[1])}
          </button>,
        );
      } else run.push(styled(item as string | [string, string], i));
    });
    close("end");
    return out;
  };

  return (
    <>
      {blocks.map(([rawKind, ...items], i) => {
        const kind = rawKind.replace("+", "");
        const text = () =>
          items.map((x) => (typeof x === "string" ? x : Array.isArray(x) && x[0] !== "f" ? x[1] : "")).join("");
        if (kind === "M")
          return (
            <h2 key={i} className="major">
              {text()}
            </h2>
          );
        if (kind === "H") return <h2 key={i}>{withDivineName(text())}</h2>;
        if (kind === "h") return <h3 key={i}>{withDivineName(text())}</h3>;
        if (kind === "x")
          return (
            <div key={i} className="parallels">
              {parallels(text())}
            </div>
          );
        if (kind === "d")
          return (
            <div key={i} className="title">
              {withDivineName(text())}
            </div>
          );
        const gap = rawKind.endsWith("+");
        return (
          <Fragment key={i}>
            {i === opening && !drops && !byVerse && (
              <span className="drop above num" aria-hidden="true">
                {number}
              </span>
            )}
            <p
              className={[PARAGRAPH[kind] ?? "", gap ? "gap" : "", i === opening ? "first" : ""]
                .filter(Boolean)
                .join(" ")}
            >
              {inline(items, i === opening)}
            </p>
          </Fragment>
        );
      })}
    </>
  );
}

function NoteMark({ verse }: { verse: number }) {
  return (
    <button
      data-open-notes={verse}
      className="fn !text-[var(--ink)]"
      aria-label={`Your note on verse ${verse}`}
      title="Your note"
    >
      <svg width="0.95em" height="0.95em" viewBox="0 0 10 10" className="inline" aria-hidden="true">
        <path d="M1 9l.8-2.6L7 1.2 8.8 3 3.6 8.2z" fill="none" stroke="currentColor" />
      </svg>
    </button>
  );
}

export const ScriptureText = memo(ScriptureTextBase);

export function Footnotes({ notes }: { notes: Chapter["n"] }) {
  if (!notes.length) return null;
  return (
    <ol className="small dim mt-10 border-t pt-4" aria-label="Footnotes">
      {notes.map(([verse, text], i) => (
        <li key={i} className="mb-1">
          <span className="num mr-2 text-[var(--ink)]">
            {verse}
            <sup> {noteLetter(i)}</sup>
          </span>
          {text}
        </li>
      ))}
    </ol>
  );
}
