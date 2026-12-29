/**
 * Draws the base map for the atlas and the walkthrough from Natural Earth
 * (naturalearthdata.com, public domain).
 *
 *   node scripts/build-map.mjs <folder with the ne_10m_*.geojson files> <SR_HR.tif>
 *
 * Writes src/lib/map/base.json (paths in map units, see projection.mjs) and
 * src/lib/map/relief.webp (hill shading in greys; 128 is flat ground).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { BOUNDS, HEIGHT, project, WIDTH } from "../src/lib/map/projection.mjs";

const [dir, tif] = process.argv.slice(2);
const read = (name) =>
  JSON.parse(readFileSync(join(dir, `${name}.geojson`), "utf8")).features.filter((f) => f.geometry);
mkdirSync("src/lib/map", { recursive: true });

/** Drops points that move the line by less than `tolerance` (Douglas-Peucker). */
function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const length = Math.hypot(bx - ax, by - ay);
    let far = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = points[i];
      const d = length ? Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / length : Math.hypot(x - ax, y - ay);
      if (d > far) [far, at] = [d, i];
    }
    if (far > tolerance) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const M = 60; // draw a little past the edge so no border shows
const edges = [
  [(p) => p[0] >= -M, (a, b) => cross(a, b, 0, -M)],
  [(p) => p[0] <= WIDTH + M, (a, b) => cross(a, b, 0, WIDTH + M)],
  [(p) => p[1] >= -M, (a, b) => cross(a, b, 1, -M)],
  [(p) => p[1] <= HEIGHT + M, (a, b) => cross(a, b, 1, HEIGHT + M)],
];
function cross(a, b, axis, at) {
  const t = (at - a[axis]) / (b[axis] - a[axis]);
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}
function clipRing(ring) {
  for (const [inside, meet] of edges) {
    const out = [];
    ring.forEach((p, i) => {
      const before = ring[(i + ring.length - 1) % ring.length];
      if (inside(p) !== inside(before)) out.push(meet(before, p));
      if (inside(p)) out.push(p);
    });
    ring = out;
    if (!ring.length) break;
  }
  return ring;
}
const near = ([x, y]) => x > -M && x < WIDTH + M && y > -M && y < HEIGHT + M;

function path(points, closed) {
  let [px, py] = points[0].map(Math.round);
  let d = `M${px} ${py}`;
  let drawn = 0;
  for (const p of points.slice(1)) {
    const [x, y] = p.map(Math.round);
    if (x === px && y === py) continue;
    d += `${drawn ? (x - px < 0 ? "" : " ") : "l"}${x - px}${y - py < 0 ? "" : " "}${y - py}`;
    [px, py] = [x, y];
    drawn++;
  }
  return drawn < (closed ? 3 : 1) ? "" : d + (closed ? "z" : "");
}

let count = 0;
const areas = (features, tolerance) =>
  features
    .flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates))
    .flat()
    .map((ring) => clipRing(ring.map(project)))
    .filter((ring) => ring.length > 3)
    .map((ring) => {
      const s = simplify(ring, tolerance);
      count += s.length;
      return path(s, true);
    })
    .join("");
const lines = (features, tolerance) =>
  features
    .flatMap((f) => (f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates))
    .flatMap((line) => {
      const parts = [[]];
      for (const p of line.map(project)) {
        if (near(p)) parts[parts.length - 1].push(p);
        else if (parts[parts.length - 1].length) parts.push([]);
      }
      return parts.filter((p) => p.length > 1);
    })
    .map((line) => {
      const s = simplify(line, tolerance);
      count += s.length;
      return path(s, false);
    })
    .join("");

// Canals and reservoirs are modern; the rivers they sit on are drawn through.
const MODERN_WATER = /canal|channel|reservoir|razazah|tharthar|nasser|habbaniyah|assad|ataturk|keban/i;
const lakes = read("ne_10m_lakes").filter(
  (f) => f.properties.featurecla !== "Reservoir" && !MODERN_WATER.test(f.properties.name ?? ""),
);
const rivers = read("ne_10m_rivers_lake_centerlines").filter((f) => !MODERN_WATER.test(f.properties.name ?? ""));
const great = /^(Nile|Rosetta|Damietta|Tigris|Dicle|Euphrates|Firat|Al Furat|Shatt al Arab|Jordan|Danube|Murat)/;

const base = {
  land: areas(read("ne_10m_land"), 2),
  lakes: areas(lakes, 1),
  rivers: lines(
    rivers.filter((f) => great.test(f.properties.name ?? "")),
    1.5,
  ),
  streams: lines(
    rivers.filter((f) => !great.test(f.properties.name ?? "") && f.properties.scalerank < 9),
    2.5,
  ),
  borders: lines(
    read("ne_10m_admin_0_boundary_lines_land").filter((f) => !/overlay/i.test(f.properties.FEATURECLA)),
    3,
  ),
  cities: read("ne_10m_populated_places_simple")
    .map((f) => ({
      name: f.properties.name,
      rank: f.properties.scalerank,
      at: project(f.geometry.coordinates).map(Math.round),
    }))
    .filter((c) => near(c.at) && c.rank <= 7)
    .sort((a, b) => a.rank - b.rank)
    .map((c) => [c.name, ...c.at, c.rank]),
};
writeFileSync("src/lib/map/base.json", JSON.stringify(base));
console.log(`${count} points, ${(JSON.stringify(base).length / 1000).toFixed(0)} kB, ${base.cities.length} cities`);

// Hill shading: one grey row per output row, taken from the matching latitude.
const PER_DEGREE = 50; // of the 60 the picture has
const [w0, s0, e0, n0] = BOUNDS;
const width = (e0 - w0) * PER_DEGREE;
const height = Math.round((width * HEIGHT) / WIDTH);
const left = Math.round((w0 + 180) * 60);
const top = Math.round((90 - n0) * 60);
const rows = Math.round((n0 - s0) * 60);
const grey = await sharp(tif, { limitInputPixels: false })
  .extract({ left, top, width: (e0 - w0) * 60, height: rows })
  .resize(width, rows, { fit: "fill" })
  .toColourspace("b-w")
  .raw()
  .toBuffer();
const histogram = new Uint32Array(256);
for (const v of grey) histogram[v]++;
const flat = histogram.indexOf(histogram.reduce((a, b) => Math.max(a, b)));
const out = Buffer.alloc(width * height);
const yOf = (lat) => (project([w0, lat])[1] / HEIGHT) * height;
let row = 0;
for (let y = 0; y < height; y++) {
  while (row < rows - 1 && yOf(n0 - (row + 1) / 60) <= y) row++;
  for (let x = 0; x < width; x++) {
    const v = grey[row * width + x];
    out[y * width + x] = v < flat ? (128 * v) / flat : 128 + (127 * (v - flat)) / Math.max(1, 255 - flat);
  }
}
const file = await sharp(out, { raw: { width, height, channels: 1 } })
  .webp({ quality: 55, effort: 6 })
  .toFile("src/lib/map/relief.webp");
console.log(`relief ${width}x${height}, flat grey ${flat}, ${(file.size / 1000).toFixed(0)} kB`);
