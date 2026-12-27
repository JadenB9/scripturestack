import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { lookupStrongs, occurrences, parseStrongs } from "@/lib/lexicon";
import { readHref, refLabel } from "@/lib/reference";

type Props = { params: Promise<{ strongsNumber: string }> };

const SIZE = 60;

// Made on the first visit and kept until the next deploy.
export const generateStaticParams = () => [];

const entryFor = async (props: Props) => {
  const id = parseStrongs((await props.params).strongsNumber);
  return id ? lookupStrongs(id) : null;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const e = await entryFor(props);
  if (!e) return { title: "Word not found" };
  return {
    title: `${e.lemma} (${e.strongs})`,
    description: `${e.language} ${e.transliteration}: ${e.definition}`,
    alternates: { canonical: `/lexicon/${e.strongs}` },
  };
}

/** Links the G1234 and H1234 inside an entry. */
function linked(text: string) {
  return text.split(/\b([GH]\d{1,4})\b/).map((part, i) =>
    i % 2 ? (
      <Link key={i} href={`/lexicon/${part}`} className="link">
        {part}
      </Link>
    ) : (
      part
    )
  );
}

export default async function LexiconPage(props: Props) {
  const e = await entryFor(props);
  if (!e) notFound();
  const { total, verses } = await occurrences(e.strongs, 0, SIZE);
  const hebrew = e.language === "Hebrew";
  const most = e.renderings[0]?.times ?? 1;

  return (
    <div className="page">
      <header className="mb-8 border-b pb-6">
        <h1 className="flex flex-wrap items-baseline gap-x-5 text-[2.8rem]">
          <span lang={hebrew ? "he" : "el"} className={hebrew ? "hebrew" : ""}>
            {e.lemma}
          </span>
          <span className="text-[1.6rem] italic">{e.transliteration}</span>
        </h1>
        <p className="dim mt-2">
          {e.language}, Strong’s number {e.strongs}
          {e.pronunciation && `, said “${e.pronunciation}”`}. Used {e.count.toLocaleString("en-US")} {e.count === 1 ? "time" : "times"}.
        </p>
      </header>
      <div className="grid gap-x-14 gap-y-10 md:grid-cols-[17rem_1fr]">
        <div className="grid content-start gap-7">
          <section>
            <h2 className="h2 mb-2">Meaning</h2>
            <p>{linked(e.definition) || "Strong’s gives no definition."}</p>
            {e.derivation && <p className="small dim mt-2">{linked(e.derivation)}</p>}
          </section>
          {e.renderings.length > 0 && (
            <section>
              <h2 className="h2 mb-2">In the BSB</h2>
              <ul>
                {e.renderings.map((r) => (
                  <li key={r.english} className="mb-1.5 grid grid-cols-[1fr_2.5rem] items-baseline gap-2">
                    <span>
                      {r.english}
                      <span className="block h-[3px] bg-[var(--ink)]" style={{ width: `${Math.max(2, (r.times / most) * 100)}%` }} />
                    </span>
                    <span className="num dim text-right">{r.times}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {e.kjv && (
            <section>
              <h2 className="h2 mb-2">In the KJV</h2>
              <p className="small dim">{e.kjv}</p>
            </section>
          )}
        </div>
        <section>
          <h2 className="h2 mb-3">{total > SIZE ? `The first ${SIZE} of ${total.toLocaleString("en-US")} verses` : total === 1 ? "The verse" : `${total} verses`}</h2>
          <ul>
            {verses.map((v) => (
              <li key={`${v.book}${v.chapter}:${v.verse}`} className="border-t py-2.5 sm:grid sm:grid-cols-[9.5rem_1fr] sm:gap-4">
                <Link href={readHref(v)} className="link">
                  {refLabel(v)}
                </Link>
                <p className="serif text-[1.08rem] leading-normal">{v.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="small faint mt-10">
        Definitions from Strong’s <i>Concordance</i> of 1890, prepared by Open Scriptures (CC BY-SA).{" "}
        <Link href="/sources" className="link">
          Sources
        </Link>
      </p>
    </div>
  );
}
