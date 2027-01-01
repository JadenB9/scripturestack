/**
 * Every page of the site in its folder. The menu, the "Go to" box, the home
 * page and the sitemap all read this list, in this order. The larger pages come
 * first in each folder.
 */

export type PageIconName =
  | "books"
  | "compare"
  | "notes"
  | "timeline"
  | "atlas"
  | "walkthrough"
  | "calendar"
  | "references"
  | "meaning"
  | "prophecy"
  | "manuscripts"
  | "sources"
  | "counts"
  | "styles"
  | "profiles";

export type SitePage = {
  label: string;
  href: string;
  about: string;
  keywords: string;
  icon: PageIconName;
  /** Too large to load before anyone asks for it */
  large?: boolean;
};
export type SiteGroup = { id: string; label: string; pages: SitePage[] };

export const GROUPS: SiteGroup[] = [
  {
    id: "read",
    label: "Read",
    pages: [
      {
        label: "Books",
        href: "/books",
        about: "All 66 books, by testament and kind",
        keywords: "library canon chapters contents",
        icon: "books",
      },
      {
        label: "Compare",
        href: "/compare",
        about: "Translations side by side, with the differences marked",
        keywords: "translations versions bsb berean kjv king james asv web ylt young parallel",
        icon: "compare",
      },
      {
        label: "Notes",
        href: "/annotations",
        about: "Your highlights and notes, kept in this browser",
        keywords: "annotations highlights tags export",
        icon: "notes",
      },
    ],
  },
  {
    id: "places",
    label: "Places and times",
    pages: [
      {
        label: "Timeline",
        href: "/timeline",
        about: "The Bible and the world, year by year",
        keywords: "epochs eras history covenants dates chart kings empires world events",
        icon: "timeline",
        large: true,
      },
      {
        label: "Atlas",
        href: "/atlas",
        about: "Places and journeys",
        keywords: "map locations geography journeys paul",
        icon: "atlas",
      },
      {
        label: "Walkthrough",
        href: "/walkthrough",
        about: "64 events in the order they happened, on a map",
        keywords: "tour chronological order map play",
        icon: "walkthrough",
      },
      {
        label: "Hebrew calendar",
        href: "/calendar",
        about: "Feasts and fasts, with this year's dates",
        keywords: "feasts festivals passover hanukkah",
        icon: "calendar",
      },
    ],
  },
  {
    id: "study",
    label: "Study",
    pages: [
      {
        label: "Cross-references",
        href: "/graph",
        about: "How 1,189 chapters point to each other",
        keywords: "graph cross references network links arcs threads lamb shepherd",
        icon: "references",
      },
      {
        label: "Search by meaning",
        href: "/analytics/semantic",
        about: "Ask in your own words",
        keywords: "semantic search find topic map",
        icon: "meaning",
      },
      {
        label: "Prophecy",
        href: "/prophecy",
        about: "Prophecies and where they are taken up",
        keywords: "prophecy fulfillment messianic",
        icon: "prophecy",
      },
      {
        label: "Manuscripts",
        href: "/manuscripts",
        about: "Five witnesses, and seven places they differ",
        keywords: "variants sinaiticus vaticanus dead sea scrolls textual",
        icon: "manuscripts",
      },
      {
        label: "Sources",
        href: "/sources",
        about: "Where the texts, maps and data come from",
        keywords: "credits licences license copyright public domain about",
        icon: "sources",
        large: true,
      },
    ],
  },
  {
    id: "words",
    label: "Words and writers",
    pages: [
      {
        label: "Word counts",
        href: "/analytics/frequency",
        about: "How often a word is used, and where",
        keywords: "frequency count doctrine words",
        icon: "counts",
      },
      {
        label: "Writing styles",
        href: "/analytics/authorship",
        about: "How differently the New Testament writers write",
        keywords: "author fingerprint paul john luke stylometry authorship",
        icon: "styles",
      },
      {
        label: "Book profiles",
        href: "/analytics/character",
        about: "Story, speech and poetry, chapter by chapter",
        keywords: "sentiment character narrative texture tone",
        icon: "profiles",
      },
    ],
  },
];

export const PAGES: SitePage[] = GROUPS.flatMap((g) => g.pages);

/** Whether a page is the one that is open. A chapter belongs to Books. */
export const isHere = (page: SitePage, pathname: string) =>
  pathname === page.href || (page.href === "/books" && pathname.startsWith("/read/"));
