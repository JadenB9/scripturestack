import Link from "next/link";
import { ContinueReading } from "@/components/ContinueReading";
import { Initial } from "@/components/Initial";
import daily from "@/lib/data/daily-verses.json";
import { GROUPS, type SitePage } from "@/lib/places";
import { readHref, refLabel } from "@/lib/reference";

// The page is made again at most once an hour, for the verse of the day.
export const revalidate = 3600;

function verseOfTheDay() {
  const day = Math.floor(Date.now() / 86_400_000);
  const [book, chapter, verse, end, text] = daily[day % daily.length] as [string, number, number, number, string];
  return { book, chapter, verse, end, text };
}

export default function HomePage() {
  const today = verseOfTheDay();
  const start = today.text.search(/[A-Za-z]/);
  const rest = today.text.slice(start + 1);

  return (
    <div className="mx-auto max-w-[1080px] px-5 pb-16 pt-8 sm:pt-12">
      <h1 className="sr-only">ScriptureStack</h1>
      <div className="grid lg:grid-cols-2">
        <section aria-label="Verse of the day" className="pb-10 lg:border-r lg:border-[var(--rule-2)] lg:pr-12">
          <p className="faint small mb-4">Verse of the day</p>
          <p className="serif text-[1.55rem] leading-[1.45] sm:text-[1.75rem]">
            <span className="float-left mr-3.5 mt-1.5">
              <Initial letter={today.text[start].toUpperCase()} />
            </span>
            <span className="sr-only">{today.text[start]}</span>
            {rest}
          </p>
          <p className="clear-both pt-3">
            <Link href={readHref(today)} className="link tap">
              {refLabel(today)}
            </Link>
          </p>
          <div className="mt-9">
            <ContinueReading />
          </div>
          <form action="/analytics/semantic" className="mt-9">
            <label htmlFor="q">Search the Bible by meaning</label>
            <div className="mt-1.5 flex">
              <input
                id="q"
                name="q"
                type="search"
                required
                maxLength={300}
                placeholder="how to deal with worry"
                enterKeyHint="search"
                autoComplete="off"
                className="min-w-0 flex-1"
              />
              <button className="btn btn-main">Search</button>
            </div>
          </form>
        </section>
        <div className="border-t pt-8 lg:border-t-0 lg:pl-12 lg:pt-0">
          {GROUPS.map((g) => (
            <Contents key={g.id} title={g.label} pages={g.pages} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Contents({ title, pages }: { title: string; pages: SitePage[] }) {
  return (
    <section className="mb-7">
      <h2 className="mb-1 text-[1.35rem] italic">{title}</h2>
      <ul>
        {pages.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              prefetch={p.large ? false : undefined}
              className="group block py-1.5 pointer-coarse:min-h-11 sm:flex sm:items-baseline sm:gap-2"
            >
              <span className="shrink-0 group-hover:text-[var(--red)]">{p.label}</span>
              <span className="hidden min-w-4 flex-1 -translate-y-1 border-b border-dotted border-[var(--rule-2)] sm:block" />
              <span className="small dim block">{p.about}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
