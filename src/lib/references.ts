import { loadVerses, readData, resolveChapter } from "./bible";
import { bookCode } from "./book-codes";
import { BOOKS } from "./data/books";

/** book, chapter, verse, last chapter and verse (0 when it is one verse), votes */
export type StoredRef = [number, number, number, number, number, number];

export type CrossReference = {
  book: string;
  chapter: number;
  verse: number;
  label: string;
  text: string;
  votes: number;
};
export type Pair = { from: { book: string; chapter: number; verse: number }; to: CrossReference };

const load = (book: string) => readData<Array<Record<string, StoredRef[]>>>(`xrefs/${bookCode(book)}.json`);

async function open(r: StoredRef): Promise<CrossReference> {
  const [b, chapter, verse, toChapter, toVerse, votes] = r;
  const book = BOOKS[b].name;
  const start = `${book === "Psalms" ? "Psalm" : book} ${chapter}:${verse}`;
  const one = !toChapter || (toChapter === chapter && toVerse === verse);
  const label = one ? start : `${start}–${toChapter === chapter ? toVerse : `${toChapter}:${toVerse}`}`;
  const text = (await loadVerses(book, chapter)).find((v) => v.verse === verse)?.text ?? "";
  return { book, chapter, verse, label, text, votes };
}

export async function referencesOf(book: string, chapter: number, verse: number, limit = 8) {
  const refs = (await load(book))[chapter - 1]?.[verse] ?? [];
  return Promise.all(refs.slice(0, limit).map(open));
}

/** The links out of one book that readers voted for most, to one other book or to any. */
export async function strongest(book: string, other: string | null, limit = 20): Promise<Pair[]> {
  if (!resolveChapter(book, "1")) return [];
  const self = BOOKS.findIndex((b) => b.name === book);
  const target = other ? BOOKS.findIndex((b) => b.name === other) : -1;
  const found: Array<{ chapter: number; verse: number; ref: StoredRef }> = [];
  (await load(book)).forEach((verses, c) => {
    for (const [verse, refs] of Object.entries(verses)) {
      for (const ref of refs) {
        if (target >= 0 ? ref[0] === target : ref[0] !== self)
          found.push({ chapter: c + 1, verse: Number(verse), ref });
      }
    }
  });
  found.sort((a, b) => b.ref[5] - a.ref[5]);
  // A few famous verses would fill the list, so each one gets two places.
  const used = new Map<string, number>();
  const picked = found.filter((f) => {
    const key = `${f.chapter}:${f.verse}`;
    used.set(key, (used.get(key) ?? 0) + 1);
    return used.get(key)! <= 2;
  });
  return Promise.all(
    picked
      .slice(0, limit)
      .map(async (f) => ({ from: { book, chapter: f.chapter, verse: f.verse }, to: await open(f.ref) })),
  );
}
