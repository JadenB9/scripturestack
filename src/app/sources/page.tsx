import type { Metadata } from "next";
import { PictureCredits } from "@/components/wall/PictureCredits";
import { COMMENTARIES } from "@/lib/commentary";
import { BOOK_PICTURES } from "@/lib/data/book-pictures";
import { BOOKS } from "@/lib/data/books";
import about from "../../../data/xrefs/about.json";

export const metadata: Metadata = {
  title: "Sources",
  description:
    "Where the Bible texts, commentaries, dictionaries, maps and fonts on ScriptureStack come from, and their licenses.",
};

/** `terms` is the license itself, which Creative Commons and the font license want beside the name. */
type Source = { name: string; what: string; license: string; href: string; terms?: string };

const TEXTS: Source[] = [
  {
    name: "Berean Standard Bible",
    what: "The text the site opens with, searches and quotes",
    license: "Public domain since April 30, 2023",
    href: "https://berean.bible/licensing.htm",
  },
  {
    name: "King James Version",
    what: "The 1769 text",
    license: "Public domain outside the United Kingdom, where the Crown holds rights to print it",
    href: "https://ebible.org/find/details.php?id=eng-kjv2006",
  },
  {
    name: "American Standard Version",
    what: "1901",
    license: "Public domain",
    href: "https://ebible.org/find/details.php?id=eng-asv",
  },
  {
    name: "World English Bible",
    what: "The Updated edition, which writes LORD for the name of God",
    license: "Public domain. The name is a trademark of eBible.org for the unchanged text",
    href: "https://ebible.org/find/details.php?id=engwebp",
  },
  {
    name: "Young's Literal Translation",
    what: "1898",
    license: "Public domain",
    href: "https://ebible.org/find/details.php?id=engylt",
  },
];

const STUDY: Source[] = [
  {
    name: "Berean translation tables",
    what: "The Hebrew and Greek words of each verse with their English",
    license: "Public domain",
    href: "https://berean.bible/downloads.htm",
  },
  {
    name: "Strong's dictionaries",
    what: "James Strong, 1890, prepared by Open Scriptures",
    license:
      "CC BY-SA. Shortened and joined with the counts from the Berean tables; the changed files are under the same license",
    href: "https://github.com/openscriptures/strongs",
    terms: "https://creativecommons.org/licenses/by-sa/3.0/",
  },
  {
    name: "OpenBible.info cross-references",
    what: `${about.references.toLocaleString("en-US")} references and how readers voted on them, as of ${new Date(about.date).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}`,
    license: "CC BY 4.0. The ones without support are left out",
    href: "https://www.openbible.info/labs/cross-references/",
    terms: "https://creativecommons.org/licenses/by/4.0/",
  },
  {
    name: "OpenBible.info Bible geocoding",
    what: "Where the places in the atlas lie, and how sure each site is",
    license: "CC BY 4.0. Some sites, names and notes are our own choice",
    href: "https://www.openbible.info/geo/",
    terms: "https://creativecommons.org/licenses/by/4.0/",
  },
  {
    name: "Natural Earth",
    what: "Coastlines, rivers, hills, borders and cities on the maps",
    license: "Public domain",
    href: "https://www.naturalearthdata.com",
  },
];

const SITE: Source[] = [
  {
    name: "mdbr-leaf-ir",
    what: "The small language model behind the search, by MongoDB (2025)",
    license: "Apache License 2.0",
    href: "https://huggingface.co/MongoDB/mdbr-leaf-ir",
    terms: "https://www.apache.org/licenses/LICENSE-2.0",
  },
  {
    name: "Gentium Book Plus",
    what: "The reading typeface, by SIL. The site serves a smaller cut under another name, as the license asks",
    license: "SIL Open Font License",
    href: "https://software.sil.org/gentium/",
    terms: "/licenses.txt",
  },
  {
    name: "Atkinson Hyperlegible Next",
    what: "The typeface of the menus, by the Braille Institute",
    license: "SIL Open Font License",
    href: "https://www.brailleinstitute.org/freefont/",
    terms: "/licenses.txt",
  },
  {
    name: "Next.js",
    what: "The framework the site is built with, by Vercel, and React by Meta",
    license: "MIT License",
    href: "https://nextjs.org",
    terms: "/licenses.txt",
  },
];

export default function SourcesPage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Sources</h1>
        <p>
          Nearly everything here is older than copyright or was given away by the people who made it. This is what the
          site uses and on what terms.
        </p>
      </header>
      <Table title="Bible texts" rows={TEXTS} />
      <Table
        title="Commentaries"
        rows={COMMENTARIES.map((c) => ({
          name: c.author,
          what: `${c.work}, ${c.year}`,
          license: "Public domain",
          href: c.source,
        }))}
      />
      <Table title="Words, references and maps" rows={STUDY} />
      <Table title="Search and type" rows={SITE} />
      <BookPictures />
      <PictureCredits />
      <section className="prose max-w-[42rem]">
        <h2 className="h2">What the site adds</h2>
        <p>
          The summaries on the timeline, the walkthrough, the atlas, the calendar and the prophecy and manuscript pages
          are written for this site. Dates follow the traditional reckoning, and before David most are approximate.
          Where the Bible doesn’t name a place, or scholars disagree about one, the traditional spot is shown.
        </p>
        <p>
          The drawings are made for the site. Notes and highlights are kept in your own browser and are never sent
          anywhere.
        </p>
        <p>
          Something wrong?{" "}
          <a className="link" href="https://github.com/JadenB9/scripturestack/issues">
            Report it on GitHub
          </a>
          .
        </p>
      </section>
    </div>
  );
}

function BookPictures() {
  return (
    <section className="mb-10" id="pictures">
      <h2 className="h2 mb-3">Pictures of the books</h2>
      <p className="max-w-[42rem]">
        The wall of cross-references has a picture for each of the 66 books: old art, manuscripts and photos of the
        places. They come from Wikimedia Commons. Each link goes to the page of the picture there.
      </p>
      <details className="mt-3">
        <summary className="link flex min-h-(--tap) cursor-pointer items-center">Show all {BOOK_PICTURES.length}</summary>
        <table className="table max-sm:block">
          <tbody className="max-sm:block">
            {BOOK_PICTURES.map((p, i) => (
              <tr key={p.file} className="max-sm:block max-sm:border-b max-sm:py-2">
                <td className="max-sm:block max-sm:!border-0 max-sm:!py-0 sm:w-[18%]">{BOOKS[i].name}</td>
                <td className="max-sm:block max-sm:!border-0 max-sm:!py-0">
                  <a href={p.page} className="link">
                    {p.title}
                  </a>
                  , {p.author}, {p.year}
                </td>
                <td className="dim max-sm:block max-sm:!border-0 max-sm:!py-0 sm:w-[24%]">
                  {p.licenseUrl ? (
                    <a href={p.licenseUrl} className="link">
                      {p.license}
                    </a>
                  ) : (
                    p.license
                  )}
                  {p.cropped && ", cropped"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function Table({ title, rows }: { title: string; rows: Source[] }) {
  return (
    <section className="mb-10">
      <h2 className="h2 mb-1">{title}</h2>
      <table className="table max-sm:block">
        <tbody className="max-sm:block">
          {rows.map((r) => (
            <tr key={r.name} className="max-sm:block max-sm:border-b max-sm:py-2">
              <td className="max-sm:block max-sm:!border-0 max-sm:!py-0 sm:w-[30%]">
                <a href={r.href} className="link">
                  {r.name}
                </a>
              </td>
              <td className="max-sm:block max-sm:!border-0 max-sm:!py-0 sm:w-[37%]">{r.what}</td>
              <td className="dim max-sm:block max-sm:!border-0 max-sm:!py-0">
                {r.license}
                {r.terms && (
                  <>
                    .{" "}
                    <a href={r.terms} className="link">
                      License
                    </a>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
