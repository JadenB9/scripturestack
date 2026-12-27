const STORAGE_KEY = "ss-last-read";

export type LastRead = { book: string; chapter: number; verse?: number; ts: number };

export function recordLastRead(entry: LastRead) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Private windows may refuse; the page works without it.
  }
}

export function getLastRead(): LastRead | null {
  try {
    const last = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return typeof last?.book === "string" && Number.isInteger(last.chapter) ? last : null;
  } catch {
    return null;
  }
}
