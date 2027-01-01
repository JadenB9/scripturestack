import { EPOCHS } from "../timeline";

export type Period = {
  id: string;
  name: string;
  /** For where the whole name has no room */
  short?: string;
  from: number;
  to: number;
};

const SHORT: Record<string, string> = {
  "Egypt and Exodus": "Egypt",
  "One kingdom": "United",
  "Two kingdoms": "Divided",
  "Judah alone": "Judah",
  "Between the Testaments": "Between",
  "New Testament": "NT",
};

/** A year to come: the last period and the button for today go to the end of the chart. */
const ON = 9999;

/** The ribbon along the top. The Bible's own periods come from timeline.ts. */
export const PERIODS: Period[] = [
  { id: "primeval", name: "Creation to the patriarchs", short: "Creation", from: -4004, to: EPOCHS[0].startYear },
  ...EPOCHS.map((e) => ({ id: e.id, name: e.name, short: SHORT[e.name], from: e.startYear, to: e.endYear })),
  { id: "early-church", name: "Early church", from: 100, to: 476 },
  { id: "middle-ages", name: "Middle Ages", from: 476, to: 1500 },
  { id: "reformation", name: "Reformation", short: "Reform", from: 1500, to: 1650 },
  { id: "revivals", name: "Revivals and revolutions", short: "Revivals", from: 1650, to: 1900 },
  { id: "modern", name: "Modern times", short: "Modern", from: 1900, to: ON },
];

/** The places the buttons go to. */
export const JUMPS: ReadonlyArray<readonly [name: string, year: number]> = [
  ["Creation", -4004],
  ["Flood", -2360],
  ["Abraham", -2172],
  ["Exodus", -1452],
  ["Judges", -1350],
  ["David", -1054],
  ["Exile", -612],
  ["Jesus", -8],
  ["Early church", 100],
  ["Middle Ages", 476],
  ["Reformation", 1500],
  ["1800s", 1800],
  ["Today", ON],
];
