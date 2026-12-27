import { readData, resolveChapter } from "@/lib/bible";
import { bookCode } from "@/lib/book-codes";
import { badRequest, cachedJson } from "@/lib/http";
import { type CrossReference, referencesOf } from "@/lib/references";

type StoredWord = [original: string, transliteration: string, grammar: number, strongs: string, english: string];
type StoredWords = { grammar: string[]; chapters: Array<Record<string, StoredWord[]>> };

export type VerseWord = {
  original: string;
  transliteration: string;
  grammar: string;
  strongs: string;
  english: string;
};
export type VerseStudy = { words: VerseWord[]; references: CrossReference[] };

/** GET /api/verse/John/3/16: the Hebrew or Greek words and the cross-references. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ book: string; chapter: string; verse: string }> },
) {
  const p = await params;
  const at = resolveChapter(p.book, p.chapter);
  if (!at || !/^\d{1,3}$/.test(p.verse)) return badRequest("unknown verse", 404);
  const verse = String(Number(p.verse));

  const [stored, references] = await Promise.all([
    readData<StoredWords>(`words/${bookCode(at.book)}.json`),
    referencesOf(at.book, at.chapter, Number(verse)),
  ]);
  const words: VerseWord[] = (stored.chapters[at.chapter - 1]?.[verse] ?? []).map(
    ([original, transliteration, grammar, strongs, english]) => ({
      original,
      transliteration,
      grammar: stored.grammar[grammar],
      strongs,
      english,
    }),
  );
  return cachedJson({ words, references } satisfies VerseStudy);
}
