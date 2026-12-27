import { NextResponse } from "next/server";
import { loadVerses } from "@/lib/bible";

/**
 * GET /api/health
 * The site has no outside services, so the only thing to check is that the
 * data files were packed with the functions.
 */
export async function GET() {
  try {
    const verses = await loadVerses("John", 3);
    if (verses.length !== 36) throw new Error(`John 3 has ${verses.length} verses`);
    return NextResponse.json({ status: "ok" });
  } catch (err) {
    console.error("health check failed", err);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
