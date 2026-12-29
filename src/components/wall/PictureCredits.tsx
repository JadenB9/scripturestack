import { WALL_EVENTS } from "@/lib/data/wall";
import PICTURES from "@/lib/data/wall/pictures.json";
import type { Picture } from "@/lib/data/wall/types";

/** Who made each picture on the timeline, and on what terms it is used. */
export function PictureCredits() {
  const all = PICTURES as Record<string, Picture>;
  const rows = WALL_EVENTS.filter((e) => all[e.id]).map((e) => ({ id: e.id, name: e.name, p: all[e.id] }));
  const free = rows.filter((r) => /public domain|CC0/i.test(r.p.license)).length;
  return (
    <section id="timeline-pictures" className="mb-10 scroll-mt-4">
      <h2 className="h2 mb-1">Pictures on the timeline</h2>
      <p className="mb-2 max-w-[42rem]">
        {rows.length} pictures, all from Wikimedia Commons. {free} are in the public domain or given away with CC0. The
        others are under Creative Commons licenses that ask for the maker’s name. All were made smaller, and those marked
        as cropped were cut. Pictures under CC BY-SA stay under that license.
      </p>
      <p className="mb-2 max-w-[42rem]">
        The widths of the empires follow Rein Taagepera’s estimates of how much land they held, as listed on{" "}
        <a className="link" href="https://en.wikipedia.org/wiki/List_of_largest_empires" target="_blank" rel="noreferrer">
          Wikipedia
        </a>
        . Smaller and very old states are drawn by eye.
      </p>
      <details>
        <summary className="link inline-block cursor-pointer py-2">Every picture, its maker and its license</summary>
        <ol className="small mt-2 md:columns-2 md:gap-x-10">
          {rows.map(({ id, name, p }) => (
            <li key={id} className="mb-2 break-inside-avoid">
              {name}:{" "}
              <a className="link" href={p.page} target="_blank" rel="noreferrer">
                {p.title}
              </a>
              , {[p.author, p.made].filter(Boolean).join(", ")}.{" "}
              {p.licenseUrl ? (
                <a className="link" href={p.licenseUrl} target="_blank" rel="noreferrer">
                  {p.license === "public domain" ? "Public domain" : p.license}
                </a>
              ) : p.license === "public domain" ? (
                "Public domain"
              ) : (
                p.license
              )}
              {p.cropped ? ", cropped." : "."}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
