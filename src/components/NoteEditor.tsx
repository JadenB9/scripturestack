"use client";

import { useId, useState } from "react";
import {
  ANN_COLORS,
  ANN_TYPES,
  type Annotation,
  type AnnotationType,
  createAnnotation,
  getAllTags,
  updateAnnotation,
} from "@/lib/annotations";

const SUGGESTED_TAGS = ["sermon prep", "memorize", "question", "key verse", "cross-ref", "prayer"];

type Props = {
  at: { book: string; chapter: number; verse: number };
  /** Set to change a note that exists */
  editing?: Annotation;
  onDone: () => void;
};

export function NoteEditor({ at, editing, onDone }: Props) {
  const [text, setText] = useState(editing?.text ?? "");
  const [type, setType] = useState<AnnotationType>(editing?.type ?? "note");
  const [color, setColor] = useState(editing?.color ?? "yellow");
  const [tags, setTags] = useState((editing?.tags ?? []).join(", "));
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
    if (editing) updateAnnotation(editing.id, fields);
    else createAnnotation({ ...at, ...fields });
    onDone();
  };

  const addTag = (tag: string) => {
    const list = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!list.includes(tag)) setTags([...list, tag].join(", "));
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
        onChange={(e) => setText(e.target.value)}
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
          onChange={(e) => setTags(e.target.value)}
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
        <button type="button" onClick={onDone} className="btn">
          Cancel
        </button>
      </div>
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
    <div role="group" aria-label="Colour" className="flex">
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
