import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReference, readHref, refLabel } from "./reference";

test("reads references the way people type them", () => {
  const cases: Array<[string, string]> = [
    ["john 3", "John 3"],
    ["1 cor 13:4", "1 Corinthians 13:4"],
    ["1cor 13", "1 Corinthians 13"],
    ["gen 1", "Genesis 1"],
    ["Ps 23:1-3", "Psalm 23:1–3"],
    ["Psalm 119:105", "Psalm 119:105"],
    ["II Tim. 3.16", "2 Timothy 3:16"],
    ["jude 5", "Jude 1:5"],
    ["Jude 24-25", "Jude 1:24–25"],
    ["Song of Songs 2:1", "Song of Solomon 2:1"],
    ["phil 4:6", "Philippians 4:6"],
    ["rev 21", "Revelation 21"],
    // The colon is far away on the keyboard of a phone.
    ["john 3 16", "John 3:16"],
    ["1 cor 13 4-7", "1 Corinthians 13:4–7"],
    ["Jude 1 5", "Jude 1:5"],
  ];
  for (const [typed, want] of cases) assert.equal(refLabel(parseReference(typed)!), want, typed);
});

test("refuses what isn't one", () => {
  for (const t of ["", "john", "john 99", "love your enemies", "12", "genesis 0", "john 3-4"])
    assert.equal(parseReference(t), null, t);
});

test("links go to the verse", () => {
  assert.equal(readHref({ book: "1 Samuel", chapter: 3, verse: 10 }), "/read/1%20Samuel/3#v10");
});
