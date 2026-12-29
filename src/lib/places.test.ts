import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { GROUPS, isHere, PAGES } from "./places";

test("every page in the menu exists, once", () => {
  for (const p of PAGES) assert.ok(existsSync(`src/app${p.href}/page.tsx`), p.href);
  assert.equal(new Set(PAGES.map((p) => p.href)).size, PAGES.length);
  assert.equal(new Set(PAGES.map((p) => p.icon)).size, PAGES.length);
});

test("every page of the site is in a folder", () => {
  const pages = (dir: string): string[] =>
    readdirSync(`src/app${dir}`, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? pages(`${dir}/${e.name}`) : e.name === "page.tsx" ? [dir] : [],
    );
  // The front page, a chapter, a dictionary word and a page inside another page are reached from other pages.
  const own = pages("").filter((p) => p && !p.includes("["));
  assert.deepEqual(own.filter((p) => !PAGES.some((x) => p === x.href || p.startsWith(`${x.href}/`))), []);
});

test("a chapter belongs to Books, and one page is open at a time", () => {
  assert.deepEqual(PAGES.filter((p) => isHere(p, "/read/John/3")).map((p) => p.label), ["Books"]);
  assert.deepEqual(PAGES.filter((p) => isHere(p, "/graph")).map((p) => p.label), ["Cross-references"]);
  assert.ok(GROUPS.every((g) => g.pages.length > 1 && g.pages.length < 7));
});
