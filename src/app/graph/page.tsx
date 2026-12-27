import type { Metadata } from "next";
import { ReferenceArcs } from "@/components/ReferenceArcs";

export const metadata: Metadata = {
  title: "Cross-references",
  description:
    "How the 66 books of the Bible point to each other, drawn from 262,000 cross-references, and the references of any verse.",
};

export default function GraphPage() {
  return (
    <div className="page !max-w-[1240px]">
      <header className="page-head !mb-6">
        <h1>Cross-references</h1>
        <p>
          Every arc joins two books that refer to each other, and the thicker it is the more often they do. Red arcs
          cross from one Testament to the other. Pick a book, or look up a verse.
        </p>
      </header>
      <ReferenceArcs />
    </div>
  );
}
