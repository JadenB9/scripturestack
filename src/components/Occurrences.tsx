"use client";

import Link from "next/link";
import { useState } from "react";
import { readHref, refLabel } from "@/lib/reference";
import { getJson } from "@/lib/use-json";

type Verse = { book: string; chapter: number; verse: number; text: string };

/** The verses a word is used in. The first page comes with the entry. */
export function Occurrences({ strongs, total, first }: { strongs: string; total: number; first: Verse[] }) {
  const [verses, setVerses] = useState(first);
  const [state, setState] = useState<"" | "loading" | "failed">("");
  const left = total - verses.length;

  const more = async () => {
    setState("loading");
    try {
      const next = await getJson<{ verses: Verse[] }>(
        `/api/lexicon/${strongs}?page=${Math.round(verses.length / first.length)}`,
      );
      setVerses([...verses, ...next.verses]);
      setState("");
    } catch {
      setState("failed");
    }
  };

  return (
    <section>
      <h2 className="h2 mb-3">
        {left > 0
          ? `The first ${verses.length} of ${total.toLocaleString("en-US")} verses`
          : total === 1
            ? "The verse"
            : `${total.toLocaleString("en-US")} verses`}
      </h2>
      <ul>
        {verses.map((v) => (
          <li
            key={`${v.book}${v.chapter}:${v.verse}`}
            className="border-t py-2.5 sm:grid sm:grid-cols-[9.5rem_1fr] sm:gap-4"
          >
            <Link href={readHref(v)} className="link tap justify-self-start self-start" prefetch={false}>
              {refLabel(v)}
            </Link>
            <p className="serif text-[1.08rem] leading-normal">{v.text}</p>
          </li>
        ))}
      </ul>
      {left > 0 && (
        <p className="border-t pt-5">
          <button className="btn" onClick={more} disabled={state === "loading"}>
            Show {Math.min(left, first.length)} more
          </button>
          {state === "failed" && <span className="ml-4">They didn’t load. Try again.</span>}
        </p>
      )}
    </section>
  );
}
