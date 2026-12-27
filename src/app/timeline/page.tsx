import type { Metadata } from "next";
import { Chronicle } from "@/components/Chronicle";

export const metadata: Metadata = {
  title: "Timeline",
  description: "The events of the Bible in order, by period, with the covenants and where each is told.",
};

export default function TimelinePage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Timeline</h1>
        <p>
          Years are the traditional ones. Before David most are approximate, and those before Abraham are Archbishop Ussher’s, added up from
          the ages in Genesis.
        </p>
      </header>
      <Chronicle />
    </div>
  );
}
