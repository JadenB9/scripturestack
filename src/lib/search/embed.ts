import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { InferenceSession, Tensor } from "onnxruntime-web/wasm";
import { makeTokenizer } from "./wordpiece";

/**
 * Sentence embeddings with bge-small-en-v1.5 (MIT), 8-bit, run in plain
 * WebAssembly. No native add-on, so it behaves the same on a laptop and in a
 * Vercel function. The verses were embedded with this same file.
 */

export const DIMENSIONS = 384;

// The model was trained with this in front of short queries (not passages).
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

export type Embedder = (texts: string[]) => Promise<Float32Array[]>;

export async function loadEmbedder(dataDir: string, threads = 1): Promise<Embedder> {
  const ort = await import("onnxruntime-web/wasm");
  // next.config.ts packs these two files with the search function.
  const dist = join(/* turbopackIgnore: true */ process.cwd(), "node_modules/onnxruntime-web/dist");
  ort.env.wasm.numThreads = threads;
  ort.env.wasm.wasmPaths = pathToFileURL(dist).href + "/";
  const [model, vocab] = await Promise.all([
    readFile(join(dataDir, "bge-small-en-v1.5-int8.onnx")),
    readFile(join(dataDir, "vocab.txt"), "utf8"),
  ]);
  const session: InferenceSession = await ort.InferenceSession.create(model, {
    executionProviders: ["wasm"],
    graphOptimizationLevel: "all",
  });
  const tokenize = makeTokenizer(vocab);

  return async (texts) => {
    const ids = texts.map((t) => tokenize(t, 256));
    const width = Math.max(...ids.map((x) => x.length));
    const size = texts.length * width;
    const input = new BigInt64Array(size);
    const mask = new BigInt64Array(size);
    ids.forEach((row, r) =>
      row.forEach((id, c) => {
        input[r * width + c] = BigInt(id);
        mask[r * width + c] = 1n;
      }),
    );
    const dims = [texts.length, width];
    const out = await session.run({
      input_ids: new ort.Tensor("int64", input, dims),
      attention_mask: new ort.Tensor("int64", mask, dims),
      token_type_ids: new ort.Tensor("int64", new BigInt64Array(size), dims),
    });
    // bge uses the [CLS] position, normalised.
    const hidden = (out.last_hidden_state as Tensor).data as Float32Array;
    return texts.map((_, r) => {
      const v = hidden.slice(r * width * DIMENSIONS, r * width * DIMENSIONS + DIMENSIONS);
      let norm = 0;
      for (const x of v) norm += x * x;
      norm = Math.sqrt(norm);
      return v.map((x) => x / norm);
    });
  };
}

export const asQuery = (q: string) => QUERY_PREFIX + q;
