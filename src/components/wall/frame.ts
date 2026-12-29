import { ROW } from "./layout";
import type { Show } from "./Wall";

/** The heights of the bands, from top to bottom, for a chart of this height. */
export type Frame = {
  height: number;
  ribbon: number;
  /** Lanes kept for lives and reigns, and the height of one */
  lanes: number;
  lane: number;
  /** Lanes may reach down over the top row of pictures */
  deep: boolean;
  up: number;
  down: number;
  bend: number;
  ruler: number;
  rivers: number;
  y: { lanes: number; up: number; upBend: number; ruler: number; rivers: number; downBend: number; down: number };
};

export function frameFor(height: number, phone: boolean, show: Show, laneCount: number): Frame {
  const ribbon = phone ? 20 : 23;
  const lane = phone ? 16 : 13;
  const bend = phone ? 15 : 18;
  const ruler = 28;
  const world = Object.entries(show).some(([k, v]) => v && !["bible", "church", "science", "people"].includes(k));
  const above = show.bible || show.church || show.science;
  const people = show.people ? (phone ? 4 : height > 700 ? 6 : 5) : 0;

  let left = height - ribbon - people * lane - ruler - 8;
  const least = world ? (phone ? 64 : 84) : 0;
  let up = 0;
  let down = 0;
  if (above) (up = 1), (left -= ROW + bend);
  if (world) (down = 1), (left -= ROW + bend);
  while (left - least >= ROW && up + down < 6) {
    if (above && (up <= down || !world) && up < 3) up++;
    else if (world && down < 3) down++;
    else if (above && up < 3) up++;
    else break;
    left -= ROW;
  }
  const rivers = world ? Math.max(48, Math.min(left, 210)) : 0;
  const spare = Math.max(0, left - rivers);
  const lanesY = ribbon + 4;
  const upY = lanesY + people * lane + 4 + spare / 2;
  const upBend = upY + up * ROW;
  const rulerY = upBend + (above ? bend : 0);
  const riversY = rulerY + ruler;
  return {
    height,
    ribbon,
    lanes: people,
    lane,
    deep: people > 0 && laneCount > people && up > 1,
    up,
    down,
    bend,
    ruler,
    rivers,
    y: {
      lanes: lanesY,
      up: upY,
      upBend,
      ruler: rulerY,
      rivers: riversY,
      downBend: riversY + rivers,
      down: riversY + rivers + (world ? bend : 0),
    },
  };
}
