import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BOOKS, getBook } from "./data/books";
import { bookCode } from "./book-codes";
import { plainVerses, type Chapter, type PlainVerse } from "./scripture-text";
import { DEFAULT_TRANSLATION, type TranslationId } from "./translations";

/**
 * Everything the server reads lives in data/. next.config.ts lists the folders
 * each API route needs so they are packed with its function.
 */

const DATA = join(/* turbopackIgnore: true */ process.cwd(), "data");
const cache = new Map<string, Promise<unknown>>();
const MAX_FILES = 100;

/** Reads and keeps a JSON file. The oldest one goes when there are too many. */
export function readData<T>(path: string): Promise<T> {
  let hit = cache.get(path);
  if (!hit) {
    hit = readFile(join(DATA, path), "utf8").then((s) => JSON.parse(s));
    hit.catch(() => cache.delete(path));
    if (cache.size >= MAX_FILES) cache.delete(cache.keys().next().value as string);
    cache.set(path, hit);
  }
  return hit as Promise<T>;
}

/** The real name and chapter number for what came in on a URL, or null. */
export function resolveChapter(book: string, chapter: string | number) {
  let name: string;
  try {
    name = decodeURIComponent(book);
  } catch {
    return null;
  }
  const meta = getBook(name);
  const n = typeof chapter === "number" ? chapter : /^\d{1,3}$/.test(chapter) ? Number(chapter) : NaN;
  if (!meta || !(n >= 1 && n <= meta.chapters)) return null;
  return { meta, book: meta.name, chapter: n };
}

export async function loadChapter(
  book: string,
  chapter: number,
  translation: TranslationId = DEFAULT_TRANSLATION,
): Promise<Chapter> {
  const chapters = await readData<Chapter[]>(`text/${translation}/${bookCode(book)}.json`);
  return chapters[chapter - 1];
}

export async function loadVerses(
  book: string,
  chapter: number,
  translation: TranslationId = DEFAULT_TRANSLATION,
): Promise<PlainVerse[]> {
  return plainVerses(await loadChapter(book, chapter, translation));
}

export type VerseRow = { id: number; book: string; chapter: number; verse: number; text: string };

let whole: Promise<VerseRow[]> | undefined;

/** Every verse of the BSB in Bible order. `id` is the row in the search vectors. */
export function allVerses(): Promise<VerseRow[]> {
  whole ??= (async () => {
    const files = await Promise.all(
      BOOKS.map((b) => readFile(join(DATA, `text/${DEFAULT_TRANSLATION}/${bookCode(b.name)}.json`), "utf8")),
    );
    const rows: VerseRow[] = [];
    files.forEach((raw, i) => {
      (JSON.parse(raw) as Chapter[]).forEach((c, ch) => {
        for (const v of plainVerses(c)) {
          rows.push({ id: rows.length, book: BOOKS[i].name, chapter: ch + 1, verse: v.verse, text: v.text });
        }
      });
    });
    return rows;
  })();
  whole.catch(() => (whole = undefined));
  return whole;
}

export async function versesOf(books: readonly string[]): Promise<VerseRow[]> {
  const wanted = new Set(books);
  return (await allVerses()).filter((v) => wanted.has(v.book));
}
