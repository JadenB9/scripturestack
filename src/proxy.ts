import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { comesFrom } from "@/lib/search-engine";
import { claimedSearchEngine, headOf, visitor } from "@/lib/visitors";

const HOME = "scripturestack.j4den.com";
// What the preview of a link asks for after the page: its picture.
const PICTURE = /\/opengraph-image/;

// Made by scripts/site-key.mjs in the repo of j4den.com: 32 random bytes, of which this is the SHA-256.
// It can be read by everybody, because nobody gets from it to the key.
const KEY_HASH = "31bc5d84397742a99b709a6ba449dce59992451d7520056e3f37d3eaa8bcfd90";
const isOurs = (key: string | null) => !!key && createHash("sha256").update(key).digest("hex") === KEY_HASH;

const turnedAway = () =>
  new Response(
    "This site is for people, not for programs that read websites.\n" +
      "If you are a person and see this, please write to jaden@j4den.com and say which browser you use.\n",
    { status: 403, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );

export async function proxy(request: NextRequest): Promise<Response> {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  // The address Vercel gives the project is no way around the front door
  if (host === "scripturestack.vercel.app") return NextResponse.redirect(`https://${HOME}${pathname}${search}`, 308);
  // On your own machine everybody may, and the key of our own checks opens everything
  if (host !== HOME && !host.endsWith(".vercel.app")) return NextResponse.next();
  if (isOurs(request.headers.get("x-site-key"))) return NextResponse.next();

  const theirs = claimedSearchEngine(request.headers.get("user-agent") ?? "");
  const ip = request.headers.get("x-real-ip") ?? "";
  const who = visitor(request.headers, !!theirs && !!ip && (await comesFrom(ip, theirs)));
  if (who === "program") return turnedAway();
  if (who !== "preview" || PICTURE.test(pathname)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return turnedAway();

  // The page as a browser gets it, and of that only the head
  const page = await fetch(request.nextUrl, {
    headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0.0.0", "sec-fetch-mode": "navigate", "accept-language": "en", accept: "text/html" },
    redirect: "manual",
  });
  if (!page.headers.get("content-type")?.includes("text/html")) return turnedAway();
  return new Response(headOf(await page.text()), {
    status: page.status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export const config = {
  // Not for the scripts and pictures pages are made of, which would only cost time, and not for what
  // phones and search engines fetch with programs of their own.
  matcher: ["/((?!_next/static|_next/image|references/|timeline/[sl]/|timeline/all\\.webp|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|.*icon[\\w-]*(?:\\.\\w+)?$).*)"],
};
