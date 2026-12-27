import { loadVerses } from "@/lib/bible";
import { WALKTHROUGH } from "@/lib/data/walkthrough";
import { badRequest, cachedJson } from "@/lib/http";

/**
 * GET /api/walkthrough/[stopId]
 * One stop of the walkthrough and the verses it points to.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ stopId: string }> }) {
  const { stopId } = await params;
  const stop = WALKTHROUGH.find((s) => s.id === stopId);
  if (!stop) return badRequest("unknown stop", 404);

  const { book, chapter, verseStart, verseEnd } = stop.passage;
  const verses = await loadVerses(book, chapter);
  const from = verseStart ?? 1;
  const to = verseEnd ?? (verseStart ? from + 4 : 10);
  return cachedJson({
    stop,
    verses: verses
      .filter((v) => v.verse >= from && v.verse <= to)
      .map((v) => ({ book, chapter, ...v })),
  });
}
