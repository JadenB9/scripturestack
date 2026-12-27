import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { loadChapter, loadVerses, resolveChapter } from "@/lib/bible";
import { BOOKS } from "@/lib/data/books";
import { VARIANTS } from "@/lib/data/manuscripts";

type Props = { params: Promise<{ book: string; chapter: string }> };

export const generateStaticParams = () =>
  BOOKS.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => ({ book: b.name, chapter: String(i + 1) })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const at = resolveChapter(p.book, p.chapter);
  if (!at) return { title: "Chapter not found" };
  const name = `${at.book === "Psalms" ? "Psalm" : at.book} ${at.chapter}`;
  const opening = (await loadVerses(at.book, at.chapter))
    .slice(0, 2)
    .map((v) => v.text)
    .join(" ");
  const description = opening.length > 155 ? `${opening.slice(0, 152).replace(/\s+\S*$/, "")}…` : opening;
  const url = `/read/${encodeURIComponent(at.book)}/${at.chapter}`;
  return { title: name, description, alternates: { canonical: url }, openGraph: { title: name, description, url } };
}

export default async function ReadPage({ params }: Props) {
  const p = await params;
  const at = resolveChapter(p.book, p.chapter);
  if (!at) notFound();
  const { meta, chapter } = at;
  const i = BOOKS.indexOf(meta);
  const before = BOOKS[i - 1];
  const after = BOOKS[i + 1];

  return (
    <Reader
      key={`${meta.name} ${chapter}`}
      meta={meta}
      chapter={chapter}
      text={await loadChapter(meta.name, chapter)}
      variants={VARIANTS.filter((v) => v.book === meta.name && v.chapter === chapter)}
      prev={
        chapter > 1
          ? { book: meta.name, chapter: chapter - 1 }
          : before
            ? { book: before.name, chapter: before.chapters }
            : null
      }
      next={
        chapter < meta.chapters
          ? { book: meta.name, chapter: chapter + 1 }
          : after
            ? { book: after.name, chapter: 1 }
            : null
      }
    />
  );
}
