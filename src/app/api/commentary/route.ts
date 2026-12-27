import { readData, resolveChapter } from "@/lib/bible";
import { bookCode } from "@/lib/book-codes";
import { COMMENTARIES, covers, type CommentaryEntry } from "@/lib/commentary";
import { badRequest, cachedJson } from "@/lib/http";

type StoredNote = [from: number, to: number, paragraphs: string[]];

/** GET /api/commentary?book=John&chapter=3 */
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const at = resolveChapter(query.get("book") ?? "", query.get("chapter") ?? "");
  if (!at) return badRequest("book and chapter required");

  const entries: CommentaryEntry[] = [];
  for (const c of COMMENTARIES) {
    if (!covers(c.id, at.book)) continue;
    const book = await readData<StoredNote[][]>(`commentary/${c.id}/${bookCode(at.book)}.json`);
    const notes = book[at.chapter - 1] ?? [];
    entries.push({ ...c, notes: notes.map(([from, to, paragraphs]) => ({ from, to, paragraphs })) });
  }
  return cachedJson({ book: at.book, chapter: at.chapter, entries });
}
