"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BOOKS } from "@/lib/data/books";
import type { Prophecy, ProphecyCategory, ProphecyStatus } from "@/lib/data/prophecies";
import { readHref, refLabel } from "@/lib/reference";
import { Pick, SearchField } from "./Pick";

const STATUS: Record<ProphecyStatus, string> = { fulfilled: "Fulfilled", partial: "In part", future: "Still ahead" };
const CATEGORIES: ProphecyCategory[] = ["Messianic", "Israel", "Gentiles", "Judgment", "Restoration", "End Times"];
const PLACE = new Map(BOOKS.map((b, i) => [b.name, i]));
type Order = "canonical" | "category" | "status";

const byPlace = (a: Prophecy, b: Prophecy) =>
  PLACE.get(a.otReference.book)! - PLACE.get(b.otReference.book)! || a.otReference.chapter - b.otReference.chapter;
const ORDER: Record<Order, (a: Prophecy, b: Prophecy) => number> = {
  canonical: byPlace,
  category: (a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || byPlace(a, b),
  status: (a, b) => Object.keys(STATUS).indexOf(a.status) - Object.keys(STATUS).indexOf(b.status) || byPlace(a, b),
};

export function ProphecyList({ prophecies }: { prophecies: Prophecy[] }) {
  const [status, setStatus] = useState<ProphecyStatus | "">("");
  const [category, setCategory] = useState<ProphecyCategory | "">("");
  const [book, setBook] = useState("");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<Order>("canonical");

  const books = useMemo(() => [...new Set([...prophecies].sort(byPlace).map((p) => p.otReference.book))], [prophecies]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prophecies
      .filter(
        (p) =>
          (!status || p.status === status) &&
          (!category || p.category === category) &&
          (!book || p.otReference.book === book) &&
          (!q || `${p.title} ${p.otText} ${p.ntText ?? ""} ${p.notes}`.toLowerCase().includes(q)),
      )
      .sort(ORDER[order]);
  }, [prophecies, status, category, book, query, order]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Pick
          label="Fulfillment"
          value={status}
          onChange={setStatus}
          options={[["", "All"], ...(Object.entries(STATUS) as Array<[ProphecyStatus, string]>)]}
        />
        <Pick
          label="About"
          value={category}
          onChange={setCategory}
          options={[["", "All"], ...CATEGORIES.map((c) => [c, c === "End Times" ? "The end times" : c] as const)]}
        />
        <Pick
          label="Book"
          value={book}
          onChange={setBook}
          options={[["", "All"], ...books.map((b) => [b, b] as const)]}
        />
        <Pick
          label="Order"
          value={order}
          onChange={setOrder}
          options={[
            ["canonical", "As in the Bible"],
            ["category", "By subject"],
            ["status", "By fulfillment"],
          ]}
        />
        <SearchField value={query} onChange={setQuery} />
      </div>
      {shown.length < prophecies.length && (
        <p className="mb-3">
          {shown.length ? `${shown.length} of ${prophecies.length}.` : "Nothing matches."}{" "}
          <button className="link" onClick={() => (setStatus(""), setCategory(""), setBook(""), setQuery(""))}>
            Show all
          </button>
        </p>
      )}
      {shown.map((p) => (
        <article key={p.id} id={p.id} className="border-t py-7">
          <h2 className="mb-3 flex flex-wrap items-baseline gap-x-5 text-[1.45rem]">
            {p.title}
            <span className="small dim font-[family-name:var(--sans)]">
              {p.category === "End Times" ? "The end times" : p.category}, {STATUS[p.status].toLowerCase()}
            </span>
          </h2>
          <div className="spread">
            <Page at={p.otReference} text={p.otText} />
            {p.ntFulfillment && p.ntText ? (
              <Page at={p.ntFulfillment} text={p.ntText} />
            ) : (
              <p className="dim">
                {p.status === "future" ? "Not yet, by this reading." : "No single passage; see the note."}
              </p>
            )}
          </div>
          <p className="dim mt-3 max-w-[44rem]">{p.notes}</p>
        </article>
      ))}
    </>
  );
}

function Page({ at, text }: { at: Prophecy["otReference"]; text: string }) {
  const ref = { book: at.book, chapter: at.chapter, verse: at.verseStart, end: at.verseEnd };
  return (
    <div>
      <p className="serif text-[1.12rem] leading-[1.55]">{text}</p>
      <Link href={readHref(ref)} className="link mt-1.5 inline-block py-1 pointer-coarse:py-2.5">
        {refLabel(ref)}
      </Link>
    </div>
  );
}
