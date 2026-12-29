import { ROW } from "./layout";
import type { Show } from "./Wall";

/** The heights of the bands, from top to bottom, for a chart of this height. */
export type Frame = {
  height: number;
  /** All events at once, small, instead of large pictures side by side */
  crowd: boolean;
  /** Height of a row of pictures */
  unit: number;
  ribbon: number;
  /** Lanes kept for lives and reigns, the height of one and the size of its letters */
  lanes: number;
  lane: number;
  letter: number;
  /** Lanes that may reach down over the top row of pictures */
  deep: number;
  up: number;
  down: number;
  bend: number;
  ruler: number;
  rivers: number;
  y: { lanes: number; up: number; upBend: number; ruler: number; rivers: number; downBend: number; down: number };
};

/** Below this many pixels in a year the pictures lie over each other. */
export const CROWDED = 10;

/** So many lives overlap before the Flood. */
const NINE = 9;

// Close by there are six lanes, enough for the New Testament with its many pictures, and more where
// the window is high. Before the Flood and under the kings the rest goes over the top row of pictures.
function sizes(ppy: number, phone: boolean) {
  if (ppy >= CROWDED) return phone ? { unit: ROW, lane: 14, letter: 10.5, lanes: 6 } : { unit: ROW, lane: 17, letter: 11.5, lanes: 6 };
  if (ppy >= 4) return phone ? { unit: 42, lane: 13, letter: 9.5, lanes: 9 } : { unit: 48, lane: 16, letter: 11, lanes: 9 };
  if (ppy >= 1.4) return phone ? { unit: 36, lane: 11, letter: 8.5, lanes: 9 } : { unit: 40, lane: 13, letter: 9.5, lanes: 9 };
  if (ppy >= 0.5) return phone ? { unit: 31, lane: 9, letter: 7.5, lanes: 9 } : { unit: 34, lane: 11, letter: 8.5, lanes: 10 };
  return phone ? { unit: 24, lane: 8, letter: 7, lanes: 9 } : { unit: 29, lane: 10, letter: 8, lanes: 10 };
}

export function frameFor(height: number, phone: boolean, show: Show, ppy: number): Frame {
  const crowd = ppy < CROWDED;
  const { unit, lane, letter, lanes } = sizes(ppy, phone);
  const ribbon = phone ? 20 : 24;
  const bend = crowd ? 7 : phone ? 15 : 18;
  const ruler = crowd && phone ? 22 : 28;
  const world = Object.entries(show).some(([k, v]) => v && !["bible", "church", "science", "people"].includes(k));
  const above = show.bible || show.church || show.science;
  let people = show.people ? lanes : 0;

  let left = height - ribbon - people * lane - ruler - 12 - (above ? bend : 0) - (world ? bend : 0);
  const least = world ? (phone ? 88 : crowd ? Math.min(150, height * 0.17) : 104) : 0;
  let up = 0;
  let down = 0;
  if (crowd) {
    const rows = Math.max(2, Math.floor((left - least) / unit));
    up = !above ? 0 : world ? Math.ceil(rows * 0.54) : rows;
    down = world ? rows - up : 0;
    left -= rows * unit;
  } else {
    if (above) (up = 1), (left -= ROW);
    if (world) (down = 1), (left -= ROW);
    while (left - least >= ROW && up + down < 6) {
      if (above && (up <= down || !world) && up < 3) up++;
      else if (world && down < 3) down++;
      else if (above && up < 3) up++;
      else break;
      left -= ROW;
    }
    while (people && people < NINE && left - lane >= (world ? (phone ? 95 : 124) : 0)) (people++, (left -= lane));
  }
  const rivers = world ? Math.max(48, Math.min(left, 210)) : 0;
  const spare = Math.max(0, left - rivers);
  const lanesY = ribbon + 5;
  const upY = lanesY + people * lane + 5 + spare / 2;
  const upBend = upY + up * unit;
  const rulerY = upBend + (above ? bend : 0);
  const riversY = rulerY + ruler;
  return {
    height,
    crowd,
    unit,
    ribbon,
    lanes: people,
    lane,
    letter,
    deep: !crowd && people > 0 && up > 1 ? Math.max(0, NINE - people) : 0,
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
