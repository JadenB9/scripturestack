import measured from "./author-metrics.json";
import type { Metrics } from "../style";

/**
 * Seven New Testament writers, with the books that carry their name or that
 * tradition gives them. The numbers are counted by scripts/build-style.ts: the
 * metrics from the BSB text, the notes below from the Greek word table.
 */

export type AuthorProfile = {
  id: string;
  name: string;
  books: string[];
  metrics: Metrics;
  signature: string;
};

const PROFILES: Array<Omit<AuthorProfile, "metrics">> = [
  {
    id: "paul",
    name: "Paul",
    books: [
      "Romans",
      "1 Corinthians",
      "2 Corinthians",
      "Galatians",
      "Ephesians",
      "Philippians",
      "Colossians",
      "1 Thessalonians",
      "2 Thessalonians",
      "1 Timothy",
      "2 Timothy",
      "Titus",
      "Philemon",
    ],
    signature: "Writes about faith (pistis, 142 times) and law (nomos, 121 times) more than the other six together.",
  },
  {
    id: "john",
    name: "John",
    books: ["John", "1 John", "2 John", "3 John", "Revelation"],
    signature:
      "A small vocabulary for the length: about 1,550 different words in 28,000. World, light, love and believe keep coming back.",
  },
  {
    id: "luke",
    name: "Luke",
    books: ["Luke", "Acts"],
    signature:
      "The largest vocabulary of the seven, about 3,050 different words. Both books open with a dedication to Theophilus.",
  },
  {
    id: "peter",
    name: "Peter",
    books: ["1 Peter", "2 Peter"],
    signature: "Long sentences and hardly any questions. Only 166 verses, so there is little to go on.",
  },
  {
    id: "matthew",
    name: "Matthew",
    books: ["Matthew"],
    signature: "More commands than the other Gospels, one for every three verses, much of it in five long speeches.",
  },
  {
    id: "mark",
    name: "Mark",
    books: ["Mark"],
    signature: "Moves fast: 'immediately' (euthys) 43 times, more often than Matthew and Luke's Gospel together.",
  },
  {
    id: "james",
    name: "James",
    books: ["James"],
    signature: "More than one command for every two verses, the most of any of the seven.",
  },
];

export const AUTHORS: AuthorProfile[] = PROFILES.map((p) => ({
  ...p,
  metrics: measured.authors[p.id as keyof typeof measured.authors],
}));

export const STYLE_TEST = measured.test;

export const RADAR_AXES: Array<{ key: keyof Metrics; label: string; unit: string }> = [
  { key: "sentenceLength", label: "Sentence length", unit: "words" },
  { key: "vocabRichness", label: "Different words", unit: "in every 100" },
  { key: "questionFrequency", label: "Questions", unit: "per 1,000 words" },
  { key: "imperativeFrequency", label: "Command words", unit: "per 1,000 words" },
  { key: "otQuotations", label: "Mentions of scripture", unit: "per 1,000 words" },
  { key: "passiveVoice", label: "Passive verbs", unit: "per 1,000 words" },
];
