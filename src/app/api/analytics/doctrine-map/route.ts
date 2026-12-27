import { versesOf } from "@/lib/bible";
import { BOOKS } from "@/lib/data/books";
import { DOCTRINES } from "@/lib/data/doctrines";
import { cachedJson } from "@/lib/http";
import { tokenize } from "@/lib/tokenize";

/**
 * GET /api/analytics/doctrine-map
 *
 * Twelve subjects against the 27 New Testament books: how many of a subject's
 * keywords each book uses per thousand words, with up to twelve verses.
 */

type Sample = { chapter: number; verse: number; text: string; matchedKeyword: string };

const NT = BOOKS.filter((b) => b.testament === "NT").map((b) => b.name);
const KEYWORDS = new Map(DOCTRINES.flatMap((d) => d.keywords.map((k) => [k.toLowerCase(), d.id] as const)));

export async function GET() {
  const books = new Map(
    NT.map((name) => [name, { words: 0, subjects: new Map<string, { count: number; sample: Sample[] }>() }]),
  );
  for (const { book, chapter, verse, text } of await versesOf(NT)) {
    const b = books.get(book)!;
    const tokens = tokenize(text, 2);
    b.words += tokens.length;
    const seen = new Set<string>();
    for (const word of tokens) {
      const id = KEYWORDS.get(word);
      if (!id) continue;
      let s = b.subjects.get(id);
      if (!s) b.subjects.set(id, (s = { count: 0, sample: [] }));
      s.count++;
      if (!seen.has(id) && s.sample.length < 12) s.sample.push({ chapter, verse, text, matchedKeyword: word });
      seen.add(id);
    }
  }

  return cachedJson({
    books: NT,
    doctrines: DOCTRINES.map(({ id, label }) => ({ id, label })),
    rows: NT.map((name) => {
      const b = books.get(name)!;
      return {
        book: name,
        totalWords: b.words,
        cells: DOCTRINES.map((d) => {
          const s = b.subjects.get(d.id);
          const rawCount = s?.count ?? 0;
          return {
            doctrineId: d.id,
            rawCount,
            perThousand: (rawCount / (b.words || 1)) * 1000,
            sample: s?.sample ?? [],
          };
        }),
      };
    }),
  });
}
