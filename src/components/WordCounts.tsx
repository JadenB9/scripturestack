"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BOOKS, BOOKS_BY_NAME } from "@/lib/data/books";
import { DOCTRINES } from "@/lib/data/doctrines";
import { readHref, refLabel } from "@/lib/reference";
import { useJson } from "@/lib/use-json";
import { DotTable } from "./DotTable";
import { smoothly } from "./steps";
import { Marked } from "./Marked";
import { Pick } from "./Pick";

type Sample = { chapter: number; verse: number; text: string; matchedKeyword?: string };
type Words = {
  book: string;
  totalWords: number;
  totalVerses: number;
  words: Array<{ word: string; count: number; sample: Sample[] }>;
};
type Across = {
  books: string[];
  rows: Array<{ word: string; cells: Array<{ book: string; count: number; perThousand: number }> }>;
};
type Subjects = {
  doctrines: Array<{ id: string; label: string }>;
  rows: Array<{
    book: string;
    cells: Array<{ doctrineId: string; rawCount: number; perThousand: number; sample: Sample[] }>;
  }>;
};
type Part = "ALL" | "OT" | "NT";

const n = (x: number) => x.toLocaleString("en-US");
/** The word as the text spells it: names keep their capital. */
function spelled(word: string, sample: Sample[]) {
  const forms = sample.flatMap((s) => s.text.match(new RegExp(`\\b${word}\\b`, "gi")) ?? []);
  if (!forms.length || forms.some((f) => f === word)) return word;
  return word[0].toUpperCase() + word.slice(1);
}
const times = (x: number) => (x === 1 ? "once" : `${n(x)} times`);

export function WordCounts() {
  const [tab, setTab] = useState<"words" | "subjects">("words");
  return (
    <>
      <div role="tablist" aria-label="What to count" className="choices mb-7 border-b">
        {(
          [
            ["words", "Words"],
            ["subjects", "Subjects in the New Testament"],
          ] as const
        ).map(([id, name]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {name}
          </button>
        ))}
      </div>
      {tab === "words" ? <Words /> : <SubjectTable />}
    </>
  );
}

function Words() {
  const [book, setBook] = useState("Psalms");
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("150");
  const [word, setWord] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const verses = useRef<HTMLElement>(null);
  const chapters = BOOKS_BY_NAME.get(book)!.chapters;
  const { data, failed, retry } = useJson<Words>(
    `/api/analytics/frequency?book=${encodeURIComponent(book)}&from=${from}&to=${to}`,
  );
  const list = data?.words.slice(0, all ? 60 : 25) ?? [];
  const open = data?.words.find((w) => w.word === word) ?? data?.words[0];
  const options = Array.from({ length: chapters }, (_, i) => [String(i + 1), String(i + 1)] as const);

  return (
    <>
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <Pick
          label="Book"
          value={book}
          onChange={(b) => {
            setBook(b);
            setFrom("1");
            setTo(String(BOOKS_BY_NAME.get(b)!.chapters));
            setWord(null);
          }}
          options={BOOKS.map((b) => [b.name, b.name] as const)}
        />
        <Pick
          label="From chapter"
          value={from}
          onChange={(v) => (setFrom(v), Number(v) > Number(to) && setTo(v))}
          options={options}
        />
        <Pick
          label="To chapter"
          value={to}
          onChange={(v) => (setTo(v), Number(v) < Number(from) && setFrom(v))}
          options={options}
        />
        {data && (
          <p className="dim num min-h-(--tap) content-center">
            {n(data.totalWords)} words in {n(data.totalVerses)} verses
          </p>
        )}
      </div>

      {!data && <Wait failed={failed} retry={retry} />}
      {data && !data.words.length && (
        <p className="mt-6">Every word in that stretch is too common to count. Take in more chapters.</p>
      )}
      {open && data && (
        <div className="mt-7 grid gap-x-14 gap-y-8 md:grid-cols-2">
          <div>
            <ul>
              {list.map((w) => (
                <li key={w.word}>
                  <button
                    aria-pressed={w === open}
                    onClick={() => {
                      setWord(w.word);
                      if (window.innerWidth < 768) verses.current?.scrollIntoView();
                    }}
                    className="grid min-h-[34px] w-full pointer-coarse:min-h-(--tap) grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-left hover:text-[var(--red)] aria-pressed:text-[var(--red)] max-md:min-h-(--tap)"
                  >
                    <span className="serif truncate text-[1.1rem]">{spelled(w.word, w.sample)}</span>
                    <span className="h-2.5 bg-current" style={{ width: `${(w.count / data.words[0].count) * 100}%` }} />
                    <span className="num text-right">{n(w.count)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!all && data.words.length > list.length && (
              <button className="btn mt-4" onClick={() => setAll(true)}>
                Show {data.words.length - list.length} more
              </button>
            )}
          </div>
          <section ref={verses} aria-live="polite">
            <h2 className="h2">
              “{spelled(open.word, open.sample)}” is used {times(open.count)}
            </h2>
            <Verses book={data.book} sample={open.sample} word={open.word} />
          </section>
        </div>
      )}
      {data && data.words.length > 0 && (
        <AcrossBooks words={data.words.slice(0, 10).map((w) => [w.word, spelled(w.word, w.sample)])} />
      )}
    </>
  );
}

function AcrossBooks({ words }: { words: Array<[word: string, spelling: string]> }) {
  const [part, setPart] = useState<Part>("NT");
  const [typed, setTyped] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const wanted = [...added, ...words.map(([w]) => w).filter((w) => !added.includes(w))];
  const spelling = new Map(words);
  const { data, failed, retry } = useJson<Across>(
    `/api/analytics/frequency/heatmap?words=${wanted.map(encodeURIComponent).join(",")}&testament=${part}`,
  );
  return (
    <section className="mt-14">
      <h2 className="h2">The same words in other books</h2>
      <p className="dim mt-1 max-w-[60ch]">
        A bigger circle means the word takes up more of that book, so short and long books can be compared.
      </p>
      <div className="mb-4 mt-4 flex flex-wrap items-end gap-x-5 gap-y-3">
        <Pick
          label="Books"
          value={part}
          onChange={setPart}
          options={[
            ["NT", "New Testament"],
            ["OT", "Old Testament"],
            ["ALL", "All 66"],
          ]}
        />
        <form
          className="flex items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const w = typed.trim().toLowerCase();
            if (w) setAdded([w, ...added.filter((x) => x !== w)].slice(0, 10));
            setTyped("");
          }}
        >
          <label className="small">
            <span className="block">Add a word</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value.replace(/[^A-Za-z-]/g, ""))}
              maxLength={40}
              enterKeyHint="done"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="mt-1 h-(--tap) w-40"
            />
          </label>
          <button className="btn -ml-px h-(--tap)">Add</button>
        </form>
      </div>
      {data ? (
        <DotTable
          caption="How often each word is used in each book"
          columns={data.books}
          rows={data.rows.map((r) => ({
            name: spelling.get(r.word) ?? r.word,
            dots: r.cells.map((c) => ({
              value: c.perThousand,
              title: `${r.word} in ${c.book}: ${c.count ? `${times(c.count)}, ${c.perThousand.toFixed(1)} in every 1,000 words` : "never"}`,
            })),
          }))}
        />
      ) : (
        <Wait failed={failed} retry={retry} />
      )}
    </section>
  );
}

function SubjectTable() {
  const { data, failed, retry } = useJson<Subjects>("/api/analytics/doctrine-map");
  const [sort, setSort] = useState("");
  const [picked, setPicked] = useState("Galatians|Law & Works");
  const verses = useRef<HTMLElement>(null);
  if (!data) return <Wait failed={failed} retry={retry} />;

  const at = data.doctrines.findIndex((d) => d.id === sort);
  const rows = at < 0 ? data.rows : [...data.rows].sort((a, b) => b.cells[at].perThousand - a.cells[at].perThousand);
  const [book, label] = picked.split("|");
  const cell = data.rows.find((r) => r.book === book)!.cells[data.doctrines.findIndex((d) => d.label === label)];
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[auto_minmax(0,1fr)]">
      <div className="min-w-0">
        <Pick
          label="Order"
          value={sort}
          onChange={setSort}
          options={[
            ["", "As in the Bible"],
            ...data.doctrines.map((d) => [d.id, `Most ${d.label.toLowerCase()}`] as const),
          ]}
        />
        <div className="mt-4">
          <DotTable
            caption="How often each subject comes up in each New Testament book"
            columns={data.doctrines.map((d) => d.label)}
            rows={rows.map((r) => ({
              name: r.book,
              dots: r.cells.map((c, i) => ({
                value: c.perThousand,
                title: `${data.doctrines[i].label} in ${r.book}: ${c.perThousand.toFixed(1)} in every 1,000 words`,
              })),
            }))}
            picked={picked}
            onPick={(b, d) => {
              setPicked(`${b}|${d}`);
              if (window.innerWidth < 1024) verses.current?.scrollIntoView({ behavior: smoothly() });
            }}
          />
        </div>
      </div>
      <section ref={verses} aria-live="polite" className="scroll-mt-4">
        <h2 className="h2">
          {label} in {book}
        </h2>
        <p className="dim">
          {cell.rawCount
            ? `Its words come up ${times(cell.rawCount)}, ${cell.perThousand.toFixed(1)} in every 1,000.`
            : "None of its words are used in this book."}
        </p>
        <p className="small dim">Counted for it: {DOCTRINES.find((d) => d.label === label)!.keywords.join(", ")}.</p>
        <Verses book={book} sample={cell.sample} />
      </section>
    </div>
  );
}

function Verses({ book, sample, word }: { book: string; sample: Sample[]; word?: string }) {
  return (
    <ul className="mt-2">
      {sample.map((s) => {
        const at = { book, chapter: s.chapter, verse: s.verse };
        return (
          <li key={`${s.chapter}:${s.verse}`} className="border-t py-3">
            <Link href={readHref(at)} className="link tap">
              {refLabel(at)}
            </Link>
            <p className="serif text-[1.08rem] leading-[1.5]">
              <Marked text={s.text} words={[word ?? s.matchedKeyword ?? ""].filter(Boolean)} />
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Wait({ failed, retry }: { failed: boolean; retry: () => void }) {
  return failed ? (
    <p className="mt-6">
      The counts didn’t load.{" "}
      <button className="link" onClick={retry}>
        Try again
      </button>
    </p>
  ) : (
    <p className="faint mt-6">Counting</p>
  );
}
