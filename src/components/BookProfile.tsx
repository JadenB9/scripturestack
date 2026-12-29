"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BOOKS } from "@/lib/data/books";
import { readHref, refLabel } from "@/lib/reference";
import { useJson } from "@/lib/use-json";
import { Pick } from "./Pick";
import { Chevron, smoothly } from "./steps";

type Chapter = {
  chapter: number;
  sentiment: number;
  warm: number;
  dark: number;
  contentType: { narrative: number; discourse: number; poetry: number };
  sampleFirstVerse: string;
  verseCount: number;
};
type Profile = { book: string; chapters: Chapter[] };
type View = "texture" | "tone";

const H = 260;
const url = (book: string) => `/api/analytics/character?book=${encodeURIComponent(book)}`;
const KINDS = [
  ["narrative", "Story", "var(--ink)"],
  ["discourse", "Speech or letter", "var(--ink-3)"],
  ["poetry", "Poetry", "var(--red)"],
] as const;

export function BookProfile() {
  const [book, setBook] = useState("Psalms");
  const [other, setOther] = useState("");
  const [view, setView] = useState<View>("tone");
  const [at, setAt] = useState(0);
  const chart = useRef<HTMLDivElement>(null);
  const { data, failed, retry } = useJson<Profile>(url(book));
  const second = useJson<Profile>(other && view === "tone" ? url(other) : null).data;

  const count = Math.max(data?.chapters.length ?? 1, second?.chapters.length ?? 0);
  const step = Math.max(5, Math.min(40, 960 / count));
  const gap = step > 12 ? 3 : 1;
  const width = Math.ceil(count * step);
  // Warm words go up from the middle and dark words down, as so many in a verse.
  const mid = H / 2;
  const most = Math.max(
    ...[data, second].flatMap((p) => p?.chapters.map((c) => Math.max(c.warm, c.dark) / c.verseCount) ?? []),
    0.1,
  );
  const tall = (n: number, c: Chapter) => (n / c.verseCount / most) * mid;
  const outline = (p: Profile, side: "warm" | "dark") =>
    p.chapters
      .map(
        (c, i) =>
          `${i ? "L" : "M"}${i * step} ${side === "warm" ? mid - tall(c.warm, c) : mid + tall(c.dark, c)}h${step - gap}`,
      )
      .join("");
  const chapter = data?.chapters[at] ?? data?.chapters[0];
  /** The bars are thinner than a thumb, so there are buttons to go on by one. */
  const go = (i: number) => {
    setAt(i);
    const el = chart.current;
    if (el) el.scrollTo({ left: i * step - el.clientWidth / 2, behavior: smoothly() });
  };
  const every = count > 60 ? 10 : count > 24 ? 5 : 1;

  return (
    <>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <Pick
          label="Book"
          value={book}
          onChange={(b) => (setBook(b), setAt(0))}
          options={BOOKS.map((b) => [b.name, b.name] as const)}
        />
        {view === "tone" && (
          <Pick
            label="Compare with"
            value={other}
            onChange={setOther}
            options={[["", "Nothing"], ...BOOKS.filter((b) => b.name !== book).map((b) => [b.name, b.name] as const)]}
          />
        )}
        <div className="choices ml-auto max-sm:ml-0" role="tablist" aria-label="What to show">
          <button role="tab" aria-selected={view === "tone"} onClick={() => setView("tone")}>
            Warm and dark words
          </button>
          <button role="tab" aria-selected={view === "texture"} onClick={() => setView("texture")}>
            Story, speech and poetry
          </button>
        </div>
      </div>

      {!data && (
        <p className="mt-8">
          {failed ? (
            <>
              The book didn’t load.{" "}
              <button className="link" onClick={retry}>
                Try again
              </button>
            </>
          ) : (
            <span className="faint">Counting</span>
          )}
        </p>
      )}
      {data && chapter && (
        <>
          <div ref={chart} className="mt-8 overflow-x-auto">
            <svg width={width + 2} height={H + 24} viewBox={`0 0 ${width + 2} ${H + 24}`} className="block">
              {data.chapters.map((c, i) => {
                const x = i * step;
                const label = `Chapter ${c.chapter}`;
                return (
                  <g
                    key={c.chapter}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    aria-pressed={c === chapter}
                    className="cursor-pointer"
                    onClick={() => setAt(i)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)}
                    onFocus={() => setAt(i)}
                  >
                    <rect x={x} width={step} height={H} fill={c === chapter ? "var(--rule)" : "transparent"} />
                    {view === "tone" ? (
                      <>
                        <rect
                          x={x}
                          width={step - gap}
                          y={mid - tall(c.warm, c)}
                          height={tall(c.warm, c)}
                          fill="var(--red)"
                        />
                        <rect x={x} width={step - gap} y={mid} height={tall(c.dark, c)} fill="var(--ink)" />
                      </>
                    ) : (
                      KINDS.map(([kind, , fill], k) => {
                        const before = KINDS.slice(0, k).reduce((sum, [b]) => sum + c.contentType[b], 0);
                        return (
                          <rect
                            key={kind}
                            x={x}
                            width={step - gap}
                            y={H - ((before + c.contentType[kind]) / 100) * H}
                            height={(c.contentType[kind] / 100) * H}
                            fill={fill}
                          />
                        );
                      })
                    )}
                  </g>
                );
              })}
              {view === "tone" && <path d={`M0 ${mid}H${width}`} stroke="var(--ink)" />}
              {view === "tone" && second && (
                <path
                  d={outline(second, "warm") + outline(second, "dark")}
                  fill="none"
                  stroke="var(--g-gospel)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  className="pointer-events-none"
                />
              )}
              {Array.from({ length: count }, (_, i) => i + 1)
                .filter((c) => c === 1 || c % every === 0)
                .map((c) => (
                  <text
                    key={c}
                    x={step >= 14 || (c > 1 && c < count) ? (c - 1) * step + (step - gap) / 2 : c === 1 ? 0 : width}
                    y={H + 18}
                    textAnchor={step >= 14 || (c > 1 && c < count) ? "middle" : c === 1 ? "start" : "end"}
                    fontSize="12.5"
                    fill="var(--ink-2)"
                  >
                    {c}
                  </text>
                ))}
            </svg>
          </div>
          <ul className="small dim mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {(view === "tone"
              ? ([
                  ["", "Warm words in a verse", "var(--red)"],
                  ["", "Dark words in a verse", "var(--ink)"],
                  ...(second ? [["", other, "var(--g-gospel)"] as const] : []),
                ] as const)
              : KINDS
            ).map(([, name, fill]) => (
              <li key={name} className="flex items-center gap-1.5">
                <svg width="10" height="10" aria-hidden="true">
                  <rect width="10" height="10" fill={fill} />
                </svg>
                {name}
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden gap-2 pointer-coarse:flex">
            {([-1, 1] as const).map((d) => {
              const to = data.chapters.indexOf(chapter) + d;
              return (
                <button
                  key={d}
                  className="btn w-14"
                  disabled={!data.chapters[to]}
                  onClick={() => go(to)}
                  aria-label={d < 0 ? "Chapter before" : "Chapter after"}
                >
                  <Chevron back={d < 0} />
                </button>
              );
            })}
          </div>
          <section className="mt-6 max-w-[46rem] border-t pt-4 pointer-coarse:mt-4" aria-live="polite">
            <p>
              <Link href={readHref({ book, chapter: chapter.chapter })} className="link tap">
                {refLabel({ book, chapter: chapter.chapter })}
              </Link>
              <span className="dim num">
                {", "}
                {view === "tone"
                  ? `${chapter.warm} warm and ${chapter.dark} dark words in ${chapter.verseCount} verses`
                  : KINDS.filter(([k]) => chapter.contentType[k])
                      .map(([k, name]) => `${name.toLowerCase()} ${chapter.contentType[k]}%`)
                      .join(", ")}
              </span>
            </p>
            <p className="serif mt-1 text-[1.15rem] leading-[1.5]">{chapter.sampleFirstVerse}</p>
          </section>
          <p className="small dim mt-6 max-w-[62ch]">
            {view === "tone"
              ? "Warm words are ones like love, joy, mercy and light. Dark words are ones like death, wrath, sin and grief. It is only a count: “do not fear” still counts as dark."
              : "Poetry is what the Berean Standard Bible sets in verse lines, and speech is what stands between quotation marks. The New Testament letters count as speech."}
          </p>
        </>
      )}
    </>
  );
}
