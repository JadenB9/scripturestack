/**
 * The Bible texts on the site. All five are in the public domain and ship with
 * the site (data/text), so nothing here talks to another service.
 */

export const TRANSLATIONS = [
  { id: "BSB", name: "Berean Standard Bible", year: "2023" },
  { id: "KJV", name: "King James Version", year: "1769 text" },
  { id: "ASV", name: "American Standard Version", year: "1901" },
  { id: "WEB", name: "World English Bible", year: "2020" },
  { id: "YLT", name: "Young's Literal Translation", year: "1898" },
] as const;

export type TranslationId = (typeof TRANSLATIONS)[number]["id"];

export const DEFAULT_TRANSLATION: TranslationId = "BSB";
export const TRANSLATION_IDS: TranslationId[] = TRANSLATIONS.map((t) => t.id);

// Links and saved settings from before the site changed texts.
const RENAMED: Record<string, TranslationId> = { ESV: "BSB", BBE: "YLT" };

export function parseTranslation(id: string | null | undefined): TranslationId | null {
  if (!id) return null;
  const up = id.toUpperCase();
  return TRANSLATION_IDS.find((t) => t === up) ?? RENAMED[up] ?? null;
}

export function translationName(id: TranslationId): string {
  return TRANSLATIONS.find((t) => t.id === id)!.name;
}

export type DiffToken = { text: string; differs: boolean };

/**
 * Word-level diff of `other` against `base` using a longest-common-subsequence
 * table, so one inserted word doesn't mark the rest of the verse as changed.
 * Comparison ignores case and punctuation. Verses are short, so O(n*m) is fine.
 */
export function diffWords(base: string, other: string): DiffToken[] {
  const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  const a = base.split(/\s+/).filter(Boolean).map(norm);
  const words = other.split(/\s+/).filter(Boolean);
  const b = words.map(norm);

  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const out: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (j < b.length) {
    if (i < a.length && a[i] === b[j]) {
      out.push({ text: words[j], differs: false });
      i++;
      j++;
    } else if (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1]) {
      i++;
    } else {
      out.push({ text: words[j], differs: b[j] !== "" });
      j++;
    }
  }
  return out;
}
