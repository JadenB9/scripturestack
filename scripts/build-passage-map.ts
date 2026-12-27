/**
 * Lays the headed passages out on a plane so that passages about the same thing
 * end up near each other (t-SNE on the search vectors). Writes data/search/map.json,
 * [x, y] from -1000 to 1000 for each row of passages.json.
 *
 *   npx tsx scripts/build-passage-map.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

const DIM = 384;
const PERPLEXITY = 25;
const STEPS = 700;

const raw = readFileSync("data/search/passages.i8");
const vectors = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength);
const n = vectors.length / DIM;

const unit = new Float32Array(vectors.length);
for (let r = 0; r < n; r++) {
  let sum = 0;
  for (let i = r * DIM; i < (r + 1) * DIM; i++) sum += vectors[i] ** 2;
  const norm = Math.sqrt(sum);
  for (let i = r * DIM; i < (r + 1) * DIM; i++) unit[i] = vectors[i] / norm;
}

const distance = new Float32Array(n * n);
for (let a = 0; a < n; a++) {
  for (let b = a + 1; b < n; b++) {
    let dot = 0;
    for (let i = 0; i < DIM; i++) dot += unit[a * DIM + i] * unit[b * DIM + i];
    distance[a * n + b] = distance[b * n + a] = Math.max(0, 2 - 2 * dot);
  }
}

// How likely each passage is to pick each other one as its neighbour. The width
// is searched so that everyone has about PERPLEXITY neighbours.
const p = new Float32Array(n * n);
for (let a = 0; a < n; a++) {
  let beta = 10;
  let low = 0;
  let high = Infinity;
  const row = p.subarray(a * n, (a + 1) * n);
  for (let tries = 0; tries < 50; tries++) {
    let sum = 0;
    let weighted = 0;
    for (let b = 0; b < n; b++) {
      const w = a === b ? 0 : Math.exp(-distance[a * n + b] * beta);
      row[b] = w;
      sum += w;
      weighted += w * distance[a * n + b];
    }
    const entropy = Math.log(sum) + (beta * weighted) / sum;
    for (let b = 0; b < n; b++) row[b] /= sum;
    const off = entropy - Math.log(PERPLEXITY);
    if (Math.abs(off) < 1e-4) break;
    if (off > 0) {
      low = beta;
      beta = high === Infinity ? beta * 2 : (beta + high) / 2;
    } else {
      high = beta;
      beta = (beta + low) / 2;
    }
  }
}
for (let a = 0; a < n; a++) {
  for (let b = a + 1; b < n; b++)
    p[a * n + b] = p[b * n + a] = Math.max((p[a * n + b] + p[b * n + a]) / (2 * n), 1e-12);
}

let seed = 66;
const random = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff - 0.5;
};
const y = Float64Array.from({ length: n * 2 }, () => random() * 1e-2);
const speed = new Float64Array(n * 2);
const gain = new Float64Array(n * 2).fill(1);
const q = new Float32Array(n * n);
const force = new Float64Array(n * 2);

for (let step = 0; step < STEPS; step++) {
  let total = 0;
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const w = 1 / (1 + (y[a * 2] - y[b * 2]) ** 2 + (y[a * 2 + 1] - y[b * 2 + 1]) ** 2);
      q[a * n + b] = w;
      total += 2 * w;
    }
  }
  const pull = step < 150 ? 12 : 1;
  force.fill(0);
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const w = q[a * n + b];
      const f = 4 * (pull * p[a * n + b] - w / total) * w;
      const dx = f * (y[a * 2] - y[b * 2]);
      const dy = f * (y[a * 2 + 1] - y[b * 2 + 1]);
      force[a * 2] += dx;
      force[a * 2 + 1] += dy;
      force[b * 2] -= dx;
      force[b * 2 + 1] -= dy;
    }
  }
  const momentum = step < 150 ? 0.5 : 0.8;
  for (let i = 0; i < n * 2; i++) {
    gain[i] = Math.max(0.01, force[i] > 0 === speed[i] > 0 ? gain[i] * 0.8 : gain[i] + 0.2);
    speed[i] = momentum * speed[i] - 200 * gain[i] * force[i];
    y[i] += speed[i];
  }
}

const span = (axis: 0 | 1) => {
  const values = Array.from({ length: n }, (_, i) => y[i * 2 + axis]);
  return [Math.min(...values), Math.max(...values)];
};
const [left, right] = span(0);
const [top, bottom] = span(1);
const fit = (v: number, from: number, to: number) => Math.round(((v - from) / (to - from)) * 2000 - 1000);
const out = Array.from({ length: n }, (_, i) => [fit(y[i * 2], left, right), fit(y[i * 2 + 1], top, bottom)]);
writeFileSync("data/search/map.json", JSON.stringify(out));
console.log(`${n} passages laid out`);
