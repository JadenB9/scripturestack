import assert from "node:assert/strict";
import { test } from "node:test";
import { loadVerses } from "../bible";
import { HEBREW_MONTHS } from "./hebrew-calendar";
import { VARIANTS } from "./manuscripts";
import { PROPHECIES } from "./prophecies";
import { TIMELINE_EVENTS } from "./timeline";
import { WALKTHROUGH } from "./walkthrough";
import { JOURNEYS, LOCATION_BY_ID, LOCATIONS } from "./locations";

type Translation = "BSB" | "KJV";

async function passage(ref: string, translation: Translation = "BSB") {
  const m = /^(.+) (\d+):(\d+)(?:[-–](\d+))?$/.exec(ref);
  assert.ok(m, `can't read ${ref}`);
  const from = Number(m[3]);
  const to = Number(m[4] ?? from);
  const verses = (await loadVerses(m[1], Number(m[2]), translation)).filter((v) => v.verse >= from && v.verse <= to);
  assert.equal(verses.length, to - from + 1, ref);
  return verses.map((v) => v.text).join(" ");
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[“”"‘’']/g, "")
    .replace(/\s+/g, " ")
    .replace(/[\s.,;:!?—]+$/, "")
    .trim();

async function assertQuote(quote: string, ref: string, translation?: Translation) {
  const text = await passage(ref, translation);
  assert.ok(plain(text).includes(plain(quote)), `${ref}\n  has:  ${text}\n  site: ${quote}`);
}

test("walkthrough highlights are BSB text", async () => {
  for (const s of WALKTHROUGH) await assertQuote(s.highlight, s.highlightRef);
});

test("prophecies quote the BSB", async () => {
  const ref = (r: { book: string; chapter: number; verseStart?: number; verseEnd?: number }) =>
    `${r.book} ${r.chapter}:${r.verseStart}${r.verseEnd ? `-${r.verseEnd}` : ""}`;
  for (const p of PROPHECIES) {
    await assertQuote(p.otText, ref(p.otReference));
    if (p.ntFulfillment) await assertQuote(p.ntText!, ref(p.ntFulfillment));
  }
});

test("feasts quote the BSB", async () => {
  for (const f of HEBREW_MONTHS.flatMap((m) => m.feasts)) {
    if (f.fulfillment) await assertQuote(f.fulfillment.quote, f.fulfillment.ref);
  }
});

test("variant readings quote what they say they quote", async () => {
  for (const r of VARIANTS.flatMap((v) => v.readings)) {
    if (r.quotedFrom) await assertQuote(r.text, r.quotedFrom.ref, r.quotedFrom.translation);
  }
});

test("quotations in timeline events are in the BSB", async () => {
  for (const e of TIMELINE_EVENTS) {
    for (const [, quote] of e.description.matchAll(/“([^”]+)”/g)) {
      const { book, chapter } = e.passage;
      const all = (await loadVerses(book, chapter)).map((v) => v.text).join(" ");
      assert.ok(plain(all).includes(plain(quote)), `${e.id}: ${quote}`);
    }
  }
});

test("every place a stop, event or journey names exists", () => {
  for (const s of WALKTHROUGH) assert.ok(!s.locationId || LOCATION_BY_ID.has(s.locationId), s.id);
  for (const e of TIMELINE_EVENTS) assert.ok(!e.locationId || LOCATION_BY_ID.has(e.locationId), e.id);
  for (const j of JOURNEYS) for (const id of j.routeLocationIds) assert.ok(LOCATION_BY_ID.has(id), `${j.id} ${id}`);
  assert.equal(new Set(LOCATIONS.map((l) => l.id)).size, LOCATIONS.length);
});

test("walkthrough stops are in order", () => {
  for (let i = 1; i < WALKTHROUGH.length; i++) {
    assert.ok(WALKTHROUGH[i].order > WALKTHROUGH[i - 1].order);
    assert.ok(WALKTHROUGH[i].year >= WALKTHROUGH[i - 1].year, WALKTHROUGH[i].id);
  }
});
