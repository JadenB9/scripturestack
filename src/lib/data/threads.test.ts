import assert from "node:assert/strict";
import { test } from "node:test";
import { loadVerses } from "../bible";
import { parseReference, type Reference } from "../reference";
import { strongest } from "../references";
import { THREADS } from "./threads";

const at = (text: string) => {
  const ref = parseReference(text);
  assert.ok(ref?.verse, text);
  return ref as Reference & { verse: number };
};
const holds = (ref: Reference, verse: number) => verse >= ref.verse! && verse <= (ref.end ?? ref.verse!);

test("the verses of every thread exist, and people have linked them before", async () => {
  for (const thread of THREADS) {
    for (const step of thread.steps) {
      const [from, to] = [at(step.from), at(step.to)];
      for (const r of [from, to]) {
        const verses = await loadVerses(r.book, r.chapter);
        assert.ok(verses.filter((v) => holds(r, v.verse)).length === (r.end ?? r.verse) - r.verse + 1, step.from);
      }
      const links = await strongest(from, to, Infinity);
      assert.ok(
        links.some((l) => holds(from, l.from.verse) && holds(to, l.to.verse)),
        `${thread.id}: ${step.from} and ${step.to} are not in the cross-references: ${links.map((l) => `${l.from.label}-${l.to.label}`)}`,
      );
    }
  }
});
