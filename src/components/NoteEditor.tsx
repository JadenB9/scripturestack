"use client";

import { useId, useState } from "react";
import {
  ANN_COLORS,
  ANN_TYPES,
  type Annotation,
  type AnnotationType,
  createAnnotation,
  getAllTags,
  NOT_SAVED,
  updateAnnotation,
} from "@/lib/annotations";

const SUGGESTED_TAGS = ["sermon prep", "memorize", "question", "key verse", "cross-ref", "prayer"];

type Place = { book: string; chapter: number; verse: number };
type Draft = { text: string; tags: string };

/**
 * What someone has typed and not saved yet, until the tab is closed. Picking
 * another verse or looking at another tab of the panel closes the editor.
 */
const draftKey = (at: Place, editing?: Annotation) =>
  `ss-draft ${editing?.id ?? `${at.book} ${at.chapter}:${at.verse}`}`;

export function readDraft(at: Place, editing?: Annotation): Draft | null {
  try {
    return JSON.parse(sessionStorage.getItem(draftKey(at, editing)) ?? "null");
  } catch {
    return null;
  }
}

function keepDraft(at: Place, editing: Annotation | undefined, draft: Draft | null) {
  try {
    if (draft) sessionStorage.setItem(draftKey(at, editing), JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey(at, editing));
  } catch {
    // Without storage the text lives as long as the editor.
  }
}

type Props = {
  at: Place;
  /** Set to change a note that exists */
  editing?: Annotation;
  onDone: () => void;
};

export function NoteEditor({ at, editing, onDone }: Props) {
  const [draft] = useState(() => readDraft(at, editing));
  const [text, setText] = useState(draft?.text ?? editing?.text ?? "");
  const [type, setType] = useState<AnnotationType>(editing?.type ?? "note");
  const [color, setColor] = useState(editing?.color ?? "yellow");
  const [tags, setTags] = useState(draft?.tags ?? (editing?.tags ?? []).join(", "));
  const [failed, setFailed] = useState(false);
  const [knownTags] = useState(() => [...new Set([...SUGGESTED_TAGS, ...getAllTags()])]);
  const id = useId();

  const save = () => {
    const clean = text.trim();
    if (!clean && !editing) return;
    const fields = {
      text: clean,
      type,
      color,
      tags: [
        ...new Set(
          tags
            .split(",")
            .map((t) => t.trim().replace(/^#/, ""))
            .filter(Boolean),
        ),
      ],
    };
    if (!(editing ? updateAnnotation(editing, fields) : createAnnotation({ ...at, ...fields }))) {
      setFailed(true);
      return;
    }
    leave();
  };

  /** Saved or canceled, so nothing is left to come back to. */
  const leave = () => {
    keepDraft(at, editing, null);
    onDone();
  };

  const change = (next: Draft) => {
    setText(next.text);
    setTags(next.tags);
    keepDraft(at, editing, next.text.trim() || editing ? next : null);
  };

  const addTag = (tag: string) => {
    const list = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!list.includes(tag)) change({ text, tags: [...list, tag].join(", ") });
  };

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          save();
        }
        if (e.key === "Escape") {
          e.stopPropagation();
          onDone();
        }
      }}
    >
      <textarea
        autoFocus
        rows={4}
        value={text}
        onChange={(e) => change({ text: e.target.value, tags })}
        aria-label="Note"
        placeholder="Write a note"
        className="w-full resize-y"
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="small flex items-center gap-2">
          Kind
          <select value={type} onChange={(e) => setType(e.target.value as AnnotationType)}>
            {ANN_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <Swatches value={color} onPick={setColor} />
      </div>
      <div>
        <label htmlFor={id} className="small">
          Tags, with commas between
        </label>
        <input
          id={id}
          type="text"
          value={tags}
          onChange={(e) => change({ text, tags: e.target.value })}
          autoComplete="off"
          autoCapitalize="none"
          enterKeyHint="done"
          className="w-full"
        />
        <p className="small faint mt-1">
          {knownTags.slice(0, 8).map((t) => (
            <button type="button" key={t} onClick={() => addTag(t)} className="link mr-3 inline-block py-1 pointer-coarse:py-3">
              {t}
            </button>
          ))}
        </p>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn btn-main" disabled={!text.trim() && !editing}>
          Save note
        </button>
        <button type="button" onClick={leave} className="btn">
          Cancel
        </button>
      </div>
      <p role="alert" className="empty:hidden">
        {failed && `${NOT_SAVED} Copy your note before you leave this page.`}
      </p>
    </form>
  );
}

const COLOR_NAMES = { yellow: "Yellow", blue: "Blue", green: "Green", purple: "Plum", red: "Rose" } as const;

export function Swatches({
  value,
  onPick,
}: {
  value: Annotation["color"] | null;
  onPick: (c: Annotation["color"]) => void;
}) {
  return (
    <div role="group" aria-label="Color" className="flex">
      {ANN_COLORS.map((c) => (
        <button
          type="button"
          key={c}
          onClick={() => onPick(c)}
          aria-label={COLOR_NAMES[c]}
          aria-pressed={value === c}
          title={COLOR_NAMES[c]}
          className="grid h-(--tap) w-9 shrink-0 place-items-center pointer-coarse:w-11"
        >
          <span
            className="block h-6 w-6 border"
            style={{
              background: `var(--hl-${c})`,
              borderColor: value === c ? "var(--ink)" : "var(--rule-2)",
              outline: value === c ? "1px solid var(--ink)" : "none",
            }}
          />
        </button>
      ))}
    </div>
  );
}
