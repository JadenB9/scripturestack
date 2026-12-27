// Turns USFM Bibles into the JSON the site reads (data/text/<ID>/<BOOK>.json).
//
//   node scripts/build-text.mjs <sources-folder>
//
// The folder holds one unzipped USFM set per translation, as downloaded:
//   bsb-official/usfm   https://bereanbible.com/bsb_usfm.zip
//   bsb-official/bsb.txt  https://bereanbible.com/bsb.txt
//   eng-kjv2006/usfm    https://ebible.org/Scriptures/eng-kjv2006_usfm.zip
//   eng-asv/usfm        https://ebible.org/Scriptures/eng-asv_usfm.zip
//   engwebp/usfm        https://ebible.org/Scriptures/engwebp_usfm.zip
//   engylt/usfm         https://ebible.org/Scriptures/engylt_usfm.zip
//
// A chapter is { b: blocks, n: notes }. A block is [kind, ...inline], where a
// number starts a verse, a string is text, and ["j", text] is text with a
// style: j = words of Jesus, a = added by the translators, n = divine name,
// f = footnote (index into notes). "+" after the kind means a blank line above.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOK_CODES } from "./book-codes.mjs";

const SOURCES = [
  { id: "BSB", dir: "bsb-official/usfm", keepAdded: false },
  { id: "KJV", dir: "eng-kjv2006/usfm", keepAdded: true },
  { id: "ASV", dir: "eng-asv/usfm", keepAdded: true },
  { id: "WEB", dir: "engwebp/usfm", keepAdded: false },
  { id: "YLT", dir: "engylt/usfm", keepAdded: false },
];

const SKIP = /^(id|ide|h|toc\d|mt\d?|ip|ib|is\d?|cl|rem|sts|imt\d?)$/;
const PARA = /^(p|m|pmo|pi\d?|mi|nb|pc|q\d?|qr|qc|li\d?|lf|ili\d?|b)$/;
const HEAD = /^(s\d?|r|mr|d|sp|qa|ms\d?)$/;
// The reader only needs a handful of shapes.
const KIND = {
  p: "p",
  m: "m",
  pmo: "m",
  mi: "m",
  nb: "m",
  pc: "c",
  qc: "c",
  pi: "i",
  pi1: "i",
  q: "q",
  q1: "q",
  q2: "r",
  q3: "r",
  qr: "e",
  li: "l",
  li1: "l",
  li2: "k",
  lf: "l",
  ili: "l",
  ili1: "l",
  s: "H",
  s1: "H",
  s2: "h",
  r: "x",
  mr: "x",
  d: "d",
  sp: "h",
  qa: "h",
  ms: "M",
  ms1: "M",
};

export function parseUsfm(src, { keepAdded, bsb = false }) {
  const chapters = [];
  let ch = null;
  let block = null;
  let gap = false;
  let skipping = false;
  let note = null;
  let inXref = false;
  let verse = 0;
  const style = { j: false, a: false, n: false };

  const open = (kind) => {
    block = [gap && kind !== "H" && kind !== "M" ? kind + "+" : kind];
    gap = false;
    ch?.b.push(block);
  };
  const add = (text) => {
    if (!ch || inXref || skipping) return;
    if (note) {
      note.t += text;
      return;
    }
    if (!block) {
      if (!text.trim()) return;
      open("m");
    }
    const key = (style.j ? "j" : "") + (style.a && keepAdded ? "a" : "") + (style.n ? "n" : "");
    const last = block[block.length - 1];
    if (key) {
      if (Array.isArray(last) && last[0] === key) last[1] += text;
      else block.push([key, text]);
    } else if (typeof last === "string" && block.length > 1) block[block.length - 1] += text;
    else block.push(text);
  };

  // \w word|strong="H1"\w* and \ref text|GEN 1:1\ref* : keep only the text.
  const clean = src
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    // Old paragraph signs; the paragraphs themselves are marked anyway.
    .replace(/¶\s*/g, "")
    .replace(/\\\+?(?:w|ref)\s([^\\|]*)(?:\|[^\\]*)?\\\+?(?:w|ref)\*/g, "$1");

  const re = /\\(\+?)([a-z]+\d?)(\*?)(?:[ \t\n]|(?=\\)|$)?|([^\\]+)/g;
  let m;
  while ((m = re.exec(clean))) {
    const [, , tag, close, text] = m;
    if (text !== undefined) {
      add(text.replace(/\s+/g, " "));
      continue;
    }
    if (close) {
      // The regex may have eaten a space that belongs to the text.
      const ate = /\s$/.test(m[0]);
      if (tag === "f") {
        const t = note.t
          .replace(/\s+/g, " ")
          .replace(/^ ?[+-] /, "")
          .trim();
        note = null;
        ch.n.push([verse, t]);
        block.push(["f", ch.n.length - 1]);
      } else if (tag === "x") inXref = false;
      else if (tag === "wj") style.j = false;
      else if (tag === "add") style.a = false;
      else if (tag === "nd") style.n = false;
      if (ate) add(" ");
      continue;
    }
    if (tag === "c") {
      const num = /^\s*(\d+)/.exec(clean.slice(re.lastIndex));
      re.lastIndex += num[0].length;
      ch = { b: [], n: [] };
      chapters[Number(num[1]) - 1] = ch;
      block = null;
      gap = false;
      skipping = false;
      verse = 0;
    } else if (tag === "v") {
      const num = /^\s*(\d+)(?:-\d+)?\s?/.exec(clean.slice(re.lastIndex));
      re.lastIndex += num[0].length;
      verse = Number(num[1]);
      skipping = false;
      if (!block || /^[Hhxd]/.test(block[0])) open("m");
      block.push(verse);
    } else if (SKIP.test(tag)) {
      skipping = true;
      block = null;
    } else if (tag === "b") {
      gap = true;
      block = null;
      skipping = false;
    } else if (PARA.test(tag) || HEAD.test(tag)) {
      skipping = false;
      open(KIND[tag]);
    } else if (tag === "f") note = { t: "" };
    else if (tag === "x") inXref = true;
    else if (tag === "wj") style.j = true;
    else if (tag === "add") style.a = true;
    else if (tag === "nd") style.n = true;
    // Everything else (fr, ft, fqa, qs, it, tl, k, wh...) is plain text here,
    // except the note's own reference, which the reader shows already.
    if (tag === "fr" || tag === "fv") {
      const num = tag === "fr" ? /^\s*[\d.:\u2013-]+\s*/.exec(clean.slice(re.lastIndex)) : null;
      if (num) re.lastIndex += num[0].length;
    }
  }
  for (const c of chapters)
    c.b = settle(c.b)
      .map((b) => tidy(b, bsb))
      .filter((b) => b.length > 1);
  return chapters;
}

// The BSB puts verse 1 inside a psalm's title; the other texts start it on the
// first line. Do the same everywhere. Also join the two lines the BSB uses for
// each letter of Psalm 119 (the Hebrew letter, then its name).
function settle(blocks) {
  const out = [];
  let carry = null;
  for (const b of blocks) {
    if (b[0][0] === "d") {
      const i = b.findIndex((x) => typeof x === "number");
      if (i > 0) carry = b.splice(i, 1)[0];
    } else if (carry !== null && !/^[Hhx]/.test(b[0])) {
      b.splice(1, 0, carry);
      carry = null;
    }
    const prev = out[out.length - 1];
    if (b[0][0] === "h" && prev?.[0][0] === "h" && /^[\u0590-\u05FF]\s*$/.test(prev[1])) {
      const name = b[1].trim();
      prev[1] = `${prev[1].trim()} ${name[0]}${name.slice(1).toLowerCase()}`;
      continue;
    }
    out.push(b);
  }
  return out;
}

const isNote = (item) => Array.isArray(item) && item[0] === "f";

function trimLast(out) {
  for (let i = out.length - 1; i > 0; i--) {
    if (typeof out[i] === "number" || isNote(out[i])) continue;
    if (typeof out[i] === "string") out[i] = out[i].trimEnd();
    else out[i][1] = out[i][1].trimEnd();
    return;
  }
}

// Collapse spaces across the pieces of a block. The BSB's USFM is generated by a
// script that leaves stray spaces around dashes, quotes and notes; close those up.
function tidy(block, bsb) {
  const out = [block[0]];
  let prevSpace = true;
  let prevEnd = "";
  let afterNote = false;
  for (const item of block.slice(1)) {
    if (typeof item === "number" || isNote(item)) {
      out.push(item);
      afterNote = typeof item !== "number";
      continue;
    }
    const styled = Array.isArray(item);
    let t = (styled ? item[1] : item).replace(/\s+/g, " ");
    if (bsb) {
      t = t
        .replace(/ ?\u2014 ?/g, "\u2014")
        .replace(/( \.){3}(?=[ )])/g, "") // dot leaders in number lists
        .replace(/ ([.,;:!?\u201D])(?!\.)/g, "$1")
        .replace(/([\u2018\u201C]) /g, "$1");
    }
    if (prevSpace) t = t.replace(/^ /, "");
    if (bsb && afterNote) {
      // The note markers were dropped in by a script: "web.[note]Then", "house[note] ?"
      if (/[.,:;!?]/.test(prevEnd) && /^[A-Za-z\u2018\u201C]/.test(t)) t = " " + t;
      else if (/[\u2018\u201C]/.test(prevEnd) || /^ [.,:;!?\u201D]/.test(t)) t = t.trimStart();
      if (prevSpace && (/[\u2018\u201C]/.test(prevEnd) || /^[.,:;!?\u201D]/.test(t))) trimLast(out);
    }
    if (!t) continue;
    prevSpace = t.endsWith(" ");
    prevEnd = t.trimEnd().slice(-1);
    afterNote = false;
    if (styled) out.push([item[0], t]);
    else out.push(t);
  }
  // no trailing space at the end of a line
  for (let i = out.length - 1; i > 0; i--) {
    const it = out[i];
    if (typeof it === "number" || isNote(it)) continue;
    if (typeof it === "string") {
      out[i] = it.trimEnd();
      if (!out[i]) out.splice(i, 1);
    } else it[1] = it[1].trimEnd();
    break;
  }
  return out;
}

// The BSB's USFM closes every open quotation at the end of a chapter even when
// the speech goes on in the next one. bsb.txt (the official plain text) has it
// right, so take the closing quotes of each chapter's last verse from there.
function fixChapterEnds(chapters, lastVerses) {
  chapters.forEach((c, i) => {
    const want = /[\u2019\u201D]*$/.exec(lastVerses[i])[0];
    const last = c.b[c.b.length - 1];
    for (let j = last.length - 1; j > 0; j--) {
      const it = last[j];
      if (typeof it === "number" || isNote(it)) continue;
      const t = (typeof it === "string" ? it : it[1]).replace(/[\u2019\u201D ]*$/, "");
      if (!t) {
        // nothing but quotes after a note: look at the piece before it
        last.splice(j, 1);
        continue;
      }
      if (typeof it === "string") last[j] = t + want;
      else it[1] = t + want;
      break;
    }
  });
}

// Spacing slips in the BSB's USFM, corrected against bsb.txt.
const BSB_TYPOS = {
  NUM: [["sons:This", "sons: This"]],
  JER: [
    ["evenif", "even if"],
    ["LORD,which", "LORD, which"],
  ],
  MRK: [["men\u2019 ...", "men\u2019..."]],
  JHN: [["Jews.\u2019 \u201D", "Jews.\u2019\u201D"]],
};

function lastVersesOf(bsbTxt) {
  // "Genesis 1:31<tab>text", already in canonical order
  const books = [];
  let name = "";
  for (const line of bsbTxt.split(/\r?\n/)) {
    const m = /^(.+?) (\d+):\d+\t(.*)$/.exec(line);
    if (!m) continue;
    if (m[1] !== name) books.push([]);
    name = m[1];
    if (m[3].trim()) books[books.length - 1][Number(m[2]) - 1] = m[3].trim();
  }
  return books;
}

const root = process.argv[2];
if (root) {
  const ends = lastVersesOf(readFileSync(join(root, "bsb-official/bsb.txt"), "utf8"));
  for (const { id, dir, keepAdded } of SOURCES) {
    const folder = join(root, dir);
    const files = readdirSync(folder);
    const out = join("data/text", id);
    mkdirSync(out, { recursive: true });
    let verses = 0;
    for (const code of BOOK_CODES) {
      const file = files.find((f) => f === `${code}.usfm` || new RegExp(`^\\d+-${code}`).test(f));
      if (!file) throw new Error(`${id}: no file for ${code}`);
      let usfm = readFileSync(join(folder, file), "utf8");
      if (id === "BSB") for (const [from, to] of BSB_TYPOS[code] ?? []) usfm = usfm.replaceAll(from, to);
      const chapters = parseUsfm(usfm, { keepAdded, bsb: id === "BSB" });
      if (id === "BSB") fixChapterEnds(chapters, ends[BOOK_CODES.indexOf(code)]);
      verses += chapters.flatMap((c) => c.b.flat()).filter((x) => typeof x === "number").length;
      writeFileSync(join(out, `${code}.json`), JSON.stringify(chapters));
    }
    console.log(id, verses, "verses");
  }
}
