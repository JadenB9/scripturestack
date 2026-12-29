import { BOOKS } from "./data/books";

export type Reference = { book: string; chapter: number; verse?: number; end?: number };

export const readHref = ({ book, chapter, verse }: Reference) =>
  `/read/${encodeURIComponent(book)}/${chapter}${verse ? `#v${verse}` : ""}`;

export const refLabel = ({ book, chapter, verse, end }: Reference) =>
  `${book === "Psalms" ? "Psalm" : book} ${chapter}${verse ? `:${verse}` : ""}${verse && end && end > verse ? `–${end}` : ""}`;

const ROMAN: Record<string, string> = { i: "1", ii: "2", iii: "3" };
const EXTRA: Record<string, string> = {
  ps: "Psalms",
  psalm: "Psalms",
  pss: "Psalms",
  sos: "Song of Solomon",
  "song of songs": "Song of Solomon",
  canticles: "Song of Solomon",
  jn: "John",
  jhn: "John",
  mt: "Matthew",
  mk: "Mark",
  lk: "Luke",
  rm: "Romans",
  dt: "Deuteronomy",
  jas: "James",
  jms: "James",
  phil: "Philippians",
  php: "Philippians",
  phlm: "Philemon",
  ezek: "Ezekiel",
  obad: "Obadiah",
  "1 jn": "1 John",
  "2 jn": "2 John",
  "3 jn": "3 John",
  jdg: "Judges",
  judg: "Judges",
  jude: "Jude",
  "1 thess": "1 Thessalonians",
  "2 thess": "2 Thessalonians",
  hab: "Habakkuk",
  apocalypse: "Revelation",
};

function findBook(typed: string) {
  let name = typed.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
  name = name.replace(/^(i{1,3})\s+/, (_, r) => `${ROMAN[r]} `).replace(/^([123])(?=[a-z])/, "$1 ");
  if (!name) return undefined;
  const tight = name.replace(/ /g, "");
  return (
    BOOKS.find((b) => b.name.toLowerCase() === name || b.abbr.toLowerCase() === tight) ??
    BOOKS.find((b) => b.name === EXTRA[name]) ??
    BOOKS.find((b) => b.name.toLowerCase().startsWith(name))
  );
}

/** "john 3", "john 3 16", "1 cor 13:4", "gen 1", "Ps 23:1-3", "jude 5" */
export function parseReference(text: string): Reference | null {
  const m = /^\s*((?:[123]|i{1,3})?\s*[a-z][a-z. ]*?)\s*(\d+)(?:(?:\s*[:.v]\s*|\s+)(\d+))?(?:\s*[-–]\s*(\d+))?\s*$/i.exec(text);
  const book = m && findBook(m[1]);
  if (!m || !book) return null;
  let chapter = Number(m[2]);
  let verse = m[3] ? Number(m[3]) : undefined;
  if (book.chapters === 1 && !verse && chapter > 1) {
    verse = chapter;
    chapter = 1;
  }
  if (m[4] && !verse) return null;
  if (chapter < 1 || chapter > book.chapters) return null;
  return { book: book.name, chapter, ...(verse ? { verse } : {}), ...(m[4] ? { end: Number(m[4]) } : {}) };
}
