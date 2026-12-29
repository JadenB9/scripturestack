import type { Metadata } from "next";
import { COMMENTARIES } from "@/lib/commentary";

export const metadata: Metadata = {
  title: "Sources",
  description:
    "Where the Bible texts, commentaries, dictionaries, maps and fonts on ScriptureStack come from, and their licences.",
};

type Source = { name: string; what: string; licence: string; href: string };

const TEXTS: Source[] = [
  {
    name: "Berean Standard Bible",
    what: "The text the site opens with, searches and quotes",
    licence: "Public domain since 30 April 2023",
    href: "https://berean.bible/licensing.htm",
  },
  {
    name: "King James Version",
    what: "The 1769 text",
    licence: "Public domain outside the United Kingdom, where the Crown holds rights to print it",
    href: "https://ebible.org/find/details.php?id=eng-kjv2006",
  },
  {
    name: "American Standard Version",
    what: "1901",
    licence: "Public domain",
    href: "https://ebible.org/find/details.php?id=eng-asv",
  },
  {
    name: "World English Bible",
    what: "2020",
    licence: "Public domain. The name is a trademark of eBible.org for the unchanged text",
    href: "https://ebible.org/find/details.php?id=engwebp",
  },
  {
    name: "Young's Literal Translation",
    what: "1898",
    licence: "Public domain",
    href: "https://ebible.org/find/details.php?id=engylt",
  },
];

const STUDY: Source[] = [
  {
    name: "Berean translation tables",
    what: "The Hebrew and Greek words of each verse with their English",
    licence: "Public domain",
    href: "https://berean.bible/downloads.htm",
  },
  {
    name: "Strong's dictionaries",
    what: "James Strong, 1890, prepared by Open Scriptures",
    licence:
      "CC BY-SA. Shortened and joined with the counts from the Berean tables; the changed files are under the same licence",
    href: "https://github.com/openscriptures/strongs",
  },
  {
    name: "OpenBible.info cross-references",
    what: "The references and how readers voted on them",
    licence: "CC BY. The ten best for each verse are kept",
    href: "https://www.openbible.info/labs/cross-references/",
  },
  {
    name: "OpenBible.info Bible geocoding",
    what: "Where the places in the atlas lie, and how sure each site is",
    licence: "CC BY 4.0. Some sites, names and notes are our own choice",
    href: "https://www.openbible.info/geo/",
  },
  {
    name: "Natural Earth",
    what: "Coastlines, rivers, hills, borders and cities on the maps",
    licence: "Public domain",
    href: "https://www.naturalearthdata.com",
  },
];

const SITE: Source[] = [
  {
    name: "bge-small-en-v1.5",
    what: "The small language model behind the search",
    licence: "MIT, by BAAI. ONNX version by Xenova",
    href: "https://huggingface.co/BAAI/bge-small-en-v1.5",
  },
  {
    name: "Gentium Book Plus",
    what: "The reading typeface, by SIL. The site serves a smaller cut under another name, as the licence asks",
    licence: "SIL Open Font License",
    href: "https://software.sil.org/gentium/",
  },
  {
    name: "Atkinson Hyperlegible Next",
    what: "The typeface of the menus, by the Braille Institute",
    licence: "SIL Open Font License",
    href: "https://www.brailleinstitute.org/freefont/",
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
          licence: "Public domain",
          href: c.source,
        }))}
      />
      <Table title="Words, references and maps" rows={STUDY} />
      <Table title="Search and type" rows={SITE} />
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
              <td className="dim max-sm:block max-sm:!border-0 max-sm:!py-0">{r.licence}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
