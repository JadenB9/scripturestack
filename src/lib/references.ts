import { loadVerses, readData } from "./bible";
import { bookCode } from "./book-codes";
import { CHAPTERS, FIRST_CHAPTER } from "./chapters";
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
export type Verse = Omit<CrossReference, "votes">;
export type VerseLinks = { from: Verse; references: CrossReference[]; total: number };
export type Pair = { from: Verse; to: Verse; votes: number };

const load = (book: string) => readData<Array<Record<string, StoredRef[]>>>(`xrefs/${bookCode(book)}.json`);

async function open([b, chapter, verse, toChapter, toVerse]: number[]): Promise<Verse> {
  const book = BOOKS[b].name;
  const start = `${book === "Psalms" ? "Psalm" : book} ${chapter}:${verse}`;
  const one = !toChapter || (toChapter === chapter && toVerse === verse);
  const label = one ? start : `${start}–${toChapter === chapter ? toVerse : `${toChapter}:${toVerse}`}`;
  const text = (await loadVerses(book, chapter)).find((v) => v.verse === verse)?.text ?? "";
  return { book, chapter, verse, label, text };
}

export async function referencesOf(book: string, chapter: number, verse: number, limit = 8): Promise<CrossReference[]> {
  const refs = (await load(book))[chapter - 1]?.[verse] ?? [];
  return Promise.all(refs.slice(0, limit).map(async (r) => ({ ...(await open(r)), votes: r[5] })));
}

/** One verse with the places it points to, the most votes first. */
export async function verseLinks(book: string, chapter: number, verse: number, limit = 40): Promise<VerseLinks | null> {
  const from = await open([BOOKS.findIndex((b) => b.name === book), chapter, verse]);
  if (!from.text) return null;
  const total = (await load(book))[chapter - 1]?.[verse]?.length ?? 0;
  return { from, references: await referencesOf(book, chapter, verse, limit), total };
}

/** A stretch of chapters: a whole book, or one chapter of it. */
export type Place = { book: string; chapter?: number };
const span = ({ book, chapter }: Place): [from: number, to: number] => {
  const b = BOOKS.findIndex((x) => x.name === book);
  const first = FIRST_CHAPTER[b];
  return chapter ? [first + chapter - 1, first + chapter - 1] : [first, first + BOOKS[b].chapters - 1];
};

type Row = [from: number, to: number, votes: number, fromVerse: number[], toVerse: number[]];
let byChapter: Promise<Row[][]> | undefined;

/** Every reference, listed under both of its chapters with that chapter first. */
function everyReference() {
  byChapter ??= (async () => {
    const rows: Row[][] = Array.from({ length: CHAPTERS }, () => []);
    const books = await Promise.all(BOOKS.map((b) => load(b.name)));
    books.forEach((chapters, b) =>
      chapters.forEach((verses, c) => {
        for (const [verse, refs] of Object.entries(verses)) {
          for (const ref of refs) {
            const from = FIRST_CHAPTER[b] + c;
            const to = FIRST_CHAPTER[ref[0]] + ref[1] - 1;
            const here = [b, c + 1, Number(verse), 0, 0];
            rows[from].push([from, to, ref[5], here, ref]);
            if (from !== to) rows[to].push([to, from, ref[5], ref, here]);
          }
        }
      }),
    );
    for (const list of rows) list.sort((x, y) => y[2] - x[2]);
    return rows;
  })();
  byChapter.catch(() => (byChapter = undefined));
  return byChapter;
}

/** The links of one place that readers voted for most, to one other place or to any. */
export async function strongest(place: Place, other: Place | null, limit = 20): Promise<Pair[]> {
  const all = await everyReference();
  const [from, to] = span(place);
  const [low, high] = other ? span(other) : span(place);
  const inside = (row: Row) => row[1] >= low && row[1] <= high;
  const found = all
    .slice(from, to + 1)
    .flat()
    .filter((row) => (other ? inside(row) : !inside(row)))
    .sort((x, y) => y[2] - x[2]);

  // A few famous verses would fill the list, so each one gets two places. The
  // same two verses often stand in the data twice, once from each side.
  const used = new Map<string, number>();
  const seen = new Set<string>();
  const picked: Row[] = [];
  for (const row of found) {
    if (picked.length === limit) break;
    const [a, b] = [row[3].slice(0, 3).join(), row[4].slice(0, 3).join()];
    if (seen.has(`${a} ${b}`) || seen.has(`${b} ${a}`)) continue;
    const times = (used.get(a) ?? 0) + 1;
    if (times > 2) continue;
    used.set(a, times);
    seen.add(`${a} ${b}`);
    picked.push(row);
  }
  return Promise.all(
    picked.map(async ([, , votes, a, b]) => ({ from: await open(a), to: await open(b), votes })),
  );
}
