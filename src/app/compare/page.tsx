import type { Metadata } from "next";
import { Compare } from "@/components/Compare";

export const metadata: Metadata = {
  title: "Compare translations",
  description:
    "The Berean Standard, King James, American Standard, World English and Young's Literal side by side, with the words that differ marked.",
};

export default function ComparePage() {
  return (
    <div className="page !max-w-[1240px]">
      <header className="page-head !mb-6">
        <h1>Compare translations</h1>
        <p>Words that differ from the first column are underlined.</p>
      </header>
      <Compare />
    </div>
  );
}
