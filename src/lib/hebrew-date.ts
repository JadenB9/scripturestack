/**
 * Dates in the Hebrew calendar, from the browser's own calendar data.
 * A Hebrew day starts at sundown on the evening before the date given here.
 */
import { type Feast, HEBREW_MONTHS } from "./data/hebrew-calendar";

const FORMAT = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", year: "numeric" });

// "Adar I" is the extra month of a leap year; the feasts of Adar move to "Adar II".
const MONTHS: Record<string, number> = {
  Nisan: 1,
  Iyar: 2,
  Sivan: 3,
  Tamuz: 4,
  Tammuz: 4,
  Av: 5,
  Elul: 6,
  Tishri: 7,
  Heshvan: 8,
  Kislev: 9,
  Tevet: 10,
  Shevat: 11,
  "Adar I": 0,
  Adar: 12,
  "Adar II": 12,
};

export function hebrewDate(date: Date) {
  const part = Object.fromEntries(FORMAT.formatToParts(date).map((p) => [p.type, p.value]));
  const month = MONTHS[part.month];
  // Browsers write Tamuz and Heshvan; the wheel has Tammuz and Marcheshvan.
  const onWheel = part.month.startsWith("Adar") ? undefined : HEBREW_MONTHS[month - 1]?.name.split(" (")[0];
  const monthName = onWheel ?? part.month;
  return { day: Number(part.day), month, monthName, year: Number(part.year) };
}

const DAY = 86_400_000;

/** The next time a feast begins, today included; null when it has no fixed day. */
export function nextDate(feast: Feast, month: number, from: Date): Date | null {
  if (!feast.starts) return null;
  const noon = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  for (let i = -1; i < 400; i++) {
    const date = new Date(noon.getTime() + i * DAY);
    const h = hebrewDate(date);
    if (h.month !== month || h.day !== feast.starts) continue;
    // The lesser fasts give way to the Sabbath and are kept on the Sunday.
    const moved = feast.type === "fast" && feast.id !== "day-of-atonement" && date.getDay() === 6;
    const kept = moved ? new Date(date.getTime() + DAY) : date;
    if (kept >= noon) return kept;
  }
  return null;
}
