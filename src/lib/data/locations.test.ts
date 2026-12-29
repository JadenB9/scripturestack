import assert from "node:assert/strict";
import { test } from "node:test";
import { loadVerses } from "../bible";
import { BOUNDS } from "../map/projection.mjs";
import { parseReference, refLabel, type Reference } from "../reference";
import { JOURNEYS } from "./journeys";
import { LOCATION_BY_ID, LOCATIONS, PERIOD_DATES } from "./locations";
import { ERA_ORDER, WALKTHROUGH } from "./walkthrough";

const [WEST, SOUTH, EAST, NORTH] = BOUNDS;
const onMap = (lon: number, lat: number) => lon > WEST && lon < EAST && lat > SOUTH && lat < NORTH;

async function assertInBible(ref: Reference, where: string) {
  const verses = await loadVerses(ref.book, ref.chapter);
  assert.ok(verses.length, `${where}: no ${refLabel(ref)}`);
  for (const verse of [ref.verse, ref.end])
    assert.ok(!verse || verses.some((v) => v.verse === verse), `${where}: no verse ${verse} in ${refLabel(ref)}`);
  assert.ok(!ref.end || ref.end >= ref.verse!, `${where}: ${refLabel(ref)} ends before it starts`);
  // The label a reader sees must lead back to the same passage.
  assert.deepEqual(parseReference(refLabel(ref).replace("–", "-")), ref, where);
}

test("places have their own id and name, and lie on the map", () => {
  assert.ok(LOCATIONS.length >= 200);
  assert.equal(LOCATION_BY_ID.size, LOCATIONS.length);
  assert.equal(new Set(LOCATIONS.map((l) => l.name)).size, LOCATIONS.length);
  for (const l of LOCATIONS) {
    assert.match(l.id, /^[a-z][a-z0-9-]*$/);
    assert.ok(onMap(l.lon, l.lat), `${l.id} at ${l.lon}, ${l.lat}`);
    assert.ok(l.passages.length && l.periods.length && l.description, l.id);
    for (const p of l.periods) assert.ok(PERIOD_DATES[p], `${l.id} ${p}`);
    assert.ok(!l.dateRange || l.dateRange.from <= l.dateRange.to, l.id);
  }
});

test("journeys stop at places of the atlas", () => {
  assert.ok(JOURNEYS.length >= 35);
  assert.equal(new Set(JOURNEYS.map((j) => j.id)).size, JOURNEYS.length);
  for (const j of JOURNEYS) {
    assert.ok(j.stops.length > 1, j.id);
    assert.deepEqual(
      j.routeLocationIds,
      j.stops.map((s) => s.at),
    );
    j.stops.forEach((s, i) => {
      const where = `${j.id} ${i + 1}`;
      assert.ok(LOCATION_BY_ID.has(s.at), `${where}: ${s.at}`);
      assert.ok(!s.toward || LOCATION_BY_ID.has(s.toward), `${where}: ${s.toward}`);
      assert.ok(s.passages.length && s.text, where);
      assert.ok(s.text.length < 80, `${where}: “${s.text}” is too long for the label on the map`);
      assert.notEqual(s.at, j.stops[i - 1]?.at, `${where}: the same place twice in a row`);
      for (const [lon, lat] of s.via ?? []) assert.ok(onMap(lon, lat), where);
    });
  }
});

test("passages of places and journeys are in the Bible", async () => {
  for (const l of LOCATIONS) for (const ref of l.passages) await assertInBible(ref, l.id);
  for (const j of JOURNEYS)
    for (const s of j.stops) for (const ref of s.passages) await assertInBible(ref, `${j.id} ${s.at}`);
});

test("quotations in journeys are in the passage they stand with", async () => {
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
  for (const j of JOURNEYS)
    for (const s of j.stops)
      for (const [, quote] of s.text.matchAll(/“([^”]+)”/g)) {
        const chapters = await Promise.all(s.passages.map((p) => loadVerses(p.book, p.chapter)));
        const text = plain(chapters.flat().map((v) => v.text).join(" "));
        assert.ok(text.includes(plain(quote)), `${j.id} ${s.at}: ${quote}`);
      }
});

test("walkthrough stops are numbered one by one and say so when they have no place", () => {
  assert.equal(new Set(WALKTHROUGH.map((s) => s.id)).size, WALKTHROUGH.length);
  WALKTHROUGH.forEach((s, i) => {
    assert.equal(s.order, i + 1, s.id);
    assert.ok(s.locationId || s.placeNote, s.id);
    assert.ok(!i || ERA_ORDER.indexOf(s.era) >= ERA_ORDER.indexOf(WALKTHROUGH[i - 1].era), s.id);
  });
});
