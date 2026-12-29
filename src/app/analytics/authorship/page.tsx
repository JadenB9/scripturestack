import type { Metadata } from "next";
import { WritingStyles } from "@/components/WritingStyles";

export const metadata: Metadata = {
  title: "Writing styles",
  description:
    "Seven New Testament writers compared on six counts, and a way to see which of them a passage sounds like.",
};

export default function AuthorshipPage() {
  return (
    <div className="page !max-w-[1180px]">
      <header className="page-head">
        <h1>Writing styles</h1>
        <p>
          How seven New Testament writers differ, counted in the Berean Standard Bible. Books are listed under the
          writer tradition names. Scholars question several of these, above all 1 and 2 Timothy, Titus and 2 Peter.
        </p>
      </header>
      <WritingStyles />
    </div>
  );
}
