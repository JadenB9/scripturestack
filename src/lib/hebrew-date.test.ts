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

test("the month has the name it has on the wheel", () => {
  const names = new Set(HEBREW_MONTHS.map((m) => m.name.split(" (")[0]));
  for (let i = 0; i < 800; i++) {
    const { monthName } = hebrewDate(new Date(2026, 0, 1 + i, 12));
    assert.ok(names.has(monthName) || /^Adar I{1,2}$/.test(monthName), monthName);
  }
});

test("feasts land on their published dates", () => {
  assert.equal(next("hanukkah"), "Sat Dec 05 2026");
  assert.equal(next("purim"), "Tue Mar 23 2027"); // 5787 is a leap year
  assert.equal(next("unleavened"), "Thu Apr 22 2027");
  assert.equal(next("shavuot"), "Fri Jun 11 2027");
  assert.equal(next("trumpets"), "Sat Oct 02 2027");
  assert.equal(next("day-of-atonement"), "Mon Oct 11 2027");
});

// Compared with hebcal.com on December 28, 2026.
const PUBLISHED: Record<string, [string, string]> = {
  passover: ["2026-04-01", "2027-04-21"],
  unleavened: ["2026-04-02", "2027-04-22"],
  firstfruits: ["2026-04-03", "2027-04-23"],
  "second-passover": ["2026-05-01", "2027-05-21"],
  shavuot: ["2026-05-22", "2027-06-11"],
  "fast-17-tammuz": ["2026-07-02", "2027-07-22"],
  "tisha-bav": ["2026-07-23", "2027-08-12"],
  trumpets: ["2026-09-12", "2027-10-02"],
  "fast-gedaliah": ["2026-09-14", "2027-10-04"],
  "day-of-atonement": ["2026-09-21", "2027-10-11"],
  tabernacles: ["2026-09-26", "2027-10-16"],
  hanukkah: ["2026-12-05", "2027-12-25"],
  "fast-tevet": ["2026-12-20", "2028-01-09"],
  purim: ["2026-03-03", "2027-03-23"],
};

test("every feast and fast of 2026 and 2027", () => {
  const iso = (d: Date | null) => d && [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
  for (const m of HEBREW_MONTHS) {
    for (const f of m.feasts) {
      PUBLISHED[f.id].forEach((day, i) => {
        const [y, mo, d] = day.split("-").map(Number);
        assert.equal(iso(nextDate(f, m.index, new Date(2026 + i, 0, 1))), `${y}-${mo}-${d}`, f.id);
      });
    }
  }
});
