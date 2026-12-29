import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import books from "../../data/xrefs/books.json";
import about from "../../data/xrefs/about.json";
import { bookOf, chapterAt, chapterNumber, CHAPTERS, FIRST_CHAPTER, NEW_TESTAMENT } from "./chapters";
import { BOOKS } from "./data/books";
import { strongest } from "./references";
import { arcAt, arcsOf, atLeast, placeCards, readArcs, shape } from "./wall";

const file = readFileSync("public/references/chapters.bin");
const arcs = readArcs(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

test("chapters are counted through the whole Bible", () => {
  assert.equal(CHAPTERS, 1189);
  assert.equal(NEW_TESTAMENT, 929);
  assert.deepEqual(chapterAt(chapterNumber("Isaiah", 53)), { book: "Isaiah", chapter: 53 });
  assert.deepEqual(chapterAt(CHAPTERS - 1), { book: "Revelation", chapter: 22 });
  assert.equal(bookOf(NEW_TESTAMENT), 39);
});

test("the arcs match the references they are counted from", async () => {
  assert.equal(arcs.n.length, about.drawn);
  assert.equal(arcs.n[arcs.n.length - 1], about.least);
  assert.equal(atLeast(arcs, about.least), arcs.n.length);
  assert.equal(atLeast(arcs, arcs.n[0]), 1);
  for (let i = 1; i < arcs.n.length; i++) assert.ok(arcs.n[i] <= arcs.n[i - 1] && arcs.a[i] < arcs.b[i]);

  // No pair of books can have more references on the wall than in the count of books.
  const inBooks = new Map(books.map(([a, b, n]) => [`${a}-${b}`, n]));
  const onWall = new Map<string, number>();
  arcs.n.forEach((n, i) => {
    const [a, b] = [bookOf(arcs.a[i]), bookOf(arcs.b[i])];
    if (a !== b) onWall.set(`${a}-${b}`, (onWall.get(`${a}-${b}`) ?? 0) + n);
  });
  for (const [key, n] of onWall) assert.ok(n <= inBooks.get(key)!, key);

  // Every arc has words to show.
  const [from, to] = [chapterAt(arcs.a[5000]), chapterAt(arcs.b[5000])];
  assert.ok((await strongest(from, to)).length > 0);
});

test("arcs stand inside their own chapters and don't cross there", () => {
  const c = chapterNumber("Isaiah", 53);
  const mine = arcsOf(arcs, c);
  assert.ok(mine.length > 50);
  for (const i of mine) {
    const s = shape(arcs, i, 1, 100);
    assert.ok(Math.floor(s.from) === arcs.a[i] && Math.floor(s.to) === arcs.b[i]);
    assert.ok(s.rise > 4 && s.rise < 100);
  }
  const right = mine.filter((i) => arcs.a[i] === c).sort((x, y) => arcs.footA[x] - arcs.footA[y]);
  for (let k = 1; k < right.length; k++) assert.ok(arcs.b[right[k]] <= arcs.b[right[k - 1]]);
});

test("pointing at the top of an arc finds that arc", () => {
  const i = arcsOf(arcs, chapterNumber("Psalms", 22)).find((x) => arcs.b[x] === chapterNumber("Matthew", 27))!;
  const s = shape(arcs, i, 20, 500);
  assert.equal(arcAt(arcs, (x) => x === i, s.middle, s.rise, 20, 500), i);
  assert.equal(arcAt(arcs, (x) => x === i, s.middle, s.rise / 2, 20, 500), -1);
  // A finger may miss it by more than a mouse.
  assert.equal(arcAt(arcs, (x) => x === i, s.middle, s.rise + 12, 20, 500), -1);
  assert.equal(arcAt(arcs, (x) => x === i, s.middle, s.rise + 12, 20, 500, 17), i);
});

test("the cards of the books never overlap and stay in order", () => {
  for (const unit of [7, 14, 28]) {
    const at = placeCards(
      BOOKS.map((_, i) => FIRST_CHAPTER[i] * unit),
      118,
      CHAPTERS * unit,
    );
    for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 118 - 1e-6, BOOKS[i].name);
    assert.ok(at[0] >= 0 && at[65] + 118 <= CHAPTERS * unit + 1e-6);
  }
});
