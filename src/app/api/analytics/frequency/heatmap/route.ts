import { versesOf } from "@/lib/bible";
import { BOOKS } from "@/lib/data/books";
import { ENGLISH_STOPWORDS } from "@/lib/data/doctrines";
import { cachedJson } from "@/lib/http";
import { tokenize } from "@/lib/tokenize";

/**
 * GET /api/analytics/frequency/heatmap?words=faith,grace&testament=OT|NT|ALL
 *
 * How often each word (up to 20) is used in each book, per thousand words.
 */
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const testament = (query.get("testament") ?? "ALL").toUpperCase();
  const words = (query.get("words") ?? "")
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w && w.length <= 40 && !ENGLISH_STOPWORDS.has(w))
    .slice(0, 20);
  if (!words.length) return cachedJson({ rows: [], books: [] });

  const books = BOOKS.filter((b) => (testament !== "OT" && testament !== "NT" ? true : b.testament === testament)).map(
    (b) => b.name,
  );
  const totals = new Map<string, number>();
  const counts = new Map<string, number>();
  const wanted = new Set(words);
  for (const { book, text } of await versesOf(books)) {
    const tokens = tokenize(text, 3);
    totals.set(book, (totals.get(book) ?? 0) + tokens.length);
    for (const t of tokens) {
      if (wanted.has(t)) counts.set(`${t}|${book}`, (counts.get(`${t}|${book}`) ?? 0) + 1);
    }
  }

  return cachedJson({
    books,
    rows: words.map((word) => ({
      word,
      cells: books.map((book) => {
        const count = counts.get(`${word}|${book}`) ?? 0;
        return { book, count, perThousand: (count / (totals.get(book) || 1)) * 1000 };
      }),
    })),
  });
}
