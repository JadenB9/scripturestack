import type { BandId } from "./types";
import { eventAt, WALL_EVENTS, yearsIn } from "./index";
import { LINES, type LineKind } from "./people";
import PICTURES from "./pictures.json";
import { POWERS, RIVERS } from "./rivers";
import { thisYear } from "../../year";
import type { Picture } from "./types";

/** What the chart needs to draw itself. The texts come later, from /timeline/events.json. */
export type WallItem = {
  id: string;
  name: string;
  year: number;
  /** "1446 BC", "AD 30", "1969" */
  label: string;
  /** Years from the left end */
  at: number;
  band: BandId;
  rank: number;
  science: boolean;
  aspect: number;
  /** Which square of /timeline/all.webp */
  cell: number;
};
export type WallLine = { id: string; name: string; from: number; to: number; year: number; end: number; kind: LineKind };
export type WallData = {
  /** Where the chart ends, the end of this year, in years from the left end */
  last: number;
  items: WallItem[];
  lines: WallLine[];
  powers: { id: string; name: string; band: BandId; points: ReadonlyArray<readonly [number, number]> }[];
  rivers: { band: BandId; name: string; land: string }[];
};

const pictures = PICTURES as Record<string, Picture | undefined>;

export const shortYear = (y: number) => (y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : String(y));

export function wallData(): WallData {
  // The order of scripts/timeline-sheet.mjs
  const cells = new Map(WALL_EVENTS.map((e) => e.id).sort().map((id, i) => [id, i]));
  return {
    last: yearsIn(thisYear() + 1),
    items: WALL_EVENTS.map((e) => {
      const p = pictures[e.id];
      return {
        id: e.id,
        name: e.name,
        year: e.year,
        label: shortYear(e.year),
        at: Math.round(eventAt(e) * 1000) / 1000,
        band: e.band,
        rank: e.rank ?? 0,
        science: !!e.science,
        aspect: p ? Math.round((p.w / p.h) * 100) / 100 : 1.3,
        cell: cells.get(e.id)!,
      };
    }),
    lines: LINES.map((l) => ({
      id: l.id,
      name: l.name,
      from: yearsIn(l.from),
      to: yearsIn(l.to),
      year: l.from,
      end: l.to,
      kind: l.kind,
    })),
    powers: POWERS.map(({ id, name, band, points }) => ({ id, name, band, points })),
    rivers: RIVERS.map((r) => ({ ...r })),
  };
}
