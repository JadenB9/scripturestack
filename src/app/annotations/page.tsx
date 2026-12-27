import type { Metadata } from "next";
import { NotesLibrary } from "@/components/NotesLibrary";

export const metadata: Metadata = {
  title: "Notes",
  description: "Your notes and highlights. They are kept in this browser and can be exported.",
};

export default function NotesPage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Your notes</h1>
        <p>
          Everything you have highlighted or written is kept in this browser only. Clearing the browser’s data deletes it, so export a
          copy now and then.
        </p>
      </header>
      <NotesLibrary />
    </div>
  );
}
