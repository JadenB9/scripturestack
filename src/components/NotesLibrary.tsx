"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ANN_TYPES,
  type Annotation,
  type AnnotationType,
  deleteAnnotation,
  downloadFile,
  exportAsJSON,
  exportAsMarkdown,
  exportAsText,
  importFromJSON,
  isHighlight,
  listAnnotations,
  NOT_SAVED,
} from "@/lib/annotations";
import { BOOKS } from "@/lib/data/books";
import { readHref, refLabel } from "@/lib/reference";
import { useJson } from "@/lib/use-json";
import { NoteEditor } from "./NoteEditor";
import { Pick, SearchField } from "./Pick";

type Kind = "" | "highlight" | AnnotationType;
type Order = "newest" | "oldest" | "canonical";

const PAGE = 30;
const PLACE = new Map(BOOKS.map((b, i) => [b.name, i]));
const kindOf = (a: Annotation): Kind => (isHighlight(a) ? "highlight" : a.type);
const kindLabel = (k: Kind) => (k === "highlight" ? "Highlight" : ANN_TYPES.find((t) => t.value === k)?.label);

const EXPORTS = {
  txt: () => downloadFile(exportAsText(), "annotations.txt", "text/plain"),
  md: () => downloadFile(exportAsMarkdown(), "annotations.md", "text/markdown"),
  json: () => downloadFile(exportAsJSON(), "annotations.json", "application/json"),
};

const byPlace = (a: Annotation, b: Annotation) =>
  (PLACE.get(a.book) ?? 99) - (PLACE.get(b.book) ?? 99) || a.chapter - b.chapter || a.verse - b.verse;

export function NotesLibrary() {
  const [items, setItems] = useState<Annotation[] | null>(null);
  const [kind, setKind] = useState<Kind>("");
  const [tag, setTag] = useState("");
  const [book, setBook] = useState("");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<Order>("newest");
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = () => setItems(listAnnotations());
    load();
    window.addEventListener("ss-annotations-updated", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("ss-annotations-updated", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const all = useMemo(() => items ?? [], [items]);
  const tags = useMemo(() => [...new Set(all.flatMap((a) => a.tags))].sort(), [all]);
  const books = useMemo(
    () => [...new Set(all.map((a) => a.book))].sort((a, b) => (PLACE.get(a) ?? 99) - (PLACE.get(b) ?? 99)),
    [all],
  );
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter(
      (a) =>
        (!kind || kindOf(a) === kind) &&
        (!tag || a.tags.includes(tag)) &&
        (!book || a.book === book) &&
        (!q || `${a.text} ${refLabel(a)} ${a.tags.join(" ")}`.toLowerCase().includes(q)),
    );
    return list.sort(
      order === "canonical"
        ? byPlace
        : (a, b) => (order === "newest" ? b.updatedAt - a.updatedAt : a.updatedAt - b.updatedAt),
    );
  }, [all, kind, tag, book, query, order]);

  const bring = async (f: File) => {
    try {
      const { added, updated, skipped, saved } = importFromJSON(await f.text());
      setSaid(
        saved
          ? `${added} added${updated ? `, ${updated} updated` : ""}${skipped ? `, ${skipped} skipped` : ""}`
          : NOT_SAVED,
      );
    } catch {
      setSaid("That file isn’t a notes export (annotations.json).");
    }
  };

  const importer = (
    <>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) bring(f);
          e.target.value = "";
        }}
      />
      <button className="link min-h-(--tap)" onClick={() => file.current?.click()}>
        Import a JSON export
      </button>
    </>
  );

  if (!items) return null;
  if (!items.length) {
    return (
      <div className="grid justify-items-start gap-4">
        <MarginSketch />
        <p className="max-w-[32rem]">
          Nothing here yet. Open a chapter and pick a verse, then choose a color or write a note.
        </p>
        <p className="flex flex-wrap items-center gap-x-5">
          <Link href="/read/Genesis/1" className="btn btn-main">
            Open Genesis 1
          </Link>
          {importer}
        </p>
        <p role="status">{said}</p>
      </div>
    );
  }

  const highlights = all.filter(isHighlight).length;
  const week = all.filter((a) => a.createdAt > Date.now() - 7 * 86_400_000).length;
  const filtered = kind || tag || book || query.trim();

  return (
    <>
      <p className="mb-6">
        {count(all.length - highlights, "note")} and {count(highlights, "highlight")} in {count(books.length, "book")},{" "}
        {week} from the last seven days.
      </p>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <SearchField value={query} onChange={setQuery} />
        <Pick
          label="Kind"
          value={kind}
          onChange={setKind}
          options={[["", "All"], ["highlight", "Highlight"], ...ANN_TYPES.map((t) => [t.value, t.label] as const)]}
        />
        <Pick
          label="Book"
          value={book}
          onChange={setBook}
          options={[["", "All"], ...books.map((b) => [b, b] as const)]}
        />
        {tags.length > 0 && (
          <Pick
            label="Tag"
            value={tag}
            onChange={setTag}
            options={[["", "All"], ...tags.map((t) => [t, t] as const)]}
          />
        )}
        <Pick
          label="Order"
          value={order}
          onChange={setOrder}
          options={[
            ["newest", "Newest first"],
            ["oldest", "Oldest first"],
            ["canonical", "As in the Bible"],
          ]}
        />
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-x-5 border-b pb-3">
        <span>
          Export as{" "}
          <button className="link min-h-(--tap)" onClick={EXPORTS.txt}>
            text
          </button>
          ,{" "}
          <button className="link min-h-(--tap)" onClick={EXPORTS.md}>
            Markdown
          </button>{" "}
          or{" "}
          <button className="link min-h-(--tap)" onClick={EXPORTS.json}>
            JSON
          </button>
        </span>
        {importer}
        <span role="status" className="dim">
          {said}
        </span>
      </div>

      {filtered && (
        <p className="mb-2">
          {shown.length ? `${shown.length} of ${all.length}.` : "Nothing matches."}{" "}
          <button className="link" onClick={() => (setKind(""), setTag(""), setBook(""), setQuery(""))}>
            Show everything
          </button>
        </p>
      )}
      <ul>
        {shown.slice(0, limit).map((a) => (
          <li key={a.id} className="grid gap-x-8 gap-y-2 border-b py-5 md:grid-cols-[1fr_1fr]">
            <div>
              <Link href={readHref(a)} className="link tap">
                {refLabel(a)}
              </Link>
              <VerseText at={a} />
            </div>
            <div>
              {editing === a.id ? (
                <NoteEditor at={a} editing={a} onDone={() => setEditing(null)} />
              ) : (
                <>
                  <p className="whitespace-pre-wrap">{a.text}</p>
                  <p className="small faint mt-1 flex flex-wrap items-center gap-x-3">
                    <span>{kindLabel(kindOf(a))}</span>
                    <time dateTime={new Date(a.updatedAt).toISOString()}>
                      {new Date(a.updatedAt).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </time>
                    {a.tags.map((t) => (
                      <button key={t} className="link min-h-8 pointer-coarse:min-h-11" onClick={() => setTag(t)}>
                        {t}
                      </button>
                    ))}
                    <button className="link min-h-8 pointer-coarse:min-h-11" onClick={() => setEditing(a.id)}>
                      {isHighlight(a) ? "Add a note" : "Edit"}
                    </button>
                    <button
                      className="link min-h-8 pointer-coarse:min-h-11"
                      onClick={() =>
                        confirm(`Delete this ${isHighlight(a) ? "highlight" : "note"}?`) && deleteAnnotation(a.id)
                      }
                    >
                      Delete
                    </button>
                  </p>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {shown.length > limit && (
        <button className="btn mt-6" onClick={() => setLimit(limit + PAGE)}>
          Show {Math.min(PAGE, shown.length - limit)} more
        </button>
      )}
    </>
  );
}

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;

function VerseText({ at }: { at: Annotation }) {
  const { data } = useJson<{ verses: Array<{ verse: number; text: string }> }>(
    `/api/read/${encodeURIComponent(at.book)}/${at.chapter}?translation=BSB`,
  );
  const text = data?.verses.find((v) => v.verse === at.verse)?.text;
  return (
    <p className="serif mt-1 min-h-[1.6em] text-[1.08rem] leading-[1.6]">
      <span style={{ background: `var(--hl-${at.color})` }} className="box-decoration-clone px-0.5">
        {text}
      </span>
    </p>
  );
}

/** A page with a pointing hand in the margin, as readers used to draw. */
function MarginSketch() {
  return (
    <svg
      width="230"
      height="120"
      viewBox="0 0 230 120"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M96 4h130v112H96z" stroke="var(--rule-2)" />
      <g stroke="var(--rule-2)" strokeWidth="3">
        <path d="M110 20h100M110 32h94M110 44h102M110 80h98M110 92h102M110 104h60" />
      </g>
      <path d="M108 51h104v21H108z" fill="var(--hl-yellow)" stroke="none" />
      <path d="M110 57h100M110 68h84" strokeWidth="3" />
      <path
        d="M84 60c-2-3-6-3-9-3H51c-2-4-7-7-12-8M75 57c3 0 9 1 9 3s-6 3-9 3H58M58 63c5 0 6 6 1 6 5 1 4 6-1 6 4 1 3 6-2 6-7 0-13-1-18-4M39 49c-4 6-5 22-1 28"
        strokeWidth="1.5"
      />
      <path d="M36 46c-6 7-6 26 0 34l-14 5c-6-10-7-33-1-45z" fill="var(--red-fill)" stroke="none" />
    </svg>
  );
}
