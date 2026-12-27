import { loadVerses, readData, resolveChapter } from "@/lib/bible";
import { bookCode } from "@/lib/book-codes";
import { BOOKS } from "@/lib/data/books";
import { badRequest, cachedJson } from "@/lib/http";

type StoredWord = [original: string, transliteration: string, grammar: number, strongs: string, english: string];
type StoredWords = { grammar: string[]; chapters: Array<Record<string, StoredWord[]>> };
type StoredRef = [book: number, chapter: number, verse: number, toChapter: number, toVerse: number, votes: number];

export type VerseWord = { original: string; transliteration: string; grammar: string; strongs: string; english: string };
export type CrossReference = {
  book: string;
  chapter: number;
  verse: number;
  label: string;
  text: string;
  votes: number;
};
export type VerseStudy = { words: VerseWord[]; references: CrossReference[] };

function label([b, c, v, toC, toV]: StoredRef) {
  const start = `${BOOKS[b].name} ${c}:${v}`;
  if (!toC || (toC === c && toV === v)) return start;
  return `${start}-${toC === c ? toV : `${toC}:${toV}`}`;
}

/** GET /api/verse/John/3/16: the Hebrew or Greek words and the cross-references. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ book: string; chapter: string; verse: string }> }
) {
  const p = await params;
  const at = resolveChapter(p.book, p.chapter);
  if (!at || !/^\d{1,3}$/.test(p.verse)) return badRequest("unknown verse", 404);
  const verse = String(Number(p.verse));

  const code = bookCode(at.book);
  const [stored, refs] = await Promise.all([
    readData<StoredWords>(`words/${code}.json`),
    readData<Array<Record<string, StoredRef[]>>>(`xrefs/${code}.json`),
  ]);
  const words: VerseWord[] = (stored.chapters[at.chapter - 1]?.[verse] ?? []).map(
    ([original, transliteration, grammar, strongs, english]) => ({
      original,
      transliteration,
      grammar: stored.grammar[grammar],
      strongs,
      english,
    })
  );
  const references = await Promise.all(
    (refs[at.chapter - 1]?.[verse] ?? []).slice(0, 8).map(async (r): Promise<CrossReference> => {
      const book = BOOKS[r[0]].name;
      const text = (await loadVerses(book, r[1])).find((v) => v.verse === r[2])?.text ?? "";
      return { book, chapter: r[1], verse: r[2], label: label(r), text, votes: r[5] };
    })
  );
  return cachedJson({ words, references } satisfies VerseStudy);
}
