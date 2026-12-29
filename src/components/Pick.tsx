"use client";

import { keyboardOpen } from "@/lib/screen";

/** A labelled drop-down for the filter rows. */
export function Pick<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<readonly [T, string]>;
}) {
  return (
    <label className="small">
      <span className="block">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="mt-1 h-(--tap) max-w-[12rem]">
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** With a keyboard over the lower half, what is found shows best under a field at the top. */
function toTheTop(field: HTMLElement) {
  if (!keyboardOpen()) return;
  const by = field.getBoundingClientRect().top - (window.visualViewport?.offsetTop ?? 0) - 40;
  if (Math.abs(by) > 8) window.scrollBy({ top: by });
}

export function SearchField({
  label = "Search",
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="small max-sm:w-full">
      <span className="block">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          toTheTop(e.target);
        }}
        // The list is there already, so the key only has to put the keyboard away.
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        className="mt-1 h-(--tap) w-full sm:w-52"
      />
    </label>
  );
}
