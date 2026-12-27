/**
 * Counts the writing style of seven New Testament writers for the authorship page.
 *
 *   npx tsx scripts/build-style.ts
 *
 * Writes src/lib/data/author-metrics.json (charts, and the result of the test
 * below) and src/lib/data/author-words.json (the profiles the ranking compares).
 */
import { writeFileSync } from "node:fs";
import { allVerses } from "../src/lib/bible";
import { frequencies, likeness, measure, zScores } from "../src/lib/style";
import { tokenize } from "../src/lib/tokenize";

const WORDS = 400;
const AUTHORS: Record<string, string[]> = {
  paul: [
    "Romans",
    "1 Corinthians",
    "2 Corinthians",
    "Galatians",
    "Ephesians",
    "Philippians",
    "Colossians",
    "1 Thessalonians",
    "2 Thessalonians",
    "1 Timothy",
    "2 Timothy",
    "Titus",
    "Philemon",
  ],
  john: ["John", "1 John", "2 John", "3 John", "Revelation"],
  luke: ["Luke", "Acts"],
  peter: ["1 Peter", "2 Peter"],
  matthew: ["Matthew"],
  mark: ["Mark"],
  james: ["James"],
};

const rows = await allVerses();
const chapters: Array<{ author: string; text: string }> = [];
for (const [author, books] of Object.entries(AUTHORS)) {
  for (const book of books) {
    const byChapter = new Map<number, string>();
    for (const r of rows) {
      if (r.book === book) byChapter.set(r.chapter, `${byChapter.get(r.chapter) ?? ""} ${r.text}`);
    }
    for (const text of byChapter.values()) chapters.push({ author, text });
  }
}
const textOf = (author: string, without = -1) =>
  chapters
    .filter((c, i) => c.author === author && i !== without)
    .map((c) => c.text)
    .join(" ");

const counts = new Map<string, number>();
for (const w of tokenize(chapters.map((c) => c.text).join(" "))) counts.set(w, (counts.get(w) ?? 0) + 1);
const words = [...counts]
  .sort((a, b) => b[1] - a[1])
  .slice(0, WORDS)
  .map(([w]) => w);

const perChapter = chapters.map((c) => frequencies(c.text, words));
const mean = words.map((_, i) => perChapter.reduce((s, f) => s + f[i], 0) / perChapter.length);
const spread = words.map((_, i) =>
  Math.sqrt(perChapter.reduce((s, f) => s + (f[i] - mean[i]) ** 2, 0) / perChapter.length),
);
const profile = (text: string) => zScores(frequencies(text, words), mean, spread);

// How often is it right? Leave each chapter out in turn and ask who wrote it.
let right = 0;
chapters.forEach((c, i) => {
  const mine = profile(c.text);
  const best = Object.keys(AUTHORS)
    .map((a) => ({ a, score: likeness(mine, profile(textOf(a, i))) }))
    .sort((x, y) => y.score - x.score)[0];
  if (best.a === c.author) right++;
});
console.log(`names the right writer for ${right} of ${chapters.length} chapters`);

const round = (n: number, d: number) => Number(n.toFixed(d));
const metrics = Object.fromEntries(
  Object.keys(AUTHORS).map((a) => [
    a,
    Object.fromEntries(Object.entries(measure(textOf(a))).map(([k, v]) => [k, round(v, 2)])),
  ]),
);
writeFileSync(
  "src/lib/data/author-metrics.json",
  JSON.stringify({ test: { right, of: chapters.length }, authors: metrics }, null, 1),
);
writeFileSync(
  "src/lib/data/author-words.json",
  JSON.stringify({
    words,
    mean: mean.map((n) => round(n, 6)),
    spread: spread.map((n) => round(n, 6)),
    authors: Object.fromEntries(Object.keys(AUTHORS).map((a) => [a, profile(textOf(a)).map((n) => round(n, 3))])),
  }),
);
process.exit(0);
