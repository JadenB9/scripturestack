/** The shape of data/text/<ID>/<BOOK>.json. scripts/build-text.mjs writes it. */

export type Styled = [style: string, text: string];
export type NoteRef = ["f", number];
export type Inline = number | string | Styled | NoteRef;
/** [kind, ...inline]; "+" after the kind is a blank line above. */
export type Block = [kind: string, ...inline: Inline[]];
export type Chapter = { b: Block[]; n: Array<[verse: number, text: string]> };

export type PlainVerse = { verse: number; text: string };

export const isHeading = (kind: string) => /^[HhMxd]/.test(kind);

export function isNoteRef(item: Inline): item is NoteRef {
  return Array.isArray(item) && item[0] === "f";
}

/** The verses of a chapter as plain sentences: no titles, headings or notes. */
export function plainVerses(chapter: Chapter): PlainVerse[] {
  const out: PlainVerse[] = [];
  for (const [kind, ...items] of chapter.b) {
    if (isHeading(kind)) continue;
    let fresh = true;
    for (const item of items) {
      if (typeof item === "number") {
        out.push({ verse: item, text: "" });
        fresh = false;
        continue;
      }
      if (isNoteRef(item)) continue;
      const v = out[out.length - 1];
      if (!v) continue;
      const t = typeof item === "string" ? item : item[1];
      // A verse that runs on to another line picks up a space at the join.
      v.text += (fresh && v.text && !/[\s\u2014]$/.test(v.text) ? " " : "") + t;
      fresh = false;
    }
  }
  for (const v of out) v.text = v.text.replace(/\s+/g, " ").trim();
  return out;
}
