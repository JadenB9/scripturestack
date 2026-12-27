/**
 * Embeds every verse and every headed passage of the BSB for the search page.
 *
 *   npx tsx scripts/build-search.ts
 *
 * Writes data/search/verses.i8 and passages.i8 (384 signed bytes per row, each
 * row scaled to its own largest value) and passages.json. One thread; about 15
 * minutes. Stop it and start it again whenever: it carries on from the rows
 * already in the file. Delete the .i8 files to start over.
 */
import { appendFileSync, existsSync, readFileSync, statSync, truncateSync, writeFileSync } from "node:fs";
import { BOOK_CODES } from "./book-codes.mjs";
import { DIMENSIONS, loadEmbedder } from "../src/lib/search/embed";
import { allVerses } from "../src/lib/bible";
import { BOOKS } from "../src/lib/data/books";
import { plainVerses, type Chapter } from "../src/lib/scripture-text";

const DIR = "data/search";

type Passage = [book: number, chapter: number, from: number, to: number, title: string];

const verses: string[] = [];
const passages: Passage[] = [];
const passageText: string[] = [];

BOOK_CODES.forEach((code, book) => {
  const chapters: Chapter[] = JSON.parse(readFileSync(`data/text/BSB/${code}.json`, "utf8"));
  chapters.forEach((c, i) => {
    const plain = plainVerses(c);
    for (const v of plain) verses.push(v.text);

    // A passage runs from its heading to the verse before the next one.
    const heads: Array<{ title: string; from: number }> = [];
    let title: string | null = null;
    for (const [kind, ...items] of c.b) {
      if (kind[0] === "H") title = items.filter((x) => typeof x === "string").join("");
      else if (title) {
        const first = items.find((x): x is number => typeof x === "number");
        if (first !== undefined) {
          heads.push({ title, from: first });
          title = null;
        }
      }
    }
    heads.forEach((h, k) => {
      const to = (heads[k + 1]?.from ?? plain[plain.length - 1].verse + 1) - 1;
      if (to < h.from) return;
      passages.push([book, i + 1, h.from, to, h.title]);
      const body = plain.filter((v) => v.verse >= h.from && v.verse <= to).map((v) => v.text);
      passageText.push(`${h.title}. ${body.join(" ")}`);
    });
  });
});

writeFileSync(`${DIR}/passages.json`, JSON.stringify(passages));
console.log(`${verses.length} verses, ${passages.length} passages`);

const embed = await loadEmbedder(DIR, 1);

async function run(file: string, texts: string[]) {
  let done = existsSync(file) ? Math.floor(statSync(file).size / DIMENSIONS) : 0;
  if (done) truncateSync(file, done * DIMENSIONS);
  const started = Date.now();
  const from = done;
  while (done < texts.length) {
    const rows: Int8Array[] = [];
    for (const text of texts.slice(done, done + 256)) {
      // One at a time: the 8-bit model gives slightly different vectors in a
      // padded batch, and a search query is never batched.
      const [v] = await embed([text]);
      const max = v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      rows.push(Int8Array.from(v, (x) => Math.round((x / max) * 127)));
    }
    appendFileSync(file, Buffer.concat(rows.map((r) => Buffer.from(r.buffer))));
    done += rows.length;
    if (done % 2048 < 256 || done === texts.length) {
      const each = (Date.now() - started) / (done - from);
      console.log(`${file} ${done}/${texts.length}, ${Math.round(((texts.length - done) * each) / 60000)} min left`);
    }
  }
}

await run(`${DIR}/verses.i8`, verses);
await run(`${DIR}/passages.i8`, passageText);

// How often other verses point to a verse, on a log scale. Search uses it as a
// small nudge, so that the well-known verse wins a near tie.
const rowOf = new Map((await allVerses()).map((v) => [`${v.book}|${v.chapter}|${v.verse}`, v.id]));
const votes = new Float64Array(verses.length);
for (const code of BOOK_CODES) {
  const chapters: Record<string, number[][]>[] = JSON.parse(readFileSync(`data/xrefs/${code}.json`, "utf8"));
  for (const [b, c, v, to, , n] of chapters.flatMap((c) => Object.values(c)).flat()) {
    const row = to ? undefined : rowOf.get(`${BOOKS[b].name}|${c}|${v}`);
    if (row !== undefined) votes[row] += n;
  }
}
const most = Math.log1p(votes.reduce((a, b) => Math.max(a, b), 0));
writeFileSync(
  `${DIR}/known.u8`,
  Uint8Array.from(votes, (n) => Math.round((255 * Math.log1p(n)) / most)),
);
process.exit(0);
