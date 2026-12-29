/**
 * All pictures of the timeline on one sheet, for the zoom steps that show hundreds of them at once.
 *
 *   node scripts/timeline-sheet.mjs
 *
 * Run it after an event got a picture or lost one. Writes public/timeline/all.webp, squares in the
 * order of the sorted ids, and src/lib/data/wall/sheet.json with how many there are.
 */
import { createHash } from "node:crypto";
import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const CELL = 96;
const COLS = 26;
const ids = readdirSync("public/timeline/s").filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)).sort();

const squares = await Promise.all(
  ids.map(async (id, i) => {
    const picture = sharp(`public/timeline/s/${id}.webp`);
    const { width, height } = await picture.metadata();
    const side = Math.min(width, height);
    // A tall picture is mostly a person, with the face near the top.
    const area = { left: Math.floor((width - side) / 2), top: Math.floor((height - side) * (height > width ? 0.2 : 0.5)), width: side, height: side };
    return { input: await picture.extract(area).resize(CELL, CELL).toBuffer(), left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL };
  }),
);
const rows = Math.ceil(ids.length / COLS);
const { size } = await sharp({ create: { width: COLS * CELL, height: rows * CELL, channels: 3, background: "#888" } })
  .composite(squares)
  .webp({ quality: 62, effort: 6 })
  .toFile("public/timeline/all.webp");
const mark = createHash("sha256").update(ids.join()).digest("hex").slice(0, 8);
writeFileSync("src/lib/data/wall/sheet.json", JSON.stringify({ cols: COLS, rows, count: ids.length, mark }) + "\n");
console.log(ids.length, "pictures,", Math.round(size / 1024), "KB");
