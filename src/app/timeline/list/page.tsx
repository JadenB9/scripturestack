import type { Metadata } from "next";
import Link from "next/link";
import { Chronicle } from "@/components/Chronicle";

/** Built again each day, because the chart ends with this year. */
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Timeline as a list",
  description:
    "All events of the timeline in order, by period: the Bible, the church and the world, with the covenants and where each is told.",
};

export default function TimelineListPage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Timeline as a list</h1>
        <p>
          The same events as on the{" "}
          <Link href="/timeline" className="link">
            wall chart
          </Link>
          , in order. Before David most years of the Bible are approximate, and those before Abraham are Archbishop
          Ussher’s, added up from the ages in Genesis. World history before about 2300 BC has the usual dates of
          archaeology, so the two do not agree there. For the Exodus the list uses 1446 BC. Others place it near 1260
          BC.
        </p>
      </header>
      <Chronicle />
    </div>
  );
}
