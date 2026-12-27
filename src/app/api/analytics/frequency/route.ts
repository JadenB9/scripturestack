import { versesOf } from "@/lib/bible";
import { getBook } from "@/lib/data/books";
import { ENGLISH_STOPWORDS } from "@/lib/data/doctrines";
import { badRequest, cachedJson } from "@/lib/http";
import { tokenize } from "@/lib/tokenize";

/**
 * GET /api/analytics/frequency?book=Psalms&from=1&to=30
 *
 * The 60 most used words of a book, or of some of its chapters, with up to
 * eight verses for each.
 */

type Sample = { chapter: number; verse: number; text: string };

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const asked = query.get("book")?.trim();
  if (!asked) return badRequest("book is required");
  const meta = getBook(asked);
  if (!meta) return badRequest("unknown book");

  // A chapter that isn't a number is ignored, one past the end is clamped.
  const bound = (name: string) => {
    const n = parseInt(query.get(name) ?? "", 10);
    return Number.isFinite(n) ? Math.min(meta.chapters, Math.max(1, n)) : null;
  };
  const from = bound("from");
  const to = bound("to");

  const rows = (await versesOf([meta.name])).filter(
    (r) => (from === null || r.chapter >= from) && (to === null || r.chapter <= to),
  );

  const words = new Map<string, { count: number; sample: Sample[] }>();
  let totalWords = 0;
  for (const { chapter, verse, text } of rows) {
    for (const word of tokenize(text, 3)) {
      totalWords++;
      if (ENGLISH_STOPWORDS.has(word)) continue;
      let w = words.get(word);
      if (!w) words.set(word, (w = { count: 0, sample: [] }));
      w.count++;
      const last = w.sample[w.sample.length - 1];
      if (w.sample.length < 8 && !(last?.chapter === chapter && last.verse === verse)) {
        w.sample.push({ chapter, verse, text });
      }
    }
  }

  return cachedJson({
    book: meta.name,
    from,
    to,
    totalWords,
    totalVerses: rows.length,
    words: [...words]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 60)
      .map(([word, w]) => ({ word, ...w })),
    notIndexed: false,
  });
}
