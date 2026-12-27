import { allVerses, readData } from "@/lib/bible";
import { BOOKS } from "@/lib/data/books";
import { cachedJson } from "@/lib/http";

/**
 * GET /api/analytics/verse-map?limit=500
 *
 * Where passages of the Bible sit when like is placed near like (made by
 * scripts/build-passage-map.ts). A limit picks passages evenly from the whole Bible.
 * With `compact=1` each point is [book number, chapter, from, to, title, x, y],
 * with x and y from -1000 to 1000.
 */

type StoredPassage = [book: number, chapter: number, from: number, to: number, title: string];
export type MapPoint = [...StoredPassage, x: number, y: number];

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const [passages, places] = await Promise.all([
    readData<StoredPassage[]>("search/passages.json"),
    readData<Array<[number, number]>>("search/map.json"),
  ]);
  if (query.get("compact") === "1") {
    return cachedJson({ points: passages.map((p, i): MapPoint => [...p, ...places[i]]) });
  }

  const limit = Math.min(Math.max(Math.floor(Number(query.get("limit"))) || 500, 50), passages.length);
  const first = new Map((await allVerses()).map((v) => [`${v.book}|${v.chapter}|${v.verse}`, v]));
  const points = Array.from({ length: limit }, (_, n) => Math.floor((n * passages.length) / limit)).map((i) => {
    const [b, chapter, verse, to, title] = passages[i];
    const at = first.get(`${BOOKS[b].name}|${chapter}|${verse}`);
    return {
      id: at?.id ?? -1,
      book: BOOKS[b].name,
      chapter,
      verse,
      to,
      title,
      text: at?.text ?? "",
      x: places[i][0] / 1000,
      y: places[i][1] / 1000,
    };
  });
  return cachedJson({ points, notIndexed: false });
}
