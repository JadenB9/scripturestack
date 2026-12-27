import type { Metadata } from "next";
import { BookProfile } from "@/components/BookProfile";

export const metadata: Metadata = {
  title: "Book profiles",
  description:
    "Any book of the Bible chapter by chapter: warm and dark words, and how much is story, speech or poetry.",
};

export default function CharacterPage() {
  return (
    <div className="page">
      <header className="page-head !mb-5">
        <h1>Book profiles</h1>
        <p>One bar for every chapter of a book. Point at a bar, or tap it, to see which chapter it is.</p>
      </header>
      <BookProfile />
    </div>
  );
}
