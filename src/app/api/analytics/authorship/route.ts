import { NextResponse } from "next/server";
import { AUTHORS, RADAR_AXES } from "@/lib/data/authors";
import profiles from "@/lib/data/author-words.json";
import { badRequest } from "@/lib/http";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { frequencies, likeness, measure, zScores, type Metrics } from "@/lib/style";

/**
 * POST /api/analytics/authorship
 * Body: { text: string }, 20 to 20,000 characters.
 *
 * Counts the passage the way scripts/build-style.ts counted the seven writers
 * and ranks them by how alike the profiles are. The text is not kept.
 */

// The textarea on the page has the same limit.
const MAX_CHARS = 20_000;

export async function POST(req: Request) {
  const rl = rateLimit(`authorship:${clientKey(req)}`, 30, 60_000);
  if (!rl.ok) return tooManyRequests(rl);
  if (Number(req.headers.get("content-length")) > MAX_CHARS * 6) return badRequest("text is too long", 413);

  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (text.length < 20) return badRequest("text is required (at least 20 characters)");
  if (text.length > MAX_CHARS) return badRequest("text is too long (max 20,000 characters)");

  const rawMetrics = measure(text);
  // 1 is the highest of the seven writers on that measure.
  const normalizedMetrics = Object.fromEntries(
    RADAR_AXES.map(({ key }) => [
      key,
      Math.min(1, rawMetrics[key] / Math.max(...AUTHORS.map((a) => a.metrics[key]))),
    ])
  ) as Metrics;

  const mine = zScores(frequencies(text, profiles.words), profiles.mean, profiles.spread);
  const ranked = AUTHORS.map(({ id, name, signature }) => ({
    id,
    name,
    signature,
    similarity: likeness(mine, profiles.authors[id as keyof typeof profiles.authors]),
  })).sort((a, b) => b.similarity - a.similarity);

  return NextResponse.json(
    { rawMetrics, normalizedMetrics, ranked, topMatch: ranked[0] },
    { headers: { "Cache-Control": "no-store" } }
  );
}
