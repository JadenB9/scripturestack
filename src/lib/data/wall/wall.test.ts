import { createHash } from "node:crypto";
import sheet from "./sheet.json";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { crowd, gaps, lanes, place } from "../../../components/wall/layout";
import { flow, MAPPED_TO, valueAt } from "../../../components/wall/flow";
import { loadVerses } from "../../bible";
import { parseReference } from "../../reference";
import { BOOKS } from "../books";
import { LOCATION_BY_ID } from "../locations";
import { TIMELINE_EVENTS } from "../timeline";
import { COVENANTS, eventAt, partOfYear, WALL_EVENTS, yearsIn } from ".";
import { CHURCH_EVENTS } from "./church";
import { wallData } from "./light";
import { LINES } from "./people";
import { PERIODS } from "./periods";
import PICTURES from "./pictures.json";
import { POWERS, RIVERS } from "./rivers";
import type { Picture } from "./types";

const pictures = PICTURES as Record<string, Picture>;

test("no two things on the wall share an id", () => {
  const ids = [...WALL_EVENTS, ...LINES].map((e) => e.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  const powers = POWERS.map((p) => p.id);
  assert.equal(new Set(powers).size, powers.length);
});

test("every event of the old timeline is on the wall, and many more", () => {
  const ids = new Set(WALL_EVENTS.map((e) => e.id));
  for (const e of TIMELINE_EVENTS) assert.ok(ids.has(e.id), e.id);
  for (const c of COVENANTS) assert.ok(WALL_EVENTS.some((e) => e.covenant === c.id), c.id);
  assert.ok(WALL_EVENTS.filter((e) => e.band === "bible").length >= 150);
  assert.ok(WALL_EVENTS.filter((e) => e.band !== "bible" && e.band !== "church").length >= 200);
});

test("dates run from 4004 BC to 2026 in order, and events stand in the band they belong to", () => {
  assert.equal(yearsIn(-4004), 0);
  assert.equal(yearsIn(1) - yearsIn(-1), 1, "there is no year 0");
  for (let i = 0; i < WALL_EVENTS.length; i++) {
    const e = WALL_EVENTS[i];
    assert.ok(Number.isInteger(e.year) && e.year !== 0 && e.year >= -4004 && e.year <= 2026, e.id);
    const part = partOfYear(e);
    assert.ok(part >= 0 && part < 1, e.id);
    if (i) assert.ok(eventAt(e) >= eventAt(WALL_EVENTS[i - 1]), e.id);
    if (e.band === "bible") assert.ok(e.year <= 100, `${e.id} is after the Bible`);
  }
  for (const e of CHURCH_EVENTS) assert.ok(e.year >= 100, `${e.id} is in the time of the New Testament`);
  for (const l of LINES) assert.ok(l.from <= l.to && l.from >= -4004 && l.to <= 2026, l.id);
  for (const p of POWERS) {
    assert.ok(RIVERS.some((r) => r.band === p.band), p.id);
    p.points.forEach(([y], i) => assert.ok(!i || y > p.points[i - 1][0], p.id));
  }
  PERIODS.forEach((p, i) => i && assert.equal(p.from, PERIODS[i - 1].to, p.id));
});

test("events that follow one another in the Bible do so on the wall", () => {
  const at = new Map(WALL_EVENTS.map((e, i) => [e.id, i]));
  const runs = [
    ["abraham-lot-separate", "melchizedek", "abraham-covenant", "three-visitors", "sodom-gomorrah", "isaac-born"],
    ["saul-dies", "david-crowned", "david-jerusalem", "ark-to-jerusalem", "davidic-covenant", "solomon-king", "solomon-wisdom"],
    ["lydia-jailer", "areopagus", "paul-in-corinth", "gallio", "paul-writes-romans", "paul-arrested"],
  ];
  for (const run of runs)
    run.forEach((id, i) => {
      assert.ok(at.has(id), id);
      if (i) assert.ok(at.get(id)! > at.get(run[i - 1])!, `${run[i - 1]} comes before ${id}`);
    });
});

test("every event says something", () => {
  for (const e of WALL_EVENTS) {
    assert.ok(e.text.length > 60, e.id);
    assert.ok(e.name.length <= 42, `${e.id}: the name is too long for the wall`);
    assert.ok(!/[—]/.test(e.name + e.text), `${e.id} has a long dash`);
    assert.ok(!e.place || LOCATION_BY_ID.has(e.place), e.id);
    if (e.band === "bible") assert.ok(e.refs?.length, `${e.id} has no passage`);
  }
});

test("every passage exists", async () => {
  for (const e of [...WALL_EVENTS, ...LINES]) {
    for (const r of e.refs ?? []) {
      const p = parseReference(r);
      assert.ok(p, `${e.id}: ${r}`);
      const book = BOOKS.find((b) => b.name === p.book)!;
      assert.ok(p.chapter <= book.chapters, `${e.id}: ${r}`);
      if (p.verse) {
        const verses = (await loadVerses(p.book, p.chapter)).map((v) => v.verse);
        assert.ok(p.verse <= Math.max(...verses) && (p.end ?? 0) <= Math.max(...verses), `${e.id}: ${r}`);
      }
    }
  }
});

const plain = (s: string) => s.toLowerCase().replace(/[“”"‘’'.,;:!?]/g, "").replace(/\s+/g, " ").trim();

test("quotations in the Bible events are in the BSB", async () => {
  for (const e of WALL_EVENTS.filter((e) => e.band === "bible")) {
    for (const [, quote] of e.text.matchAll(/“([^”]+)”/g)) {
      let all = "";
      for (const r of e.refs!) {
        const p = parseReference(r)!;
        all += " " + (await loadVerses(p.book, p.chapter)).map((v) => v.text).join(" ");
      }
      assert.ok(plain(all).includes(plain(quote)), `${e.id}: ${quote}`);
    }
  }
});

test("every event has a picture in two sizes that may be used", () => {
  const free = /^(public domain|CC0 1\.0|CC BY(-SA)? \d\.\d( [a-z]{2,3})?|No restrictions)$/;
  let total = 0;
  for (const e of WALL_EVENTS) {
    const p = pictures[e.id];
    assert.ok(p, `${e.id} has no picture`);
    assert.match(p.license, free, e.id);
    assert.ok(p.title && p.author && p.page.startsWith("https://"), `${e.id} has no credit`);
    if (p.license.startsWith("CC")) assert.match(p.licenseUrl, /^https?:\/\/creativecommons\.org\//, e.id);
    for (const size of ["s", "l"]) {
      const file = join(process.cwd(), "public", "timeline", size, `${e.id}.webp`);
      assert.ok(existsSync(file), file);
      total += statSync(file).size;
    }
  }
  assert.deepEqual(Object.keys(pictures).filter((id) => !WALL_EVENTS.some((e) => e.id === id)), []);
  assert.ok(total < 60e6, `${Math.round(total / 1e6)} MB of pictures`);
});

test("pictures never cover each other, and none is lost", () => {
  const { items } = wallData();
  const up = items.filter((e) => e.band === "bible" || e.band === "church");
  const down = items.filter((e) => !up.includes(e));
  for (const ppy of [18, 45, 120]) {
    for (const [list, rows] of [[up, 3], [down, 2], [items, 1]] as const) {
      const cards = place(list, { ppy, rows, start: 470 });
      assert.equal(cards.length, list.length);
      cards.forEach((c, i) => {
        for (const o of cards.slice(i + 1, i + 40)) {
          const apart = c.left + c.width <= o.left || o.left + o.width <= c.left || c.row + c.span <= o.row || o.row + o.span <= c.row;
          assert.ok(apart, `${c.id} and ${o.id} at ${ppy}`);
          assert.ok(o.left >= c.left, `the lines of ${c.id} and ${o.id} cross at ${ppy}`);
        }
      });
    }
  }
});

test("pictures leave the top row to the lives where those need it", () => {
  const { items } = wallData();
  const up = items.filter((e) => e.band === "bible" || e.band === "church");
  const [from, to] = [86 + 4009 * 18, 86 + 4102 * 18];
  for (const rows of [2, 3]) {
    const room = (l: number, r: number) => (r > from && l < to ? rows - 1 : rows);
    const cards = place(up, { ppy: 18, rows, start: 86, room });
    assert.equal(cards.length, up.length);
    for (const c of cards) assert.ok(c.row + c.span < rows || c.row + c.span === 1 || c.left >= to || c.left + c.width <= from, `${c.id} with ${rows} rows`);
    cards.forEach((c, i) => {
      for (const o of cards.slice(i + 1, i + 40)) {
        assert.ok(c.left + c.width <= o.left + 0.5 || c.row + c.span <= o.row || o.row + o.span <= c.row, `${c.id} and ${o.id}`);
      }
    });
  }
});

test("from far away every event is still there, near its year and mostly to be seen", () => {
  const { items } = wallData();
  const right = 1890;
  for (const [ppy, unit, rows] of [[0.3, 29, 18], [1.8, 40, 12]] as const) {
    const cards = crowd(items, { ppy, unit, rows, start: 86, right: Math.max(right, 86 + 6030 * ppy + 150), names: true });
    assert.equal(cards.length, items.length);
    const cells = new Map<string, number>();
    for (const c of cards) {
      assert.ok(c.left >= 86 && c.row >= 0 && c.row + c.span <= rows, c.id);
      for (let r = c.row; r < c.row + c.span; r++) {
        for (let x = Math.floor(c.left / 6); x < (c.left + c.width) / 6; x++) cells.set(`${r},${x}`, (cells.get(`${r},${x}`) ?? 0) + 1);
      }
    }
    const all = [...cells.values()].reduce((a, b) => a + b, 0);
    assert.ok(cells.size / all > 0.6, `${Math.round((100 * cells.size) / all)}% of the pictures is on top at ${ppy}`);
  }
});

test("the sheet with all pictures has the events of today", () => {
  const ids = WALL_EVENTS.map((e) => e.id).sort();
  assert.equal(sheet.count, ids.length, "run scripts/timeline-sheet.mjs");
  assert.equal(sheet.mark, createHash("sha256").update(ids.join()).digest("hex").slice(0, 8), "run scripts/timeline-sheet.mjs");
});

test("an empty stretch says how many years it lasts", () => {
  const cards = [
    { id: "a", x: 0, left: 0, width: 100, row: 0, span: 1 },
    { id: "b", x: 5000, left: 5000, width: 100, row: 0, span: 1 },
  ];
  assert.deepEqual(gaps(cards, 20, (id) => (id === "a" ? 0 : 250)), [{ from: 100, to: 5000, years: 250 }]);
});

test("two reigns in one lane never overlap, nor do their names", () => {
  const spans = LINES.map((l) => ({ id: l.id, name: l.name, from: yearsIn(l.from), to: yearsIn(l.to), group: 0 }));
  for (const [ppy, base, most] of [[0.3, 10, 10], [5, 9, 9], [18, 6, 9], [120, 6, 9]] as const) {
    const { bars, count } = lanes(spans, { ppy, base, most, size: 12, right: 6030 * ppy + 12 });
    assert.ok(count <= most);
    const drawn = spans.flatMap((s) => {
      const b = bars.get(s.id);
      const [from, to] = [s.from * ppy, Math.max(s.to * ppy, s.from * ppy + 3)];
      return b ? [{ id: s.id, lane: b.lane, from: from - (b.beside === "before" ? b.name : 0), to: to + (b.beside === "after" ? b.name : 0) }] : [];
    });
    assert.equal(drawn.length, spans.length, "somebody is left out");
    // The pictures of the New Testament keep all of their rows.
    if (ppy >= 18) assert.deepEqual(drawn.filter((d) => d.lane >= 6 && d.to > 4028 * ppy && d.from < 4115 * ppy), []);
    for (const a of drawn) {
      for (const b of drawn) if (a !== b && a.lane === b.lane) assert.ok(a.to <= b.from + 3 || b.to <= a.from + 3, `${a.id} ${b.id} at ${ppy}`);
    }
  }
});

test("the rivers fit their bed at all times", () => {
  const f = flow(POWERS, RIVERS.map((r) => r.band), 100, yearsIn, wallData().last);
  for (const s of f.streams) {
    for (let i = 0; i < s.top.length; i++) assert.ok(s.top[i] >= -0.01 && s.bottom[i] <= 100.01 && s.bottom[i] >= s.top[i] - 0.01, s.id);
  }
});

test("a new year makes the chart longer, and what is there today goes on into it", (t) => {
  const order = RIVERS.map((r) => r.band);
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2031, 5, 1) });
  const { last } = wallData();
  assert.equal(last, yearsIn(2032));
  const f = flow(POWERS, order, 100, yearsIn, last);
  const going = f.streams.filter((s) => s.to === last);
  for (const band of order) assert.ok(going.some((s) => s.band === band), `nothing left in ${band}`);
  for (const s of going) assert.ok(valueAt(s.bottom, last) > valueAt(s.top, last), s.id);
  assert.equal(Math.max(...POWERS.map((p) => p.points[p.points.length - 1][0])), MAPPED_TO);
});
