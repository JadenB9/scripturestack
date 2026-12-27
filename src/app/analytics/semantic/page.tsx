import type { Metadata } from "next";
import { Search } from "@/components/Search";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the Bible by what a verse means, in your own words.",
};

export default function SearchPage() {
  return (
    <div className="page !max-w-[1180px]">
      <header className="page-head !mb-6">
        <h1>Search the Bible</h1>
        <p>
          Describe what you’re looking for in your own words. The verses that come closest in meaning are listed first.
        </p>
      </header>
      <Search />
    </div>
  );
}
