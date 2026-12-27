import { test } from "node:test";
import assert from "node:assert/strict";
import { diffWords, parseTranslation } from "./translations";

function changed(base: string, other: string): string[] {
  return diffWords(base, other)
    .filter((t) => t.differs)
    .map((t) => t.text);
}

test("identical verses have no differences", () => {
  assert.deepEqual(changed("In the beginning God created", "In the beginning God created"), []);
});

test("one inserted word doesn't mark the rest of the verse", () => {
  assert.deepEqual(
    changed("For God so loved the world", "For God so greatly loved the world"),
    ["greatly"]
  );
});

test("case and punctuation are ignored", () => {
  assert.deepEqual(changed("the Lord is my shepherd;", "The LORD is my shepherd,"), []);
});

test("every word of `other` comes back in order", () => {
  const out = diffWords("a b c", "c b a").map((t) => t.text);
  assert.deepEqual(out, ["c", "b", "a"]);
});

test("translation ids are matched in any case, and old ones still work", () => {
  assert.equal(parseTranslation("KJV"), "KJV");
  assert.equal(parseTranslation("kjv"), "KJV");
  assert.equal(parseTranslation("ESV"), "BSB");
  assert.equal(parseTranslation("bbe"), "YLT");
  assert.equal(parseTranslation("NIV"), null);
  assert.equal(parseTranslation(null), null);
});
