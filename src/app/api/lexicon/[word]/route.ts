import { badRequest, cachedJson } from "@/lib/http";
import { lookupEnglish, lookupStrongs, parseStrongs } from "@/lib/lexicon";

/**
 * GET /api/lexicon/G26   one entry by its Strong's number
 * GET /api/lexicon/love  the words most often translated "love"
 */
export async function GET(_req: Request, { params }: { params: Promise<{ word: string }> }) {
  let word: string;
  try {
    word = decodeURIComponent((await params).word);
  } catch {
    return badRequest("bad word");
  }
  const matches = parseStrongs(word)
    ? [await lookupStrongs(word)].filter((e) => e !== null)
    : await lookupEnglish(word);
  if (!matches.length) return badRequest("no entry for that word", 404);
  return cachedJson({ entry: matches[0], matches });
}
