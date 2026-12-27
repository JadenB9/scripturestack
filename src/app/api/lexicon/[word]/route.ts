import { badRequest, cachedJson } from "@/lib/http";
import { lookupEnglish, lookupStrongs, occurrences, parseStrongs } from "@/lib/lexicon";

/**
 * GET /api/lexicon/G26   one entry by its Strong's number
 * GET /api/lexicon/love  the words most often translated "love"
 * GET /api/lexicon/G26?page=1  verses 61 to 120 that use the word
 */
export async function GET(req: Request, { params }: { params: Promise<{ word: string }> }) {
  let word: string;
  try {
    word = decodeURIComponent((await params).word);
  } catch {
    return badRequest("bad word");
  }
  const strongs = parseStrongs(word);
  const page = new URL(req.url).searchParams.get("page");
  if (page !== null) {
    if (!strongs || !/^\d{1,3}$/.test(page)) return badRequest("page needs a Strong's number and a number");
    return cachedJson(await occurrences(strongs, Number(page)));
  }

  const matches = strongs
    ? [await lookupStrongs(strongs)].filter((e) => e !== null)
    : await lookupEnglish(word);
  if (!matches.length) return badRequest("no entry for that word", 404);
  return cachedJson({ entry: matches[0], matches });
}
