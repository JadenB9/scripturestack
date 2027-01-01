import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveChapter } from "./bible";

test("a chapter is found by what stands in the address", () => {
  assert.equal(resolveChapter("1%20John", "5")?.book, "1 John");
  assert.equal(resolveChapter("Song of Solomon", 8)?.chapter, 8);
  for (const [book, chapter] of [["%25", "1"], ["%", "1"], ["John", "22"], ["John", "0"], ["John", "3.0"], ["john", "3"]]) {
    assert.equal(resolveChapter(book, chapter), null, `${book} ${chapter}`);
  }
});
