import assert from "node:assert/strict";
import { test } from "node:test";
import { HEBREW_MONTHS } from "./data/hebrew-calendar";
import { hebrewDate, nextDate } from "./hebrew-date";

const from = new Date(2026, 11, 1);
const next = (id: string) => {
  for (const m of HEBREW_MONTHS) {
    const feast = m.feasts.find((f) => f.id === id);
    if (feast) return nextDate(feast, m.index, from)?.toDateString();
  }
};

test("today's Hebrew date", () => {
  assert.deepEqual(hebrewDate(new Date(2026, 8, 12, 12)), { day: 1, month: 7, monthName: "Tishri", year: 5787 });
});

test("feasts land on their published dates", () => {
  assert.equal(next("hanukkah"), "Sat Dec 05 2026");
  assert.equal(next("purim"), "Tue Mar 23 2027"); // 5787 is a leap year
  assert.equal(next("unleavened"), "Thu Apr 22 2027");
  assert.equal(next("shavuot"), "Fri Jun 11 2027");
  assert.equal(next("trumpets"), "Sat Oct 02 2027");
  assert.equal(next("day-of-atonement"), "Mon Oct 11 2027");
});

test("a feast without a fixed day has no date", () => {
  assert.equal(next("firstfruits"), undefined);
});
