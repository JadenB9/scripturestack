"use client";

import { useState } from "react";

export type Dot = { value: number; title: string };

const R = 11;

/** A table of circles: the bigger the circle, the more often. */
export function DotTable({
  caption,
  columns,
  rows,
  picked,
  onPick,
}: {
  caption: string;
  columns: string[];
  rows: Array<{ name: string; dots: Dot[] }>;
  picked?: string;
  onPick?: (row: string, column: string) => void;
}) {
  /** A title shows under a mouse only. Where a circle leads nowhere, a tap says it. */
  const [said, setSaid] = useState("");
  const most = Math.max(...rows.flatMap((r) => r.dots.map((d) => d.value)), 0.001);
  return (
    <>
      <div className="relative overflow-x-auto" tabIndex={0} role="group" aria-label={caption}>
        <table className="border-collapse">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <td />
              {columns.map((c) => (
                <th key={c} scope="col" className="h-32 min-w-[24px] p-0 align-bottom font-normal">
                  <span className="serif inline-block whitespace-nowrap pb-1 text-[0.9rem] leading-none [writing-mode:vertical-rl] [transform:rotate(180deg)]">
                    {c}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-t">
                <th
                  scope="row"
                  className="serif sticky left-0 whitespace-nowrap bg-[var(--paper)] pr-4 text-left font-normal"
                >
                  {row.name}
                </th>
                {row.dots.map((dot, i) => {
                  const circle = (
                    <svg
                      width={R * 2}
                      height={R * 2}
                      viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`}
                      className="mx-auto block"
                      aria-hidden="true"
                    >
                      {dot.value > 0 && (
                        <circle r={Math.max(1, (R - 0.5) * Math.sqrt(dot.value / most))} fill="currentColor" />
                      )}
                    </svg>
                  );
                  const on = picked === `${row.name}|${columns[i]}`;
                  return (
                    <td key={columns[i]} title={dot.title} className="p-0">
                      {onPick ? (
                        <button
                          aria-label={dot.title}
                          aria-pressed={on}
                          className={`block w-full min-w-[40px] py-1.5 hover:text-[var(--red)] pointer-coarse:min-w-11 pointer-coarse:py-[11px] ${on ? "red" : ""}`}
                          onClick={() => onPick(row.name, columns[i])}
                        >
                          {circle}
                        </button>
                      ) : (
                        <span
                          className={`block py-1.5 hover:text-[var(--red)] ${said === dot.title ? "red" : ""}`}
                          onClick={() => setSaid(dot.title)}
                        >
                          {circle}
                          <span className="sr-only">{dot.title}</span>
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!onPick && (
        <p
          className="small dim hidden bg-[var(--paper)] py-2 pointer-coarse:sticky pointer-coarse:bottom-0 pointer-coarse:block"
          role="status"
        >
          {said ? `${said}.` : "Tap a circle for its number."}
        </p>
      )}
    </>
  );
}
