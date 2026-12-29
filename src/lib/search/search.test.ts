import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { allVerses } from "../bible";
import { search } from ".";
import { DIMENSIONS } from "./embed";
import { buildKeywordIndex, queryStems } from "./keywords";

const rows = (file: string) => JSON.parse(readFileSync(`data/search/${file}`, "utf8")).length;

test("every verse and passage has its vector, and every passage its place on the map", async () => {
  assert.equal(statSync("data/search/verses.i8").size / DIMENSIONS, (await allVerses()).length);
  assert.equal(statSync("data/search/known.u8").size, (await allVerses()).length);
  assert.equal(statSync("data/search/passages.i8").size / DIMENSIONS, rows("passages.json"));
  assert.equal(rows("map.json"), rows("passages.json"));
});

test("the word search finds other forms of a word", async () => {
  const verses = await allVerses();
  const scores = buildKeywordIndex(verses.map((v) => v.text)).score(queryStems("shepherds wanting"));
  const [best] = [...scores].sort((a, b) => b[1] - a[1])[0];
  assert.match(verses[best].text, /shepherd/i);
});

test("the meaning search finds a verse that shares no words with the question", async () => {
  const { mode, results } = await search("carry each other's problems", 5, true);
  assert.equal(mode, "meaning");
  assert.ok(results.some((r) => r.book === "Galatians" && r.chapter === 6 && r.verse === 2));
});

test("the meaning search answers the test questions about as well as when it was chosen", async () => {
  const id = new Map((await allVerses()).map((v) => [`${v.book} ${v.chapter}:${v.verse}`, v.id]));
  const lines = readFileSync("src/lib/search/questions.txt", "utf8").split(/\r?\n/);
  const questions = lines.filter((l) => l && !l.startsWith("#")).map((l) => l.split(" | "));
  let first = 0;
  let five = 0;
  for (const [question, places] of questions) {
    const right = new Set<number>();
    for (const place of places.split("; ")) {
      const [, chapter, from, to] = /^(.+ \d+):(\d+)(?:-(\d+))?$/.exec(place)!;
      for (let v = Number(from); v <= Number(to ?? from); v++) {
        const row = id.get(`${chapter}:${v}`);
        assert.notEqual(row, undefined, `${chapter}:${v}`);
        right.add(row!);
      }
    }
    const { results } = await search(question, 5, true);
    if (right.has(results[0].id)) first++;
    if (results.some((r) => right.has(r.id))) five++;
  }
  // It was 73% and 88% of 91 questions; bge-small-en-v1.5 had 59% and 81%.
  assert.ok(first / questions.length >= 0.7, `${first} of ${questions.length} first`);
  assert.ok(five / questions.length >= 0.85, `${five} of ${questions.length} in the first five`);
});
