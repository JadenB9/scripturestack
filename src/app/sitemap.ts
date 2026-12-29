import type { MetadataRoute } from "next";
import { BOOKS } from "@/lib/data/books";
import { PLACES_AND_TIMES, READING, STUDY } from "@/lib/places";
import { readHref } from "@/lib/reference";

const SITE = "https://scripturestack.j4den.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", ...[...READING, ...PLACES_AND_TIMES, ...STUDY].map((p) => p.href), "/timeline/list", "/sources"];
  const chapters = BOOKS.flatMap((b) =>
    Array.from({ length: b.chapters }, (_, i) => readHref({ book: b.name, chapter: i + 1 })),
  );
  return [...new Set([...pages, ...chapters])].map((path) => ({ url: SITE + path }));
}
