import { NextResponse } from "next/server";
import { badRequest, cachedJson } from "@/lib/http";
import { clientKey, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { search } from "@/lib/search";

/**
 * GET  /api/search?q=...&limit=20&diversify=0
 * POST /api/search { query, limit?, diversify? }
 *
 * Both give { query, queryTerms, mode, results, passages }. The site uses GET,
 * because the CDN can answer a question that was asked before.
 */

export const maxDuration = 30;

const MAX_BODY_BYTES = 8 * 1024;
const MAX_QUERY = 2000;

const clampLimit = (n: unknown) => Math.min(Math.max(Math.floor(Number(n)) || 20, 1), 50);

async function answer(query: string, limit: number, diversify: boolean) {
  const found = await search(query, limit, diversify);
  const queryTerms = query
    .toLowerCase()
    .replace(/[^a-z\s'-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
  return { query, queryTerms, ...found };
}

function limited(req: Request) {
  const rl = rateLimit(`search:${clientKey(req)}`, 30, 60_000);
  return rl.ok ? null : tooManyRequests(rl);
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const query = (params.get("q") ?? "").trim().replace(/\s+/g, " ");
  if (!query) return badRequest("q is required");
  if (query.length > MAX_QUERY) return badRequest("query is too long (max 2000 characters)");
  const stop = limited(req);
  if (stop) return stop;

  const body = await answer(query, clampLimit(params.get("limit")), params.get("diversify") !== "0");
  // A words-only answer is a stand-in: don't let the CDN keep it.
  return body.mode === "meaning"
    ? cachedJson(body)
    : NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const stop = limited(req);
  if (stop) return stop;
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return badRequest("request body is too large", 413);

  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return badRequest("expected a JSON object");
  const { query: raw, limit, diversify } = body as Record<string, unknown>;
  const query = typeof raw === "string" ? raw.trim() : "";
  if (!query) return badRequest("query is required");
  if (query.length > MAX_QUERY) return badRequest("query is too long (max 2000 characters)");

  return NextResponse.json(await answer(query, clampLimit(limit), diversify !== false), {
    headers: { "Cache-Control": "no-store" },
  });
}
