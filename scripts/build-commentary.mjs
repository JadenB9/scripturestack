/**
 * Turns three CrossWire SWORD modules into JSON the reading page can use.
 *
 *   node scripts/build-commentary.mjs <folder>
 *
 * <folder> holds the unzipped modules, from
 * https://www.crosswire.org/sword/modules/ (all marked "Public Domain"):
 *   MHCC    Matthew Henry's Concise Commentary (1706)
 *   JFB     Jamieson, Fausset and Brown (1871)
 *   TDavid  C. H. Spurgeon, The Treasury of David (1869-1885). Only Spurgeon's own
 *           exposition is kept, not the quotations from other writers.
 *
 * Output: data/commentary/<id>/<BOOK>.json, one array entry per chapter, each
 * a list of [from, to, [paragraph, ...]].
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOK_CODES } from "./book-codes.mjs";
import { readModule } from "./sword.mjs";

const root = process.argv[2];
const counts = BOOK_CODES.map((code) =>
  JSON.parse(readFileSync(`data/text/KJV/${code}.json`, "utf8")).map((c) =>
    Math.max(...c.b.flat().filter((x) => typeof x === "number")),
  ),
);

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };

/** OSIS to plain paragraphs. Bold and italics are dropped; the words are not touched. */
function paragraphs(osis) {
  return osis
    .replace(/<title type="x-IS">.*?<\/title>|<table>.*?<\/table>|<title type="x-s2">.*?<\/title>/gs, "\n")
    .replace(/<div [^>]*type="x-p"\/>|<\/?title[^>]*>|<\/?item[^>]*>|<l [^>]*>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|apos);/g, (e) => ENTITIES[e])
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .split("\n")
    .map((p) =>
      p
        .replace(/\s+/g, " ")
        .replace(/ ([,.;:?!])/g, "$1")
        .trim(),
    )
    .filter(Boolean);
}

function save(id, books) {
  mkdirSync(`data/commentary/${id}`, { recursive: true });
  let chapters = 0;
  let size = 0;
  for (const [code, list] of Object.entries(books)) {
    if (!list.some((c) => c.length)) continue;
    const json = JSON.stringify(list);
    writeFileSync(`data/commentary/${id}/${code}.json`, json);
    chapters += list.filter((c) => c.length).length;
    size += json.length;
  }
  console.log(id, chapters, "chapters", (size / 1e6).toFixed(1), "MB");
}

const module = (name, driver) =>
  readModule(join(root, name, "modules/comments/zcom", name.toLowerCase()), driver, counts);

// Matthew Henry comments on runs of verses: "Verses 1-8".
{
  const books = {};
  for (const [code, book] of Object.entries(module("MHCC", "zCom"))) {
    books[code] = book.chapters.map((c, i) =>
      c.notes
        .flatMap((n) => {
          const parts = n.text.split(/<hi type="bold">\s*Verses?\s+([\d, -]+?)\s*<\/hi>/);
          const out = [];
          if (parts.length === 1) return [[n.from, n.to, paragraphs(n.text)]];
          for (let k = 1; k < parts.length; k += 2) {
            const [from, to = from] = parts[k].split(/[-,]/).map((x) => Number(x.trim()));
            out.push([from, Math.min(to, counts[BOOK_CODES.indexOf(code)][i]), paragraphs(parts[k + 1])]);
          }
          return out;
        })
        .filter((n) => n[2].length),
    );
  }
  save("henry", books);
}

{
  const books = {};
  for (const [code, book] of Object.entries(module("JFB", "zCom4"))) {
    books[code] = book.chapters.map((c) =>
      c.notes.map((n) => [n.from, n.to, paragraphs(n.text)]).filter((n) => n[2].length),
    );
  }
  save("jfb", books);
}

// Spurgeon: the whole psalm is one entry, "OVERVIEW", then "EXPOSITION" with bold
// "Verse 1." leads, then notes quoted from other people, then sermon hints.
{
  const book = module("TDavid", "zCom4").PSA;
  const psalms = book.chapters.map((c, i) => {
    const full = c.notes.map((n) => n.text).join(" ");
    const sections = full.split(/<title type="x-s">/).slice(1);
    const byVerse = new Map();
    for (const s of sections) {
      const name = s.slice(0, s.indexOf("</title>"));
      if (!/^\s*EXPOSITION/i.test(name)) continue;
      const parts = s
        .slice(s.indexOf("</title>") + 8)
        .split(/<hi type="bold">\s*Ver(?:ses?|s)?\.?\s+([\d, -]+?)\s*\.?\s*<\/hi>/i);
      for (let k = 1; k < parts.length; k += 2) {
        const [from, to = from] = parts[k]
          .split(/[-,]/)
          .filter((x) => x.trim())
          .map((x) => Number(x.trim()));
        const text = paragraphs(parts[k + 1]);
        if (!text.length) continue;
        const key = `${from}-${to}`;
        if (byVerse.has(key)) byVerse.get(key)[2].push(...text);
        else byVerse.set(key, [from, Math.min(to, counts[18][i]), text]);
      }
    }
    return [...byVerse.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  });
  console.log(
    "psalms without an exposition:",
    psalms.flatMap((p, i) => (p.length ? [] : [i + 1])).join(", ") || "none",
  );
  save("spurgeon", { PSA: psalms });
}
