import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { allVerses, type VerseRow } from "../bible";
import { BOOKS } from "../data/books";
import { asQuery, DIMENSIONS, loadEmbedder, type Embedder } from "./embed";
import { buildKeywordIndex, queryStems, type KeywordIndex } from "./keywords";

/**
 * Search over the whole Bible, inside the function: no database and no outside
 * service. A query is turned into a vector and compared with one vector per
 * verse and one per headed passage; verses that also use the reader's words
 * move up. If the model can't be loaded the word search answers alone.
 */

const DIR = join(/* turbopackIgnore: true */ process.cwd(), "data/search");

type StoredPassage = [book: number, chapter: number, from: number, to: number, title: string];

export type Hit = VerseRow & { similarity: number };
export type PassageHit = { book: string; chapter: number; from: number; to: number; title: string; similarity: number };
export type SearchResult = {
  /** "words" means the meaning search was not available */
  mode: "meaning" | "words";
  results: Hit[];
  passages: PassageHit[];
};

type Vectors = { data: Int8Array; norms: Float32Array; rows: number };

async function readVectors(file: string): Promise<Vectors> {
  const raw = await readFile(join(DIR, file));
  const data = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  const rows = data.length / DIMENSIONS;
  const norms = new Float32Array(rows);
  for (let r = 0; r < rows; r++) {
    let sum = 0;
    for (let i = r * DIMENSIONS; i < (r + 1) * DIMENSIONS; i++) sum += data[i] * data[i];
    norms[r] = Math.sqrt(sum);
  }
  return { data, norms, rows };
}

function similarities(v: Vectors, q: Float32Array): Float32Array {
  const out = new Float32Array(v.rows);
  for (let r = 0; r < v.rows; r++) {
    let sum = 0;
    const at = r * DIMENSIONS;
    for (let i = 0; i < DIMENSIONS; i++) sum += v.data[at + i] * q[i];
    out[r] = sum / v.norms[r];
  }
  return out;
}

type Words = { verses: VerseRow[]; keywords: KeywordIndex };
type Meaning = {
  embed: Embedder;
  verses: Vectors;
  passages: Vectors;
  list: StoredPassage[];
  /** 0 to 255: how much the cross-references point to the verse */
  known: Uint8Array;
  /** row of a verse -> its passage, or -1 */
  passageOf: Int16Array;
};

let words: Promise<Words> | undefined;
let meaning: Promise<Meaning> | undefined;

function loadWords(): Promise<Words> {
  words ??= allVerses().then((verses) => ({ verses, keywords: buildKeywordIndex(verses.map((v) => v.text)) }));
  words.catch(() => (words = undefined));
  return words;
}

function loadMeaning(): Promise<Meaning> {
  meaning ??= (async () => {
    const [embed, verses, passages, list, known, rows] = await Promise.all([
      loadEmbedder(DIR),
      readVectors("verses.i8"),
      readVectors("passages.i8"),
      readFile(join(DIR, "passages.json"), "utf8").then((s) => JSON.parse(s) as StoredPassage[]),
      readFile(join(DIR, "known.u8")),
      allVerses(),
    ]);
    const passageOf = new Int16Array(rows.length).fill(-1);
    const byChapter = new Map<string, number[]>();
    list.forEach(([b, c], i) => {
      const key = `${BOOKS[b].name}|${c}`;
      byChapter.set(key, [...(byChapter.get(key) ?? []), i]);
    });
    for (const v of rows) {
      const i = byChapter.get(`${v.book}|${v.chapter}`)?.find((p) => v.verse >= list[p][2] && v.verse <= list[p][3]);
      if (i !== undefined) passageOf[v.id] = i;
    }
    return { embed, verses, passages, list, known, passageOf };
  })();
  meaning.catch(() => (meaning = undefined));
  return meaning;
}

// Fitted on 30 questions and checked on 61 others. They belong to the model:
// fit them again when it changes.
const PASSAGE_WEIGHT = 0.5;
const WORDS_WEIGHT = 0.062;
const KNOWN_WEIGHT = 0.124;
/** What a passage scores on average, for the verses that belong to none. */
const NO_PASSAGE = 0.23;

/** Takes the best, then the best that isn't nearly the same verse again (MMR). */
function pickVaried(pool: number[], score: Float32Array, v: Vectors, limit: number): number[] {
  const cosine = (a: number, b: number) => {
    let sum = 0;
    for (let i = 0; i < DIMENSIONS; i++) sum += v.data[a * DIMENSIONS + i] * v.data[b * DIMENSIONS + i];
    return sum / (v.norms[a] * v.norms[b]);
  };
  const left = [...pool];
  const closest = new Map(left.map((r) => [r, 0]));
  const picked: number[] = [];
  while (picked.length < limit && left.length) {
    let best = 0;
    let bestValue = -Infinity;
    left.forEach((r, i) => {
      // Two verses about one subject sit between 0.75 and 0.87; parallels are above 0.9.
      const value = score[r] - 0.8 * Math.max(0, closest.get(r)! - 0.88);
      if (value > bestValue) {
        bestValue = value;
        best = i;
      }
    });
    const [row] = left.splice(best, 1);
    picked.push(row);
    for (const r of left) closest.set(r, Math.max(closest.get(r)!, cosine(r, row)));
  }
  return picked;
}

export async function search(query: string, limit: number, diversify: boolean): Promise<SearchResult> {
  const { verses, keywords } = await loadWords();
  const matched = keywords.score(queryStems(query));
  let top = 0;
  for (const s of matched.values()) top = Math.max(top, s);

  try {
    const m = await loadMeaning();
    const [q] = await m.embed([asQuery(query)]);
    const byVerse = similarities(m.verses, q);
    const byPassage = similarities(m.passages, q);

    const score = new Float32Array(verses.length);
    for (let r = 0; r < score.length; r++) {
      const p = m.passageOf[r];
      score[r] = byVerse[r] + PASSAGE_WEIGHT * (p < 0 ? NO_PASSAGE : byPassage[p]) + (KNOWN_WEIGHT * m.known[r]) / 255;
    }
    for (const [r, s] of matched) score[r] += WORDS_WEIGHT * (s / top);

    const pool = Array.from(score.keys())
      .sort((a, b) => score[b] - score[a])
      .slice(0, diversify ? limit * 4 : limit);
    const rows = diversify ? pickVaried(pool, score, m.verses, limit) : pool;
    const passages = Array.from(byPassage.keys())
      .sort((a, b) => byPassage[b] - byPassage[a])
      .slice(0, 5)
      .map((i) => {
        const [b, chapter, from, to, title] = m.list[i];
        return { book: BOOKS[b].name, chapter, from, to, title, similarity: round(byPassage[i]) };
      });
    return { mode: "meaning", results: rows.map((r) => ({ ...verses[r], similarity: round(byVerse[r]) })), passages };
  } catch (err) {
    console.error("meaning search failed, using words only", err);
    const rows = [...matched].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, limit);
    return {
      mode: "words",
      results: rows.map(([r, s]) => ({ ...verses[r], similarity: round(s / top) })),
      passages: [],
    };
  }
}

const round = (n: number) => Math.round(n * 1000) / 1000;
