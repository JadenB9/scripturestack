/**
 * Hebrew/Greek words per verse, the Strong's dictionary and cross-references.
 *
 *   node scripts/build-study.mjs <folder>
 *
 * <folder> holds:
 *   bsb-official/bsb_tables.tsv   https://bereanbible.com/bsb_tables.tsv (public domain)
 *   strongs/strongs-{greek,hebrew}-dictionary.js
 *       https://github.com/openscriptures/strongs (CC BY-SA; James Strong, 1890)
 *   xrefs/cross_references.txt
 *       https://www.openbible.info/labs/cross-references/ (CC BY)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOK_CODES } from "./book-codes.mjs";

const root = process.argv[2];
// The tables gloss whole phrases ("of the word", "and His love"). The dictionary
// counts the word itself, so the small words in front are left out there.
const SMALL = new Set(
  "a an the and or but so then of in on at to with from for by as into upon over against who whom which that this these those my your his her its our their him me us them you i he she it we they am is are was were be been being will would shall should may might can could have has had do does did let according if when not no there O".split(
    " ",
  ),
);
function heart(gloss) {
  const words = gloss.split(" ");
  while (words.length > 1 && SMALL.has(words[0].toLowerCase())) words.shift();
  while (words.length > 1 && SMALL.has(words[words.length - 1].toLowerCase())) words.pop();
  return words.join(" ");
}

const kb = (s) => `${Math.round(s.length / 1000)} kB`;

const NAMES = readFileSync(join(root, "bsb-official/bsb.txt"), "utf8")
  .split(/\r?\n/)
  .map((l) => /^(.+?) \d+:\d+\t/.exec(l)?.[1])
  .filter((n, i, a) => n && n !== a[i - 1]);
if (NAMES.length !== 66) throw new Error(`expected 66 book names, got ${NAMES.length}`);
const bookIndex = new Map(NAMES.map((n, i) => [n, i]));

// --- words -----------------------------------------------------------------

/** Vowel points stay, cantillation marks and the verse-end sof pasuq go. */
const plainHebrew = (s) => s.replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3\u05C6]/g, "").trim();

const books = BOOK_CODES.map(() => []);
const uses = new Map(); // "H430" -> { verses: [id], glosses: Map }
let at = null;
let rows = 0;
let seq = 0;

for (const line of readFileSync(join(root, "bsb-official/bsb_tables.tsv"), "utf8").split(/\r?\n/).slice(1)) {
  const c = line.split("\t");
  const ref = /^(.+?) (\d+):(\d+)$/.exec((c[12] ?? "").trim());
  if (ref) {
    const book = bookIndex.get(ref[1]);
    if (book === undefined) throw new Error(`unknown book ${ref[1]}`);
    at = { book, chapter: Number(ref[2]), verse: Number(ref[3]) };
  }
  const word = (c[5] ?? "").trim();
  if (!at || !word) continue;
  rows++;
  const greek = c[4] === "Greek";
  const number = (greek ? c[11] : c[10])?.trim();
  const strong = number ? (greek ? "G" : "H") + number : "";
  const english = (c[18] ?? "").replace(/\s+/g, " ").trim();
  // "-" is a word English leaves out, "vvv" and ". . ." one that is translated
  // together with its neighbour.
  const gloss = /[A-Za-z0-9]/.test(english) && english !== "vvv" ? english.replace(/\bvvv\b ?/g, "") : "";
  const chapter = (books[at.book][at.chapter - 1] ??= {});
  (chapter[at.verse] ??= []).push({
    order: Number(greek ? c[1] : c[0]) || seq,
    row: [greek ? word : plainHebrew(word), (c[7] ?? "").trim(), (c[9] || c[8] || "").trim(), strong, gloss],
  });
  seq++;
  if (strong) {
    const u = uses.get(strong) ?? { verses: [], glosses: new Map(), count: 0 };
    uses.set(strong, u);
    u.count++;
    const id = at.book * 1e6 + at.chapter * 1e3 + at.verse;
    if (u.verses[u.verses.length - 1] !== id) u.verses.push(id);
    const g = heart(
      gloss
        .replace(/\[[^\]]*\]/g, "")
        .replace(/[^\p{L}\p{N}'’ -]/gu, "")
        .replace(/\s+/g, " ")
        .trim(),
    );
    if (g) {
      // "Love" at the start of a sentence is the same rendering as "love"
      const key = g.toLowerCase();
      const seen = u.glosses.get(key) ?? { as: g, n: 0 };
      if (g < seen.as === false) seen.as = g;
      seen.n++;
      u.glosses.set(key, seen);
    }
  }
}

mkdirSync("data/words", { recursive: true });
let total = 0;
books.forEach((chapters, b) => {
  // The grammar notes repeat endlessly, so each book lists them once.
  const grammar = new Map();
  const note = (g) => grammar.get(g) ?? (grammar.set(g, grammar.size), grammar.size - 1);
  for (const ch of chapters) {
    for (const v of Object.keys(ch)) {
      ch[v] = ch[v].sort((x, y) => x.order - y.order).map(({ row: [o, t, g, n, e] }) => [o, t, note(g), n, e]);
    }
  }
  const json = JSON.stringify({ grammar: [...grammar.keys()], chapters });
  total += json.length;
  writeFileSync(`data/words/${BOOK_CODES[b]}.json`, json);
});
console.log(`${rows} words, ${(total / 1e6).toFixed(1)}M characters`);

// --- dictionary --------------------------------------------------------------

mkdirSync("data/lexicon", { recursive: true });
for (const [letter, file] of [
  ["H", "strongs-hebrew-dictionary.js"],
  ["G", "strongs-greek-dictionary.js"],
]) {
  const src = readFileSync(join(root, "strongs", file), "utf8");
  const raw = JSON.parse(src.slice(src.indexOf("{", src.indexOf("var ")), src.lastIndexOf("}") + 1));
  const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();
  const entries = {};
  const verses = {};
  for (const [id, e] of Object.entries(raw)) {
    const u = uses.get(id);
    const glosses = u
      ? [...u.glosses.values()]
          .sort((a, b) => b.n - a.n)
          .slice(0, 12)
          .map((g) => [g.as, g.n])
      : [];
    entries[id.slice(1)] = [
      e.lemma,
      clean(e.xlit ?? e.translit),
      clean(e.pron),
      clean(e.strongs_def),
      clean(e.derivation),
      clean(e.kjv_def),
      u?.count ?? 0,
      glosses,
    ];
    // Verse ids as differences from the one before: a third of the size.
    if (u) verses[id.slice(1)] = u.verses.map((v, i) => (i ? v - u.verses[i - 1] : v));
  }
  const a = JSON.stringify(entries);
  const b = JSON.stringify(verses);
  writeFileSync(`data/lexicon/${letter}.json`, a);
  writeFileSync(`data/lexicon/${letter}-verses.json`, b);
  console.log(letter, Object.keys(entries).length, "entries", kb(a), "occurrences", kb(b));
  const unknown = [...uses.keys()].filter((k) => k[0] === letter && !entries[k.slice(1)]);
  if (unknown.length) console.log("  not in the dictionary:", unknown.length, unknown.slice(0, 10).join(" "));
}

// --- cross-references ----------------------------------------------------------

// OSIS book ids in Bible order
const OSIS =
  "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split(
    " ",
  );
const osis = new Map(OSIS.map((n, i) => [n, i]));
const parse = (s) => {
  const [b, c, v] = s.split(".");
  return [osis.get(b), Number(c), Number(v)];
};
const refs = BOOK_CODES.map(() => []);
let kept = 0;
const pairs = new Map(); // book-to-book totals, for the graph
for (const line of readFileSync(join(root, "xrefs/cross_references.txt"), "utf8").split(/\r?\n/).slice(1)) {
  const [from, to, votes] = line.split("\t");
  if (!to || Number(votes) < 1) continue;
  const [b, c, v] = parse(from);
  const [start, end] = to.split("-").map(parse);
  const verse = ((refs[b][c - 1] ??= {})[v] ??= []);
  verse.push([
    ...start,
    end && end[0] === start[0] ? end[1] : 0,
    end && end[0] === start[0] ? end[2] : 0,
    Number(votes),
  ]);
  if (b !== start[0]) {
    const key = [b, start[0]].sort((x, y) => x - y).join("-");
    pairs.set(key, (pairs.get(key) ?? 0) + 1);
  }
}
mkdirSync("data/xrefs", { recursive: true });
let xsize = 0;
refs.forEach((chapters, b) => {
  const out = Array.from(chapters, (ch) => ch ?? {});
  for (const ch of out) {
    for (const v of Object.keys(ch)) {
      ch[v] = ch[v]
        .sort((x, y) => y[5] - x[5])
        .slice(0, 10)
        .map((r) => (r[3] ? r : [r[0], r[1], r[2], 0, 0, r[5]]));
      kept += ch[v].length;
    }
  }
  const json = JSON.stringify(out);
  xsize += json.length;
  writeFileSync(`data/xrefs/${BOOK_CODES[b]}.json`, json);
});
writeFileSync(
  "data/xrefs/books.json",
  JSON.stringify([...pairs].map(([k, n]) => [...k.split("-").map(Number), n]).sort((a, b) => b[2] - a[2])),
);
console.log(`${kept} cross-references kept, ${(xsize / 1e6).toFixed(1)} MB`);
