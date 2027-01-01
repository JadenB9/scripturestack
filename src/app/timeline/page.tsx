import type { Metadata } from "next";
import { Wall } from "@/components/wall/Wall";
import "@/components/wall/wall.css";
import { wallData } from "@/lib/data/wall/light";
import { JUMPS, PERIODS } from "@/lib/data/wall/periods";

/** Built again each day, because the chart ends with this year. */
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Timeline",
  description:
    "A wall chart of the Bible and the world side by side, from Creation to today: events, lives, reigns, books and empires, all to one scale.",
};

export default function TimelinePage() {
  return <Wall data={wallData()} periods={PERIODS} jumps={JUMPS} />;
}
