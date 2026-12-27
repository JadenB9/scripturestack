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
