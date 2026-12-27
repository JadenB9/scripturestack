import type { Metadata } from "next";
import { BookShelf } from "@/components/BookShelf";

export const metadata: Metadata = {
  title: "Books",
  description: "The 66 books of the Bible on two shelves, as thick as they are long, with writer, date and subject.",
};

export default function BooksPage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>The 66 books</h1>
        <p>Each spine is as thick as its book is long. Take one off the shelf to pick a chapter.</p>
      </header>
      <BookShelf />
    </div>
  );
}
