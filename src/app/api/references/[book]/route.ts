import { resolveChapter } from "@/lib/bible";
import { badRequest, cachedJson } from "@/lib/http";
import { type Place, strongest, verseLinks } from "@/lib/references";

/**
 * GET /api/references/Isaiah?with=Matthew
 * GET /api/references/Isaiah?chapter=53&with=Acts&withChapter=8
 * GET /api/references/Isaiah?chapter=53&verse=5
 *
 * The best supported links between two books or chapters, or from one to any
 * other, with the words of both verses. Or everything one verse points to.
 */
export async function GET(req: Request, { params }: { params: Promise<{ book: string }> }) {
  const query = new URL(req.url).searchParams;
  const place = (book: string, chapter: string | null): Place | null => {
    const at = resolveChapter(book, chapter ?? 1);
    return at && { book: at.book, chapter: chapter ? at.chapter : undefined };
  };
  const from = place((await params).book, query.get("chapter"));
  const asked = query.get("with");
  const to = asked ? place(asked, query.get("withChapter")) : null;
  if (!from || (asked && !to)) return badRequest("unknown book or chapter", 404);
  const verse = query.get("verse");
  if (verse) {
    const links = /^\d{1,3}$/.test(verse) ? await verseLinks(from.book, from.chapter ?? 1, Number(verse)) : null;
    return links ? cachedJson(links) : badRequest("unknown verse", 404);
  }
  return cachedJson({ pairs: await strongest(from, to) });
}
