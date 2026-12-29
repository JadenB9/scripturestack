import { bookOf, chapterAt, chapterNumber, FIRST_CHAPTER } from "@/lib/chapters";
import { BOOKS } from "@/lib/data/books";
import { THREADS } from "@/lib/data/threads";
import { parseReference, type Reference, refLabel } from "@/lib/reference";

/** What is chosen on the wall, and how the address of the page says so. */

export type VerseAt = Reference & { verse: number };
export type Pick =
  | { kind: "book"; book: number; other: number | null }
  | { kind: "chapter"; chapter: number }
  | { kind: "arc"; a: number; b: number }
  | { kind: "verse"; at: VerseAt }
  | { kind: "thread"; id: string; step: number };

const chapterIn = (q: URLSearchParams, book: string, chapter: string) => {
  const b = BOOKS.find((x) => x.name === q.get(book));
  const c = Number(q.get(chapter));
  return b && Number.isInteger(c) && c >= 1 && c <= b.chapters ? chapterNumber(b.name, c) : -1;
};

/** ?book=Isaiah, ?book=Isaiah&chapter=53, ?verse=Romans 8:28, ?thread=lamb&step=2 */
export function readPick(q: URLSearchParams): Pick | null {
  const at = parseReference(q.get("verse") ?? "");
  if (at?.verse) return { kind: "verse", at: at as VerseAt };
  const thread = THREADS.find((t) => t.id === q.get("thread"));
  if (thread) {
    const step = Number(q.get("step") ?? 1) - 1;
    return { kind: "thread", id: thread.id, step: thread.steps[step] ? step : 0 };
  }
  const book = BOOKS.findIndex((b) => b.name === q.get("book"));
  if (book < 0) return null;
  const chapter = chapterIn(q, "book", "chapter");
  const other = chapterIn(q, "with", "withChapter");
  if (chapter >= 0 && other >= 0 && other !== chapter) {
    return { kind: "arc", a: Math.min(chapter, other), b: Math.max(chapter, other) };
  }
  if (chapter >= 0) return { kind: "chapter", chapter };
  const withBook = BOOKS.findIndex((b) => b.name === q.get("with"));
  return { kind: "book", book, other: withBook < 0 || withBook === book ? null : withBook };
}

export function writePick(pick: Pick | null) {
  const q = new URLSearchParams();
  if (pick?.kind === "verse") q.set("verse", refLabel(pick.at).replace("–", "-"));
  if (pick?.kind === "thread") {
    q.set("thread", pick.id);
    if (pick.step) q.set("step", String(pick.step + 1));
  }
  if (pick?.kind === "book") {
    q.set("book", BOOKS[pick.book].name);
    if (pick.other !== null) q.set("with", BOOKS[pick.other].name);
  }
  if (pick?.kind === "chapter" || pick?.kind === "arc") {
    const a = chapterAt(pick.kind === "arc" ? pick.a : pick.chapter);
    q.set("book", a.book);
    q.set("chapter", String(a.chapter));
    if (pick.kind === "arc") {
      const b = chapterAt(pick.b);
      q.set("with", b.book);
      q.set("withChapter", String(b.chapter));
    }
  }
  return q;
}

/** The chapters something stands for: one, or all of a book. */
export function chaptersOf(pick: Pick): [from: number, to: number] {
  if (pick.kind === "book") return [FIRST_CHAPTER[pick.book], FIRST_CHAPTER[pick.book] + BOOKS[pick.book].chapters - 1];
  if (pick.kind === "chapter") return [pick.chapter, pick.chapter];
  if (pick.kind === "arc") return [pick.a, pick.b];
  if (pick.kind === "verse") {
    const c = chapterNumber(pick.at.book, pick.at.chapter);
    return [c, c];
  }
  const ends = steps(pick.id)[pick.step].map((r) => chapterNumber(r.book, r.chapter));
  return [Math.min(...ends), Math.max(...ends)];
}

/** Both passages of each step of a thread. */
export const steps = (id: string) =>
  THREADS.find((t) => t.id === id)!.steps.map((s) => [parseReference(s.from)!, parseReference(s.to)!] as [VerseAt, VerseAt]);

export const chapterLabel = (chapter: number) => refLabel(chapterAt(chapter));
export const homeBook = (pick: Pick | null) =>
  !pick ? null : pick.kind === "book" ? pick.book : pick.kind === "thread" ? null : bookOf(chaptersOf(pick)[0]);
