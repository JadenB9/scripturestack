import type { Arcs } from "@/lib/wall";
import type { Drawn, Piece } from "./arcs.worker";
import { drawArcs, type Look } from "./draw";

/**
 * Hands out the drawing of the wall, one piece at a time: to the worker, or on
 * the page itself in a browser that can't draw in one. A newer order for the
 * same place takes the place of an older one that is still waiting.
 */
export class Painter {
  private worker: Worker | null = null;
  private waiting = new Map<string, { piece: Piece; done: (p: ImageBitmap | null) => void }>();
  private busy: { piece: Piece; done: (p: ImageBitmap | null) => void } | null = null;
  private next = 0;

  constructor(
    private arcs: Arcs,
    file: ArrayBuffer,
  ) {
    if (typeof OffscreenCanvas === "undefined" || typeof Worker === "undefined") return;
    try {
      this.worker = new Worker(new URL("./arcs.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = ({ data }: MessageEvent<Drawn>) => this.finish(data.picture);
      this.worker.onerror = () => {
        // It could not start: go on without it.
        this.worker?.terminate();
        this.worker = null;
        if (this.busy) this.drawHere(this.busy.piece);
      };
      this.worker.postMessage({ file });
    } catch {
      this.worker = null;
    }
  }

  paint(place: string, x: number, width: number, scale: number, look: Look): Promise<ImageBitmap | null> {
    return new Promise((done) => {
      this.waiting.get(place)?.done(null);
      this.waiting.delete(place);
      this.waiting.set(place, { piece: { id: this.next++, x, width, scale, look }, done });
      this.start();
    });
  }

  forget(place: string) {
    this.waiting.get(place)?.done(null);
    this.waiting.delete(place);
  }

  close() {
    this.worker?.terminate();
    this.worker = null;
    for (const { done } of this.waiting.values()) done(null);
    this.waiting.clear();
    this.busy?.done(null);
    this.busy = null;
  }

  private finish(picture: ImageBitmap | null) {
    this.busy?.done(picture);
    this.busy = null;
    this.start();
  }

  private start() {
    if (this.busy) return;
    const first = this.waiting.entries().next().value;
    if (!first) return;
    const [place, { piece, done }] = first;
    this.waiting.delete(place);
    this.busy = { piece, done };
    if (this.worker) this.worker.postMessage(piece);
    else setTimeout(() => this.drawHere(piece));
  }

  private async drawHere({ x, width, scale, look }: Piece) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(look.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return this.finish(null);
    ctx.scale(scale, scale);
    drawArcs(ctx, this.arcs, look, x, width);
    this.finish(await createImageBitmap(canvas));
  }
}
