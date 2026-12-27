import type { Metadata } from "next";
import { HebrewYear } from "@/components/HebrewYear";

export const metadata: Metadata = {
  title: "Hebrew calendar",
  description: "The feasts and fasts of the Bible round the Hebrew year, with the next date of each.",
};

export default function CalendarPage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>The Hebrew year</h1>
        <p>
          Months follow the moon, and a day starts at sundown. The feasts in the Bible are tied to this calendar and to
          the farming year.
        </p>
      </header>
      <HebrewYear />
    </div>
  );
}
