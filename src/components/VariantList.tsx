"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TextualVariant, VariantSignificance } from "@/lib/data/manuscripts";
import { readHref } from "@/lib/reference";
import { Pick, SearchField } from "./Pick";
import { Readings } from "./Readings";

const WEIGHT: Record<VariantSignificance, string> = {
  significant: "Whole verses",
  moderate: "A sentence or a verse",
  minor: "A few words",
};

export function VariantList({ variants }: { variants: TextualVariant[] }) {
  const [weight, setWeight] = useState<VariantSignificance | "">("");
  const [witness, setWitness] = useState("");
  const [book, setBook] = useState("");
  const [query, setQuery] = useState("");

  const witnesses = useMemo(
    () => [...new Set(variants.flatMap((v) => v.readings.flatMap((r) => r.witnesses)))].sort(),
    [variants],
  );
  const books = useMemo(() => [...new Set(variants.map((v) => v.book))], [variants]);
  const q = query.trim().toLowerCase();
  const shown = variants.filter(
    (v) =>
      (!weight || v.significance === weight) &&
      (!book || v.book === book) &&
      (!witness || v.readings.some((r) => r.witnesses.includes(witness))) &&
      (!q || `${v.passage} ${v.note} ${v.readings.map((r) => r.text).join(" ")}`.toLowerCase().includes(q)),
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Pick
          label="How much differs"
          value={weight}
          onChange={setWeight}
          options={[["", "All"], ...(Object.entries(WEIGHT) as Array<[VariantSignificance, string]>)]}
        />
        <Pick
          label="Manuscript"
          value={witness}
          onChange={setWitness}
          options={[["", "All"], ...witnesses.map((w) => [w, w] as const)]}
        />
        <Pick
          label="Book"
          value={book}
          onChange={setBook}
          options={[["", "All"], ...books.map((b) => [b, b] as const)]}
        />
        <SearchField value={query} onChange={setQuery} />
      </div>
      {!shown.length && (
        <p>
          Nothing matches.{" "}
          <button className="link" onClick={() => (setWeight(""), setWitness(""), setBook(""), setQuery(""))}>
            Show all seven
          </button>
        </p>
      )}
      {shown.map((v) => (
        <article key={v.id} className="grid gap-x-10 gap-y-3 border-t py-6 md:grid-cols-[15rem_1fr]">
          <div>
            <h3 className="text-[1.3rem]">
              <Link href={readHref({ book: v.book, chapter: v.chapter, verse: v.verseStart })} className="link">
                {v.passage}
              </Link>
            </h3>
            <p className="small dim mt-1">{WEIGHT[v.significance]}</p>
          </div>
          <div>
            <Readings variant={v} />
            <p className="dim mt-4">{v.note}</p>
          </div>
        </article>
      ))}
    </>
  );
}
