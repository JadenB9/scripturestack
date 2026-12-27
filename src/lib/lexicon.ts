import { readData, type VerseRow, loadVerses } from "./bible";
import { BOOKS } from "./data/books";

/**
 * Strong's dictionary (1890), with how the BSB translates each word and where
 * it occurs. scripts/build-study.mjs writes the files.
 */

type Stored = [
  lemma: string,
  transliteration: string,
  pronunciation: string,
  definition: string,
  derivation: string,
  kjv: string,
  count: number,
  renderings: Array<[english: string, times: number]>,
];

export type LexiconEntry = {
  strongs: string;
  language: "Hebrew" | "Greek";
  lemma: string;
  transliteration: string;
  pronunciation: string;
  definition: string;
  derivation: string;
  kjv: string;
  count: number;
  renderings: Array<{ english: string; times: number }>;
};

const words = (letter: string) => readData<Record<string, Stored>>(`lexicon/${letter}.json`);

/** "g26", "G0026" -> "G26" */
export function parseStrongs(s: string): string | null {
  const m = /^([gh])0*([1-9]\d{0,3})$/i.exec(s.trim());
  return m && m[1].toUpperCase() + m[2];
}

function toEntry(strongs: string, e: Stored): LexiconEntry {
  return {
    strongs,
    language: strongs[0] === "H" ? "Hebrew" : "Greek",
    lemma: e[0],
    transliteration: e[1],
    pronunciation: e[2],
    definition: e[3],
    derivation: e[4],
    kjv: e[5],
    count: e[6],
    renderings: e[7].map(([english, times]) => ({ english, times })),
  };
}

export async function lookupStrongs(number: string): Promise<LexiconEntry | null> {
  const id = parseStrongs(number);
  if (!id) return null;
  const e = (await words(id[0]))[id.slice(1)];
  return e ? toEntry(id, e) : null;
}

/** The Hebrew and Greek words the BSB most often translates with an English word. */
export async function lookupEnglish(english: string, limit = 12): Promise<LexiconEntry[]> {
  const wanted = english.trim().toLowerCase();
  if (!/^[a-z' -]{2,40}$/.test(wanted)) return [];
  const found: Array<{ entry: LexiconEntry; times: number }> = [];
  for (const letter of ["H", "G"]) {
    for (const [id, e] of Object.entries(await words(letter))) {
      let times = 0;
      for (const [text, n] of e[7]) {
        if (` ${text.toLowerCase()} `.includes(` ${wanted} `)) times += n;
      }
      if (times) found.push({ entry: toEntry(letter + id, e), times });
    }
  }
  return found
    .sort((a, b) => b.times - a.times)
    .slice(0, limit)
    .map((f) => f.entry);
}

const PAGE = 60;

/** The verses a word is used in, a page at a time, with their text. */
export async function occurrences(strongs: string, page: number) {
  const steps = (await readData<Record<string, number[]>>(`lexicon/${strongs[0]}-verses.json`))[strongs.slice(1)] ?? [];
  let at = 0;
  const ids = steps.map((n) => (at += n));
  const verses: Array<Omit<VerseRow, "id">> = [];
  for (const id of ids.slice(page * PAGE, (page + 1) * PAGE)) {
    const book = BOOKS[Math.floor(id / 1e6)].name;
    const chapter = Math.floor((id % 1e6) / 1e3);
    const verse = id % 1e3;
    const text = (await loadVerses(book, chapter)).find((v) => v.verse === verse)?.text ?? "";
    verses.push({ book, chapter, verse, text });
  }
  return { total: ids.length, verses };
}
