import { type Arcs, readArcs } from "@/lib/wall";
import { drawArcs, type Look } from "./draw";

/** Draws pieces of the wall away from the page, so that scrolling stays smooth. */

export type Piece = { id: number; x: number; width: number; scale: number; look: Look };
export type Drawn = { id: number; picture: ImageBitmap };

let arcs: Arcs | undefined;

self.onmessage = ({ data }: MessageEvent<{ file: ArrayBuffer } | Piece>) => {
  if ("file" in data) {
    arcs = readArcs(data.file);
    return;
  }
  const { id, x, width, scale, look } = data;
  const canvas = new OffscreenCanvas(Math.ceil(width * scale), Math.ceil(look.height * scale));
  // This keeps the drawing on this thread. The graphics card would be faster at
  // it, but the whole page would stand still for as long as it takes.
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!arcs || !ctx) return;
  ctx.scale(scale, scale);
  drawArcs(ctx, arcs, look, x, width);
  const picture = canvas.transferToImageBitmap();
  (self as unknown as Worker).postMessage({ id, picture } satisfies Drawn, [picture]);
};
