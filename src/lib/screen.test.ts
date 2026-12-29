import assert from "node:assert/strict";
import { test } from "node:test";
import { seenAbove } from "./screen";

const PAGE = 659;

test("a keyboard leaves the upper part of the page in view", () => {
  assert.deepEqual(seenAbove({ height: 323.4, offsetTop: 0, scale: 1 }, PAGE, true), { top: 0, height: 323 });
  assert.deepEqual(seenAbove({ height: 323, offsetTop: 210.6, scale: 1 }, PAGE, true), { top: 211, height: 323 });
});

test("a pinch, the bars of the browser and a page without a field are no keyboard", () => {
  assert.equal(seenAbove({ height: 330, offsetTop: 40, scale: 2 }, PAGE, true), null);
  assert.equal(seenAbove({ height: 600, offsetTop: 0, scale: 1 }, PAGE, true), null);
  assert.equal(seenAbove({ height: 745, offsetTop: 0, scale: 1 }, PAGE, true), null);
  assert.equal(seenAbove({ height: 323, offsetTop: 0, scale: 1 }, PAGE, false), null);
});
