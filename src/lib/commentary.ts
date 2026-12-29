/** Three old commentaries, in full, from the files in data/commentary. */

export const COMMENTARIES = [
  {
    id: "henry",
    author: "Matthew Henry",
    work: "Concise Commentary on the Whole Bible",
    year: "shortened from his commentary of the early 1700s",
    source: "https://ccel.org/ccel/henry/mhcc",
  },
  {
    id: "jfb",
    author: "Jamieson, Fausset and Brown",
    work: "Commentary Critical and Explanatory on the Whole Bible",
    year: "1871",
    source: "https://ccel.org/ccel/jamieson/jfb",
  },
  {
    id: "spurgeon",
    author: "C. H. Spurgeon",
    work: "The Treasury of David",
    year: "1869 to 1885",
    source: "https://archive.spurgeon.org/treasury/treasury.php",
  },
] as const;

export type CommentaryId = (typeof COMMENTARIES)[number]["id"];
export type CommentaryNote = { from: number; to: number; paragraphs: string[] };
export type CommentaryEntry = (typeof COMMENTARIES)[number] & { notes: CommentaryNote[] };

/** Spurgeon wrote on the Psalms only. */
export const covers = (id: CommentaryId, book: string) => id !== "spurgeon" || book === "Psalms";
