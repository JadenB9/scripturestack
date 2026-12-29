/**
 * Gives an event on the timeline its picture, from Wikimedia Commons.
 *
 *   node scripts/timeline-picture.mjs <event id> "<file name on Commons>" [left,top,right,bottom]
 *
 * The four numbers cut that many percent off each side. Writes
 * public/timeline/s/<id>.webp (for the chart), public/timeline/l/<id>.webp (for
 * the pop-up) and the credit in src/lib/data/wall/pictures.json. Read the credit
 * afterwards: Commons pages are written by hand, and the kind has to be set.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const [id, name, cut] = process.argv.slice(2);
if (!id || !name) throw new Error('node scripts/timeline-picture.mjs <event id> "<file name>" [left,top,right,bottom]');

const headers = { "User-Agent": "picture-fetch/1.0" };
const ask = new URLSearchParams({
  action: "query",
  format: "json",
  formatversion: "2",
  titles: `File:${name.replace(/^File:/, "")}`,
  prop: "imageinfo",
  iiprop: "url|size|extmetadata",
  iiurlwidth: "960",
  iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|DateTimeOriginal|ObjectName",
});
const page = (await (await fetch(`https://commons.wikimedia.org/w/api.php?${ask}`, { headers })).json()).query.pages[0];
if (!page.imageinfo) throw new Error(`Commons has no file called ${name}`);
const [info] = page.imageinfo;
const plain = (key) =>
  (info.extmetadata[key]?.value ?? "").replace(/<[^>]+>/g, " ").replace(/\s*(date|label|title)? QS:.*/s, "").replace(/\s+/g, " ").trim();

const license = { "Public domain": "public domain", CC0: "CC0 1.0" }[plain("LicenseShortName")] ?? plain("LicenseShortName");
if (!/^(public domain|CC0 1\.0|CC BY(-SA)? \d\.\d( [a-z]+)?)$/.test(license)) throw new Error(`Not a free license: ${license}`);

const file = Buffer.from(await (await fetch(info.width > 960 ? info.thumburl : info.url, { headers })).arrayBuffer());
let picture = sharp(await sharp(file).rotate().flatten({ background: "#fff" }).toBuffer());
let { width, height } = await picture.metadata();
if (cut) {
  const [l, t, r, b] = cut.split(",").map(Number);
  const area = {
    left: Math.round((width * l) / 100),
    top: Math.round((height * t) / 100),
    width: Math.round((width * (100 - l - r)) / 100),
    height: Math.round((height * (100 - t - b)) / 100),
  };
  picture = sharp(await picture.extract(area).toBuffer());
  ({ width, height } = area);
}
for (const [size, wide, tall, most] of [["s", 350, 500, 25_000], ["l", 760, 920, 74_000]]) {
  mkdirSync(`public/timeline/${size}`, { recursive: true });
  for (const quality of [74, 66, 58, 50, 43]) {
    const out = await picture
      .clone()
      .resize({ width: wide, height: tall, fit: "inside", withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toBuffer();
    writeFileSync(`public/timeline/${size}/${id}.webp`, out);
    if (out.length <= most) break;
  }
}

const list = "src/lib/data/wall/pictures.json";
const all = JSON.parse(readFileSync(list, "utf8"));
all[id] = {
  license,
  licenseUrl: license === "CC0 1.0" ? "https://creativecommons.org/publicdomain/zero/1.0/" : plain("LicenseUrl"),
  title: plain("ObjectName") || name.replace(/\.\w+$/, ""),
  author: plain("Artist") || "Unknown maker",
  made: plain("DateTimeOriginal").slice(0, 40),
  kind: all[id]?.kind ?? "photo",
  page: info.descriptionurl,
  cropped: Boolean(cut),
  w: width,
  h: height,
};
writeFileSync(list, `${JSON.stringify(all, null, 1)}\n`);
console.log(all[id]);
