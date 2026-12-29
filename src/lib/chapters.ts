import { BOOKS } from "./data/books";

/** The 1,189 chapters counted through the whole Bible, from 0. */

/** The number of the first chapter of each book. */
export const FIRST_CHAPTER = BOOKS.map((_, i) => BOOKS.slice(0, i).reduce((sum, b) => sum + b.chapters, 0));
export const CHAPTERS = 1189;
/** The first chapter of Matthew. */
export const NEW_TESTAMENT = FIRST_CHAPTER[BOOKS.findIndex((b) => b.testament === "NT")];

const BOOK_OF = BOOKS.flatMap((b, i) => new Array<number>(b.chapters).fill(i));

export const bookOf = (chapter: number) => BOOK_OF[chapter];

export function chapterAt(chapter: number) {
  const book = BOOK_OF[chapter];
  return { book: BOOKS[book].name, chapter: chapter - FIRST_CHAPTER[book] + 1 };
}

export function chapterNumber(book: string, chapter: number) {
  return FIRST_CHAPTER[BOOKS.findIndex((b) => b.name === book)] + chapter - 1;
}
