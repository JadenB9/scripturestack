import { resolveChapter } from "@/lib/bible";
import { badRequest, cachedJson } from "@/lib/http";
import { strongest } from "@/lib/references";

/** GET /api/references/Isaiah?with=Matthew: the best supported links between two books, or from one to any. */
export async function GET(req: Request, { params }: { params: Promise<{ book: string }> }) {
  const book = resolveChapter((await params).book, 1);
  const asked = new URL(req.url).searchParams.get("with");
  const other = asked ? resolveChapter(asked, 1) : null;
  if (!book || (asked && !other)) return badRequest("unknown book", 404);
  return cachedJson({ pairs: await strongest(book.book, other?.book ?? null) });
}
