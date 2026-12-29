import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { BOOK_PICTURES } from "./book-pictures";
import { BOOKS } from "./books";

test("every book has its picture, and every picture its credit", () => {
  assert.equal(BOOK_PICTURES.length, BOOKS.length);
  BOOK_PICTURES.forEach((p, i) => {
    assert.equal(p.file, `${BOOKS[i].name.toLowerCase().replace(/ /g, "-")}.webp`);
    for (const folder of ["", "small/"]) assert.ok(existsSync(`public/references/books/${folder}${p.file}`), p.file);
    assert.ok(p.title && p.author && p.year && p.alt, p.file);
    assert.match(p.page, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(p.license, /^(Public domain|CC0 1\.0|CC BY(-SA)? \d\.0)$/);
    if (p.license !== "Public domain") assert.match(p.licenseUrl ?? "", /^https:\/\/creativecommons\.org\//);
  });
});
