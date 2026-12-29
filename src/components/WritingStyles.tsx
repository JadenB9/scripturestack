"use client";

import { useState } from "react";
import { AUTHORS, RADAR_AXES, STYLE_TEST } from "@/lib/data/authors";
import type { Metrics } from "@/lib/style";

type Ranked = { id: string; name: string; similarity: number; signature: string };
type Answer = { rawMetrics: Metrics; ranked: Ranked[] };

const SAMPLES = [
  ["Hebrews 11", "Hebrews/11"],
  ["Jude", "Jude/1"],
] as const;

export function WritingStyles() {
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const compare = async (passage: string) => {
    if (passage.trim().length < 20) return setProblem("Paste at least a sentence or two.");
    setProblem("");
    setBusy(true);
    try {
      const res = await fetch("/api/analytics/authorship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: passage.trim() }),
      });
      if (!res.ok) throw new Error();
      setAnswer(await res.json());
    } catch {
      setProblem("That didn’t go through. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const sample = async (path: string) => {
    setProblem("");
    try {
      const res = await fetch(`/api/read/${path}`);
      if (!res.ok) throw new Error();
      const chapter: { verses: Array<{ text: string }> } = await res.json();
      const passage = chapter.verses.map((v) => v.text).join(" ");
      setText(passage);
      compare(passage);
    } catch {
      setProblem("That chapter didn’t load. Try again in a moment.");
    }
  };

  const rows = [
    ...AUTHORS.map((a) => ({ id: a.id, name: a.name, metrics: a.metrics })),
    ...(answer ? [{ id: "", name: "Your passage", metrics: answer.rawMetrics }] : []),
  ];

  return (
    <>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Six measures of seven writers">
        <table className="table min-w-[820px]">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 bg-[var(--paper)]">
                Writer
              </th>
              {RADAR_AXES.map((m) => (
                <th key={m.key} scope="col">
                  {m.label}
                  <span className="dim block font-normal">{m.unit}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className={r.id ? "" : "red"}>
                <th scope="row" className="serif sticky left-0 bg-[var(--paper)] !border-b-[var(--rule)] !text-[1.15rem] !font-normal">
                  {r.name}
                </th>
                {RADAR_AXES.map(({ key }) => {
                  const values = AUTHORS.map((a) => a.metrics[key]);
                  const most = Math.max(...values);
                  const v = r.metrics[key];
                  return (
                    <td key={key}>
                      <span className={`num ${v === most ? "font-semibold" : ""}`}>{v.toFixed(1)}</span>
                      <svg
                        viewBox="0 0 100 8"
                        preserveAspectRatio="none"
                        className="mt-1 block h-2 w-full max-w-[7rem]"
                        aria-hidden="true"
                      >
                        <path d="M0 4H100" stroke="var(--rule-2)" vectorEffect="non-scaling-stroke" />
                        <path
                          d={`M${Math.min(98.5, (v / most) * 98.5)} 0V8`}
                          stroke="currentColor"
                          strokeWidth="3"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="mt-8 grid gap-x-12 gap-y-4 md:grid-cols-2">
        {AUTHORS.map((a) => (
          <div key={a.id}>
            <dt className="serif text-[1.15rem]">
              {a.name}{" "}
              {a.books.length > 1 && (
                <span className="small dim font-[family-name:var(--sans)]">
                  {a.books.length > 5 ? `Romans to Philemon, ${a.books.length} letters` : a.books.join(", ")}
                </span>
              )}
            </dt>
            <dd className="dim">{a.signature}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-14">
        <h2 className="h2">Who does it sound like?</h2>
        <p className="dim mt-1 max-w-[62ch]">
          Paste a passage in English to see which of the seven uses small words like “and”, “for” and “but” most like
          it. It isn’t kept anywhere.
        </p>
        <div className="mt-5 grid gap-x-12 gap-y-6 md:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              compare(text);
            }}
          >
            <textarea
              aria-label="Passage"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={20000}
              rows={9}
              className="serif block w-full resize-y p-3 text-[1.08rem] leading-[1.5]"
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
              <button className="btn btn-main" disabled={busy}>
                {busy ? "Comparing" : "Compare"}
              </button>
              <span className="dim">or try</span>
              {SAMPLES.map(([name, path]) => (
                <button key={path} type="button" className="link min-h-(--tap)" onClick={() => sample(path)}>
                  {name}
                </button>
              ))}
            </div>
            {problem && (
              <p role="alert" className="red mt-2">
                {problem}
              </p>
            )}
          </form>
          <div aria-live="polite">
            {answer && (
              <>
                <h3 className="serif text-[1.5rem] leading-tight">
                  {answer.ranked[0].similarity < 0.2
                    ? `Not much like any of them, ${answer.ranked[0].name} the closest`
                    : `Most like ${answer.ranked[0].name}`}
                </h3>
                <table className="mt-3 w-full">
                  <tbody>
                    {answer.ranked.map((r, i) => (
                      <tr key={r.id} className={i ? "" : "red"}>
                        <th scope="row" className="serif w-24 py-1.5 text-left text-[1.1rem] font-normal">
                          {r.name}
                        </th>
                        <td>
                          <svg
                            viewBox="-100 0 200 10"
                            preserveAspectRatio="none"
                            className="block h-3 w-full"
                            aria-hidden="true"
                          >
                            <rect
                              x={Math.min(0, r.similarity * 100)}
                              width={Math.abs(r.similarity * 100)}
                              height="10"
                              fill="currentColor"
                            />
                            <path d="M0 0V10" stroke="var(--ink)" vectorEffect="non-scaling-stroke" />
                          </svg>
                        </td>
                        <td className="num w-14 text-right">{r.similarity.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="small dim mt-2">
                  1 is the same mix of small words, 0 is no likeness, and below 0 is the opposite.
                </p>
              </>
            )}
            <p className={`small dim max-w-[56ch] ${answer ? "mt-4" : ""}`}>
              How far to trust it: given a chapter it had not seen, it named the right writer {STYLE_TEST.right} times
              out of {STYLE_TEST.of}. It always names someone, even for a text none of the seven wrote, and a
              translation smooths over a good part of their style.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
