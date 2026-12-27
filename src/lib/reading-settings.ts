"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_TRANSLATION, parseTranslation, type TranslationId } from "./translations";

export type FontSize = "sm" | "md" | "lg" | "xl";
export const FONT_SIZES: FontSize[] = ["sm", "md", "lg", "xl"];
export const FONT_PX: Record<FontSize, number> = { sm: 16, md: 18.5, lg: 21, xl: 25 };

export type ReadingSettings = {
  size: FontSize;
  translation: TranslationId;
  byVerse: boolean;
  numbers: boolean;
  notes: boolean;
  redLetters: boolean;
};

const SIZE_KEY = "ss-font-size";
const TRANSLATION_KEY = "ss-translation";
const LAYOUT_KEY = "ss-reading";

export const DEFAULTS: ReadingSettings = {
  size: "md",
  translation: DEFAULT_TRANSLATION,
  byVerse: false,
  numbers: true,
  notes: true,
  redLetters: true,
};

function read(): ReadingSettings {
  try {
    const size = localStorage.getItem(SIZE_KEY) as FontSize;
    const layout = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? "{}") ?? {};
    const flag = (k: "byVerse" | "numbers" | "notes" | "redLetters") =>
      typeof layout[k] === "boolean" ? layout[k] : DEFAULTS[k];
    return {
      size: FONT_SIZES.includes(size) ? size : DEFAULTS.size,
      translation: parseTranslation(localStorage.getItem(TRANSLATION_KEY)) ?? DEFAULTS.translation,
      byVerse: flag("byVerse"),
      numbers: flag("numbers"),
      notes: flag("notes"),
      redLetters: flag("redLetters"),
    };
  } catch {
    return DEFAULTS;
  }
}

/** Kept in this browser. `ready` is false until they have been read. */
export function useReadingSettings() {
  const [settings, set] = useState(DEFAULTS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    set(read());
    setReady(true);
  }, []);
  const change = useCallback((patch: Partial<ReadingSettings>) => {
    set((old) => {
      const next = { ...old, ...patch };
      try {
        const { size, translation, ...layout } = next;
        localStorage.setItem(SIZE_KEY, size);
        localStorage.setItem(TRANSLATION_KEY, translation);
        localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
      } catch {
        // Not saved; it still applies to this visit.
      }
      return next;
    });
  }, []);
  return { settings, change, ready };
}
