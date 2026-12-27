import { NextResponse } from "next/server";

/**
 * Answers that only change when the site is redeployed. Vercel's CDN keeps them
 * for a year (and drops them on a new deploy), so most requests never start a
 * function.
 */
export const CACHED = {
  "Cache-Control": "public, max-age=3600, s-maxage=31536000, stale-while-revalidate=86400",
};

export const cachedJson = (body: unknown) => NextResponse.json(body, { headers: CACHED });

export const badRequest = (error: string, status = 400) => NextResponse.json({ error }, { status });
