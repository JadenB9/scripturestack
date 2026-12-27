import { loadVerses, resolveChapter } from "@/lib/bible";
import { ogCard, OG_SIZE } from "@/lib/og";
import { refLabel } from "@/lib/reference";

// A link to one verse shows its chapter's card: the server never sees the #v16.
export const alt = "A chapter of the Bible on ScriptureStack";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ book: string; chapter: string }> }) {
  const p = await params;
  const at = resolveChapter(p.book, p.chapter);
  if (!at) return new Response("Not found", { status: 404 });
  let text = (await loadVerses(at.book, at.chapter)).find((v) => v.text)?.text ?? "";
  if (text.length > 190) text = `${text.slice(0, 186).replace(/[\s,;:.]+\S*$/, "")}…`;
  return ogCard({ title: refLabel({ book: at.book, chapter: at.chapter }), text, note: "Berean Standard Bible" });
}
