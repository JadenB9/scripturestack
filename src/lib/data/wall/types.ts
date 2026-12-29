/** What the wall chart is made of. Years are negative for BC; there is no year 0. */

/** One stream of history. The first two hang above the years, the others below. */
export type BandId =
  | "bible"
  | "church"
  | "egypt"
  | "neareast"
  | "greece"
  | "rome"
  | "europe"
  | "india"
  | "eastasia"
  | "africa"
  | "americas";

/**
 * How sure a date is.
 * day: known to the day. year: the year is well attested. about: an estimate.
 * traditional: from the Bible's own numbers or church tradition.
 * debated: serious sources give different dates, and the text or note says so.
 */
export type Certainty = "day" | "year" | "about" | "traditional" | "debated";

export type WallEvent = {
  id: string;
  /** Short, for the caption on the wall */
  name: string;
  year: number;
  /** How the date reads when the year alone is not enough: "July 20, 1969" */
  when?: string;
  sure: Certainty;
  band: BandId;
  /** 3 gets the largest picture, 1 is left small where it is crowded */
  rank?: 1 | 2 | 3;
  /** Science and inventions, which can be switched on their own */
  science?: true;
  /** Two to four sentences */
  text: string;
  /** Read by parseReference() */
  refs?: string[];
  /** id in locations.ts */
  place?: string;
  /** id in COVENANTS */
  covenant?: string;
  /** English Wikipedia article the dates were checked against */
  wiki?: string;
};

/** The extra text and dates of an event that is already in timeline.ts. */
export type Extra = Pick<WallEvent, "sure" | "text"> &
  Partial<Pick<WallEvent, "when" | "rank" | "refs" | "wiki" | "covenant">>;

export type Picture = {
  /** "public domain", "CC0 1.0", "CC BY 4.0", "CC BY-SA 3.0" ... */
  license: string;
  licenseUrl: string;
  title: string;
  author: string;
  /** When the picture or the object was made, as its page says */
  made: string;
  /** What the reader looks at: a painting, a photo, the real thing */
  kind: "painting" | "engraving" | "manuscript" | "artifact" | "place" | "photo" | "map" | "drawing";
  page: string;
  cropped: boolean;
  w: number;
  h: number;
};
