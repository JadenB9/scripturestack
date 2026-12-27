import { BOOK_CODES } from "../../scripts/book-codes.mjs";
import { getBookIndex } from "./data/books";

/** "John" -> "JHN", the three-letter code the data files are named by. */
export function bookCode(book: string): string {
  return BOOK_CODES[getBookIndex(book)];
}
