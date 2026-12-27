import type { Metadata } from "next";
import { WordCounts } from "@/components/WordCounts";

export const metadata: Metadata = {
  title: "Word counts",
  description: "The words each book of the Bible uses most, and how twelve subjects are spread over the New Testament.",
};

export default function FrequencyPage() {
  return (
    <div className="page !max-w-[1180px]">
      <header className="page-head !mb-5">
        <h1>Word counts</h1>
        <p>
          The words a book uses most, leaving out the ones every book is full of. Counted in the Berean Standard Bible.
        </p>
      </header>
      <WordCounts />
    </div>
  );
}
