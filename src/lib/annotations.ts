/**
 * Notes and highlights, kept in this browser's localStorage. There is no
 * account and nothing is sent anywhere; export and import move them.
 * A highlight is an annotation without text.
 */

import { BOOKS } from "./data/books";

export type AnnotationType = "observation" | "interpretation" | "application" | "question" | "cross-ref" | "note";

export type AnnotationColor = "yellow" | "blue" | "green" | "purple" | "red";

export type Annotation = {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  type: AnnotationType;
  color: AnnotationColor;
  text: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
};

const STORE_KEY = "ss-annotations-v1";
/** What was in the store when part of it couldn't be read, so that saving never destroys it. */
const ASIDE_KEY = "ss-annotations-unreadable";
/** A random number that older versions gave each browser. Nothing used it. */
const OLD_DEVICE_KEY = "ss-device-id";
const LAST_DATE = 8.64e15;

export const ANN_TYPES: { value: AnnotationType; label: string }[] = [
  { value: "observation", label: "Observation" },
  { value: "interpretation", label: "Interpretation" },
  { value: "application", label: "Application" },
  { value: "question", label: "Question" },
  { value: "cross-ref", label: "Cross-reference" },
  { value: "note", label: "Note" },
];

export const ANN_COLORS: AnnotationColor[] = ["yellow", "blue", "green", "purple", "red"];

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * One note out of the store or an imported file, or null when there is no
 * telling which verse it belongs to. Small faults are put right, because one
 * bad date or a missing list of tags would otherwise break every page with notes.
 */
function clean(item: unknown): Annotation | null {
  if (!item || typeof item !== "object") return null;
  const a = item as Record<string, unknown>;
  const count = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n > 0;
  if (typeof a.id !== "string" || typeof a.book !== "string" || typeof a.text !== "string") return null;
  const book = BOOKS.find((b) => b.name === a.book);
  if (!book || !count(a.chapter) || a.chapter > book.chapters || !count(a.verse) || a.verse > 176) return null;
  const date = (n: unknown) => (typeof n === "number" && n > 0 && n < LAST_DATE ? n : 0);
  return {
    id: a.id,
    book: a.book,
    chapter: a.chapter,
    verse: a.verse,
    type: ANN_TYPES.find((t) => t.value === a.type)?.value ?? "note",
    color: ANN_COLORS.find((c) => c === a.color) ?? "yellow",
    text: a.text,
    tags: Array.isArray(a.tags) ? a.tags.filter((t) => typeof t === "string") : [],
    createdAt: date(a.createdAt) || date(a.updatedAt),
    updatedAt: date(a.updatedAt) || date(a.createdAt),
  };
}

/** The notes in a stored text, and whether all of it could be read. */
function parse(raw: string | null): { list: Annotation[]; whole: boolean } {
  if (!raw) return { list: [], whole: true };
  try {
    const found: unknown = JSON.parse(raw);
    if (!Array.isArray(found)) return { list: [], whole: false };
    const list = found.map(clean).filter((a) => a !== null);
    return { list, whole: list.length === found.length };
  } catch {
    return { list: [], whole: false };
  }
}

function readAll(): Annotation[] {
  if (typeof window === "undefined") return [];
  try {
    return parse(localStorage.getItem(STORE_KEY)).list;
  } catch {
    return []; // The browser keeps the store from us.
  }
}

/** False when the browser has no room or doesn't let the site keep anything. */
function writeAll(list: Annotation[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    const before = localStorage.getItem(STORE_KEY);
    if (before && !parse(before).whole) localStorage.setItem(ASIDE_KEY, before);
    localStorage.setItem(STORE_KEY, JSON.stringify(list));
    localStorage.removeItem(OLD_DEVICE_KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new CustomEvent("ss-annotations-updated"));
  return true;
}

/** What to say when one of the functions below returns false. */
export const NOT_SAVED = "This browser didn’t save that. Its storage for this site is full or turned off.";

export function listAnnotations(): Annotation[] {
  return readAll().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function listForChapter(book: string, chapter: number): Annotation[] {
  return readAll().filter((a) => a.book === book && a.chapter === chapter);
}

export function listForVerse(book: string, chapter: number, verse: number): Annotation[] {
  return readAll()
    .filter((a) => a.book === book && a.chapter === chapter && a.verse === verse)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createAnnotation(input: Omit<Annotation, "id" | "createdAt" | "updatedAt">): boolean {
  const now = Date.now();
  return writeAll([...readAll(), { ...input, id: uuid(), createdAt: now, updatedAt: now }]);
}

/** A note that another tab deleted in the meantime is put back. */
export function updateAnnotation(note: Annotation, patch: Partial<Annotation>): boolean {
  const list = readAll();
  const at = list.findIndex((a) => a.id === note.id);
  const next = { ...(list[at] ?? note), ...patch, id: note.id, updatedAt: Date.now() };
  if (at === -1) list.push(next);
  else list[at] = next;
  return writeAll(list);
}

export function deleteAnnotation(id: string): boolean {
  return writeAll(readAll().filter((a) => a.id !== id));
}

export function getAllTags(): string[] {
  const set = new Set<string>();
  for (const a of readAll()) for (const t of a.tags) set.add(t);
  return Array.from(set).sort();
}

const label = (a: Annotation) => ANN_TYPES.find((t) => t.value === a.type)?.label ?? "Note";

export function exportAsText(): string {
  return listAnnotations()
    .map(
      (a) =>
        `[${a.book} ${a.chapter}:${a.verse}] ${a.text ? `${label(a)}: ${a.text}` : "Highlight"}` +
        (a.tags.length ? ` [${a.tags.join(", ")}]` : ""),
    )
    .join("\n");
}

export function exportAsMarkdown(): string {
  const grouped = new Map<string, Annotation[]>();
  for (const a of listAnnotations()) {
    const key = `${a.book} ${a.chapter}:${a.verse}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(a);
  }
  const lines: string[] = ["# ScriptureStack notes", ""];
  for (const [ref, anns] of grouped) {
    lines.push(`## ${ref}`, "");
    for (const a of anns) {
      lines.push(a.text ? `**${label(a)}:** ${a.text}` : `Highlighted (${a.color})`);
      if (a.tags.length) lines.push("", `Tags: ${a.tags.join(", ")}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

export function exportAsJSON(): string {
  return JSON.stringify(listAnnotations(), null, 2);
}

/**
 * Restore annotations from an exportAsJSON() file. Every entry is checked
 * (anything could be in a file) and merged by id, keeping whichever copy was
 * updated last. Throws when the file isn't a list of notes.
 */
export function importFromJSON(raw: string): { added: number; updated: number; skipped: number; saved: boolean } {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("Expected a list of annotations");

  const list = readAll();
  const byId = new Map(list.map((a, i) => [a.id, i]));
  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const item of parsed) {
    const ann = clean(item);
    const idx = ann ? byId.get(ann.id) : undefined;
    if (ann && idx === undefined) {
      byId.set(ann.id, list.length);
      list.push(ann);
      added++;
    } else if (ann && idx !== undefined && ann.updatedAt > list[idx].updatedAt) {
      list[idx] = ann;
      updated++;
    } else {
      skipped++;
    }
  }

  return { added, updated, skipped, saved: added || updated ? writeAll(list) : true };
}

export function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Safari asks first and only then reads the file, so its address has to stay for a while.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const isHighlight = (a: Annotation) => !a.text;

/** Colors a verse, changes its color, or clears it when the color is the same. */
export function toggleHighlight(at: { book: string; chapter: number; verse: number }, color: AnnotationColor): boolean {
  const existing = listForVerse(at.book, at.chapter, at.verse).find(isHighlight);
  if (!existing) return createAnnotation({ ...at, type: "note", color, text: "", tags: [] });
  return existing.color === color ? deleteAnnotation(existing.id) : updateAnnotation(existing, { color });
}
