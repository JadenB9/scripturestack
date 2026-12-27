import { loadChapter, resolveChapter } from "@/lib/bible";
import { badRequest, cachedJson } from "@/lib/http";
import { plainVerses } from "@/lib/scripture-text";
import { DEFAULT_TRANSLATION, parseTranslation, TRANSLATION_IDS } from "@/lib/translations";

/**
 * GET /api/read/[book]/[chapter]?translation=KJV&layout=1
 * The verses of a chapter as plain text. With layout=1 the answer also has the
 * paragraphs, poetry lines and footnotes the reading page is set from.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ book: string; chapter: string }> }
) {
  const { book: bookParam, chapter: chapterParam } = await params;
  const at = resolveChapter(bookParam, chapterParam);
  if (!at) return badRequest("unknown book or chapter", 404);

  const query = new URL(req.url).searchParams;
  const asked = query.get("translation");
  const translation = asked ? parseTranslation(asked) : DEFAULT_TRANSLATION;
  if (!translation) return badRequest(`unknown translation, use one of ${TRANSLATION_IDS.join(", ")}`);

  const chapter = await loadChapter(at.book, at.chapter, translation);
  return cachedJson({
    book: at.book,
    chapter: at.chapter,
    translation,
    verses: plainVerses(chapter).map((v) => ({ book: at.book, chapter: at.chapter, ...v })),
    ...(query.get("layout") ? { blocks: chapter.b, notes: chapter.n } : {}),
  });
}
