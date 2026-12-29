import { COVENANTS, TIMELINE_EVENTS } from "../timeline";
import { refLabel } from "../../reference";
import { BIBLE_EVENTS } from "./bible";
import { EXTRAS } from "./bible-known";
import { CHURCH_EVENTS } from "./church";
import type { WallEvent } from "./types";
import { ANCIENT_EVENTS } from "./world-ancient";
import { MIDDLE_EVENTS } from "./world-middle";
import { MODERN_EVENTS } from "./world-modern";

export type { BandId, Certainty, Picture, WallEvent } from "./types";
export { COVENANTS };

/** The events of timeline.ts with their longer text. */
const KNOWN: WallEvent[] = TIMELINE_EVENTS.map((e) => {
  const extra = EXTRAS[e.id];
  return {
    id: e.id,
    name: e.name,
    year: e.year,
    band: "bible",
    rank: e.importance,
    place: e.locationId,
    refs: [refLabel({ ...e.passage, verse: e.passage.verseStart })],
    ...extra,
    text: `${e.description} ${extra?.text ?? ""}`.trim(),
    sure: extra?.sure ?? "about",
  };
});

const MONTHS = "January February March April May June July August September October November December".split(" ");
const SEASONS: Record<string, number> = { Spring: 0.3, "Early summer": 0.42, Summer: 0.55, Fall: 0.8, Late: 0.92 };

/** How far into its year an event falls, 0 to 1, where its date says so. */
export function partOfYear(when = "") {
  const m = new RegExp(`(${MONTHS.join("|")})(?: (\\d{1,2})\\b)?`).exec(when);
  if (m) return (MONTHS.indexOf(m[1]) + (Number(m[2] ?? 15) - 1) / 31) / 12;
  const season = Object.keys(SEASONS).find((s) => when.startsWith(s));
  return season ? SEASONS[season] : 0.5;
}

/** Years since the start of 4004 BC, counting no year 0. Everything on the wall is placed by this. */
export const yearsIn = (year: number) => (year < 0 ? year : year - 1) + 4004;

const inOrder = (a: WallEvent, b: WallEvent) => a.year - b.year;

/** Every event, in order. Those of the same year stay in the order of the files. */
export const WALL_EVENTS: WallEvent[] = [
  ...[...KNOWN, ...BIBLE_EVENTS].sort(inOrder),
  ...[...CHURCH_EVENTS, ...ANCIENT_EVENTS, ...MIDDLE_EVENTS, ...MODERN_EVENTS],
].sort((a, b) => inOrder(a, b) || partOfYear(a.when) - partOfYear(b.when));

export const EVENT_BY_ID = new Map(WALL_EVENTS.map((e) => [e.id, e]));
