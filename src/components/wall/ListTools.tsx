"use client";

import { useEffect, useState } from "react";
import { SearchField } from "../Pick";

const BOXES = [
  ["bible", "The Bible"],
  ["church", "The church"],
  ["world", "The world"],
  ["covenant", "Covenants"],
] as const;

/** Search and switches for the list. The rows come from the server; this only hides and shows them. */
export function ListTools({ total }: { total: number }) {
  const [query, setQuery] = useState("");
  const [mainOnly, setMainOnly] = useState(false);
  const [show, setShow] = useState({ bible: true, church: true, world: true, covenant: true });
  const [count, setCount] = useState(total);

  useEffect(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const section of document.querySelectorAll<HTMLElement>("[data-period]")) {
      let any = false;
      for (const row of section.querySelectorAll<HTMLElement>("[data-row]")) {
        const kind = row.dataset.row as keyof typeof show;
        const on =
          show[kind] &&
          !(show.covenant && row.dataset.same) &&
          (!mainOnly || row.dataset.main !== undefined) &&
          (!words.length || words.every((w) => row.textContent!.toLowerCase().includes(w)));
        row.hidden = !on;
        if (on) (any = true), n++;
      }
      section.hidden = !any;
    }
    setCount(n);
  }, [query, mainOnly, show]);

  return (
    <div className="no-print mb-8">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <SearchField value={query} onChange={setQuery} />
        {BOXES.map(([key, name]) => (
          <label key={key} className="flex min-h-[40px] cursor-pointer items-center gap-2">
            <input type="checkbox" checked={show[key]} onChange={(e) => setShow({ ...show, [key]: e.target.checked })} />
            {name}
          </label>
        ))}
        <label className="flex min-h-[40px] cursor-pointer items-center gap-2">
          <input type="checkbox" checked={mainOnly} onChange={(e) => setMainOnly(e.target.checked)} />
          Main events only
        </label>
      </div>
      <p className="small dim mt-2" role="status">
        {count ? `${count} entries` : "Nothing matches. "}
        {!count && (
          <button
            className="link"
            onClick={() => {
              setQuery("");
              setMainOnly(false);
              setShow({ bible: true, church: true, world: true, covenant: true });
            }}
          >
            Show everything
          </button>
        )}
      </p>
    </div>
  );
}
