import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  createAnnotation,
  deleteAnnotation,
  exportAsJSON,
  importFromJSON,
  listAnnotations,
  toggleHighlight,
  updateAnnotation,
} from "./annotations";

const KEY = "ss-annotations-v1";
const store = new Map<string, string>();
let full = false;

Object.assign(globalThis, {
  window: new EventTarget(),
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    removeItem: (k: string) => store.delete(k),
    setItem(k: string, v: string) {
      if (full) throw new DOMException("no room", "QuotaExceededError");
      store.set(k, v);
    },
  },
});

const at = { book: "John", chapter: 3, verse: 16 };
const note = { ...at, type: "note", color: "blue", text: "Kept", tags: ["love"] } as const;
/** As the site wrote it in April 2026 */
const old = { ...note, id: "1", deviceId: "abc", text: "An old note", createdAt: 1760000000000, updatedAt: 1760000000000 };

beforeEach(() => {
  store.clear();
  full = false;
});

test("a note is saved, changed and deleted", () => {
  assert.ok(createAnnotation({ ...note, tags: [] }));
  const [a] = listAnnotations();
  assert.ok(updateAnnotation(a, { text: "Changed" }));
  assert.equal(listAnnotations()[0].text, "Changed");
  assert.ok(deleteAnnotation(a.id));
  assert.equal(listAnnotations().length, 0);
});

test("notes from older versions are still there, without the number of the browser", () => {
  store.set(KEY, JSON.stringify([old]));
  store.set("ss-device-id", "abc");
  assert.equal(listAnnotations()[0].text, "An old note");
  toggleHighlight(at, "red");
  assert.equal(listAnnotations().length, 2);
  assert.doesNotMatch([...store].join(), /device/i);
});

test("a full store says so and loses nothing", () => {
  createAnnotation({ ...note, tags: [] });
  full = true;
  assert.equal(createAnnotation({ ...note, tags: [], text: "Too much" }), false);
  assert.equal(updateAnnotation(listAnnotations()[0], { text: "Too much" }), false);
  assert.equal(toggleHighlight(at, "red"), false);
  assert.equal(importFromJSON(JSON.stringify([old])).saved, false);
  assert.deepEqual(
    listAnnotations().map((a) => a.text),
    ["Kept"],
  );
});

test("a store that can't be read is put aside before the next note is saved", () => {
  const cut = JSON.stringify([old]).slice(0, -5);
  store.set(KEY, cut);
  assert.deepEqual(listAnnotations(), []);
  createAnnotation({ ...note, tags: [] });
  assert.equal(listAnnotations().length, 1);
  assert.equal(store.get("ss-annotations-unreadable"), cut);
});

test("a damaged entry is repaired, one without a verse is left out", () => {
  store.set(KEY, JSON.stringify([{ ...old, tags: undefined, color: "pink", updatedAt: 1e300 }, null, { text: "where" }]));
  const [a, ...more] = listAnnotations();
  assert.equal(more.length, 0);
  assert.deepEqual(a.tags, []);
  assert.equal(a.color, "yellow");
  assert.equal(new Date(a.updatedAt).getFullYear(), 2025);
});

test("import takes an export back and refuses what has no place in the Bible", () => {
  store.set(KEY, JSON.stringify([old]));
  const file = exportAsJSON();
  store.clear();
  assert.deepEqual(importFromJSON(file), { added: 1, updated: 0, skipped: 0, saved: true });
  assert.deepEqual(importFromJSON(file), { added: 0, updated: 0, skipped: 1, saved: true });
  const newer = { ...old, text: "Newer", updatedAt: old.updatedAt + 1 };
  const odd = [
    { ...old, id: "2", book: "Hezekiah" },
    { ...old, id: "3", chapter: 22 },
    { ...old, id: "4", verse: 0 },
    { ...old, id: "5", updatedAt: 1e300, createdAt: -1 },
  ];
  assert.deepEqual(importFromJSON(JSON.stringify([newer, ...odd])), { added: 1, updated: 1, skipped: 3, saved: true });
  for (const a of listAnnotations()) assert.doesNotThrow(() => new Date(a.updatedAt).toISOString());
  assert.throws(() => importFromJSON('{"a":1}'));
});
