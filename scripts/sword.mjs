// Reads a CrossWire SWORD commentary module (zCom / zCom4, KJV versification).
import { inflateSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BOOK_CODES } from "./book-codes.mjs";

const OT = 39;

/** counts[bookIndex][chapterIndex] = verses in the KJV */
export function readModule(dir, driver, counts) {
  const wide = driver === "zCom4";
  const step = wide ? 12 : 10;
  const out = {};
  for (const [part, from, to] of [
    ["ot", 0, OT],
    ["nt", OT, 66],
  ]) {
    const bzs = readFileSync(join(dir, `${part}.bzs`));
    if (!bzs.length) continue;
    const bzv = readFileSync(join(dir, `${part}.bzv`));
    const bzz = readFileSync(join(dir, `${part}.bzz`));
    const blocks = new Map();
    const block = (n) => {
      if (!blocks.has(n)) {
        const at = bzs.readUInt32LE(n * 12);
        const size = bzs.readUInt32LE(n * 12 + 4);
        blocks.set(n, inflateSync(bzz.subarray(at, at + size)));
      }
      return blocks.get(n);
    };
    const entry = (i) => {
      const p = i * step;
      const start = bzv.readUInt32LE(p + 4);
      const len = wide ? bzv.readUInt32LE(p + 8) : bzv.readUInt16LE(p + 8);
      if (!len) return null;
      const b = bzv.readUInt32LE(p);
      return {
        key: `${b}:${start}`,
        text: block(b)
          .subarray(start, start + len)
          .toString("utf8"),
      };
    };
    let i = 2; // module heading, testament heading
    for (let b = from; b < to; b++) {
      const book = { intro: entry(i++), chapters: [] };
      for (const n of counts[b]) {
        const intro = entry(i++);
        const notes = [];
        for (let v = 1; v <= n; v++) {
          const e = entry(i++);
          if (!e) continue;
          const last = notes[notes.length - 1];
          // one comment on several verses is stored as the same entry for each
          if (last && last.key === e.key && last.to === v - 1) last.to = v;
          else notes.push({ from: v, to: v, ...e });
        }
        book.chapters.push({ intro, notes });
      }
      out[BOOK_CODES[b]] = book;
    }
  }
  return out;
}
