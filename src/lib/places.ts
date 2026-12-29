/** Every page of the site, for the menu, the "Go to" box and the home page. */

export type SitePage = { label: string; href: string; about: string; keywords: string };

export const READING: SitePage[] = [
  {
    label: "Books",
    href: "/books",
    about: "All 66 books, by testament and kind",
    keywords: "library canon chapters contents",
  },
  {
    label: "Walkthrough",
    href: "/walkthrough",
    about: "64 events in the order they happened, on a map",
    keywords: "tour chronological order map play",
  },
  {
    label: "Compare",
    href: "/compare",
    about: "Translations side by side, with the differences marked",
    keywords: "translations versions bsb berean kjv king james asv web ylt young parallel",
  },
  {
    label: "Notes",
    href: "/annotations",
    about: "Your highlights and notes, kept in this browser",
    keywords: "annotations highlights tags export",
  },
];

export const PLACES_AND_TIMES: SitePage[] = [
  { label: "Atlas", href: "/atlas", about: "Places and journeys", keywords: "map locations geography journeys paul" },
  {
    label: "Timeline",
    href: "/timeline",
    about: "The Bible and the world, year by year",
    keywords: "epochs eras history covenants dates chart kings empires world events",
  },
  {
    label: "Hebrew calendar",
    href: "/calendar",
    about: "Feasts and fasts, with this year's dates",
    keywords: "feasts festivals passover hanukkah",
  },
];

export const STUDY: SitePage[] = [
  {
    label: "Search by meaning",
    href: "/analytics/semantic",
    about: "Find a passage by what it says, not its exact words",
    keywords: "semantic search find topic map",
  },
  {
    label: "Cross-references",
    href: "/graph",
    about: "Which books point to which",
    keywords: "graph cross references network links",
  },
  {
    label: "Prophecy",
    href: "/prophecy",
    about: "Prophecies and where they are taken up",
    keywords: "prophecy fulfillment messianic",
  },
  {
    label: "Manuscripts",
    href: "/manuscripts",
    about: "Five witnesses, and seven places they differ",
    keywords: "variants sinaiticus vaticanus dead sea scrolls textual",
  },
  {
    label: "Word counts",
    href: "/analytics/frequency",
    about: "How often a word is used, and where",
    keywords: "frequency count doctrine words",
  },
  {
    label: "Writing styles",
    href: "/analytics/authorship",
    about: "How differently the New Testament writers write",
    keywords: "author fingerprint paul john luke stylometry authorship",
  },
  {
    label: "Book profiles",
    href: "/analytics/character",
    about: "Story, speech and poetry, chapter by chapter",
    keywords: "sentiment character narrative texture tone",
  },
];

export const SOURCES: SitePage = {
  label: "Sources",
  href: "/sources",
  about: "Where the texts, maps and data come from",
  keywords: "credits licences license copyright public domain about",
};
