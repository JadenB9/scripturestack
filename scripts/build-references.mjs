/**
 * The cross-references: every verse's own list, and how often chapters and books
 * point to each other.
 *
 *   node scripts/build-references.mjs <folder>
 *
 * <folder> holds cross_references.txt from
 * https://www.openbible.info/labs/cross-references/ (CC BY). References that
 * readers voted down to nothing are left out.
 *
 * Writes data/xrefs/<BOOK>.json, data/xrefs/books.json and data/xrefs/about.json,
 * and for the wall public/references/chapters.bin (how many references each
 * chapter has, then pairs of chapters and how many join them, the most first)
 * and titles.json (the first heading of each chapter in the BSB).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOK_CODES } from "./book-codes.mjs";

/** The wall leaves out chapters joined by fewer references than this. */
const LEAST = 3;

// OSIS book ids in Bible order
const OSIS =
  "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(
    " ",
  );
const osis = new Map(OSIS.map((n, i) => [n, i]));
const parse = (s) => {
  const [b, c, v] = s.split(".");
  if (!osis.has(b)) throw new Error(`unknown book ${b}`);
  return [osis.get(b), Number(c), Number(v)];
};

// The number of the first chapter of each book, counted through the Bible
let chapters = 0;
const titles = [];
const first = BOOK_CODES.map((code) => {
  const at = chapters;
  for (const { b } of JSON.parse(readFileSync(`data/text/BSB/${code}.json`, "utf8"))) {
    const heading = b.find(([kind]) => kind[0] === "H");
    titles.push(heading?.filter((x, i) => i && typeof x === "string").join("") ?? "");
    chapters++;
  }
  return at;
});
if (chapters !== 1189) throw new Error(`expected 1,189 chapters, got ${chapters}`);

const [head, ...lines] = readFileSync(join(process.argv[2], "cross_references.txt"), "utf8").trim().split(/\r?\n/);
const refs = BOOK_CODES.map(() => []);
const books = new Map();
const pairs = new Map();
const totals = new Uint16Array(chapters);
const count = (map, a, b) => {
  const key = Math.min(a, b) * 10000 + Math.max(a, b);
  map.set(key, (map.get(key) ?? 0) + 1);
};
let kept = 0;
for (const line of lines) {
  const [from, to, votes] = line.split("\t");
  if (Number(votes) < 1) continue;
  kept++;
  const [b, c, v] = parse(from);
  const [start, end] = to.split("-").map(parse);
  const range = end && end[0] === start[0] && (end[1] !== start[1] || end[2] !== start[2]);
  ((refs[b][c - 1] ??= {})[v] ??= []).push([...start, range ? end[1] : 0, range ? end[2] : 0, Number(votes)]);
  if (b !== start[0]) count(books, b, start[0]);
  const here = first[b] + c - 1;
  const there = first[start[0]] + start[1] - 1;
  totals[here]++;
  if (here !== there) {
    totals[there]++;
    count(pairs, here, there);
  }
}

mkdirSync("data/xrefs", { recursive: true });
let size = 0;
refs.forEach((all, b) => {
  const out = Array.from(all, (chapter) => chapter ?? {});
  for (const chapter of out) for (const list of Object.values(chapter)) list.sort((x, y) => y[5] - x[5]);
  const json = JSON.stringify(out);
  size += json.length;
  writeFileSync(`data/xrefs/${BOOK_CODES[b]}.json`, json);
});
const rows = (map) =>
  [...map].map(([k, n]) => [Math.floor(k / 10000), k % 10000, n]).sort((a, b) => b[2] - a[2] || a[0] - b[0]);
writeFileSync("data/xrefs/books.json", JSON.stringify(rows(books)));

const drawn = rows(pairs).filter(([, , n]) => n >= LEAST);
mkdirSync("public/references", { recursive: true });
writeFileSync("public/references/titles.json", JSON.stringify(titles));
writeFileSync("public/references/chapters.bin", new Uint8Array(Uint16Array.from([...totals, ...drawn.flat()]).buffer));

const date = /\d{4}-\d\d-\d\d/.exec(head)?.[0];
writeFileSync(
  "data/xrefs/about.json",
  `${JSON.stringify({ date, references: kept, pairs: pairs.size, drawn: drawn.length, least: LEAST }, null, 1)}\n`,
);
console.log(
  `${kept} of ${lines.length} references of ${date}, ${(size / 1e6).toFixed(1)} MB; ${pairs.size} pairs of chapters, ${drawn.length} drawn`,
);
