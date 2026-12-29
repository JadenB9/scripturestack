import type { MetadataRoute } from "next";
import { BOOKS } from "@/lib/data/books";
import { PAGES } from "@/lib/places";
import { readHref } from "@/lib/reference";

const SITE = "https://scripturestack.j4den.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", ...PAGES.map((p) => p.href), "/timeline/list"];
  const chapters = BOOKS.flatMap((b) =>
    Array.from({ length: b.chapters }, (_, i) => readHref({ book: b.name, chapter: i + 1 })),
  );
  return [...new Set([...pages, ...chapters])].map((path) => ({ url: SITE + path }));
}
