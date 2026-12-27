import type { Metadata } from "next";
import { ProphecyList } from "@/components/ProphecyList";
import { PROPHECIES } from "@/lib/data/prophecies";

export const metadata: Metadata = {
  title: "Prophecy",
  description: "Prophecies of the Old Testament beside the passages Christians read as their fulfillment.",
};

export default function ProphecyPage() {
  const n = (status: string) => PROPHECIES.filter((p) => p.status === status).length;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Prophecy</h1>
        <p>
          {PROPHECIES.length} prophecies on the left-hand page, and on the right the passage or event tied to them. By
          the usual Christian reading {n("fulfilled")} are fulfilled, {n("partial")} in part, and {n("future")} still
          lie ahead. Jewish readers and many scholars read a number of them differently.
        </p>
      </header>
      <ProphecyList prophecies={PROPHECIES} />
    </div>
  );
}
