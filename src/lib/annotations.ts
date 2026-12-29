/**
 * Notes and highlights, kept in this browser's localStorage. There is no
 * account and nothing is sent anywhere; export and import move them.
 * A highlight is an annotation without text.
 */

export type AnnotationType = "observation" | "interpretation" | "application" | "question" | "cross-ref" | "note";

export type AnnotationColor = "yellow" | "blue" | "green" | "purple" | "red";

export type Annotation = {
  id: string;
  deviceId: string;
  book: string;
  chapter: number;
  verse: number;
  type: AnnotationType;
  color: AnnotationColor;
  text: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
};

const DEVICE_ID_KEY = "ss-device-id";
const STORE_KEY = "ss-annotations-v1";

export const ANN_TYPES: { value: AnnotationType; label: string }[] = [
  { value: "observation", label: "Observation" },
  { value: "interpretation", label: "Interpretation" },
  { value: "application", label: "Application" },
  { value: "question", label: "Question" },
  { value: "cross-ref", label: "Cross-reference" },
  { value: "note", label: "Note" },
];

export const ANN_COLORS: AnnotationColor[] = ["yellow", "blue", "green", "purple", "red"];

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function getDeviceId(): string {
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = uuid();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

function readAll(): Annotation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as Annotation[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeAll(list: Annotation[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent("ss-annotations-updated"));
}

export function listAnnotations(): Annotation[] {
  return readAll().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function listForChapter(book: string, chapter: number): Annotation[] {
  return readAll().filter((a) => a.book === book && a.chapter === chapter);
}

export function listForVerse(book: string, chapter: number, verse: number): Annotation[] {
  return readAll()
    .filter((a) => a.book === book && a.chapter === chapter && a.verse === verse)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createAnnotation(input: Omit<Annotation, "id" | "deviceId" | "createdAt" | "updatedAt">): Annotation {
  const now = Date.now();
  const ann: Annotation = {
    ...input,
    id: uuid(),
    deviceId: getDeviceId(),
    createdAt: now,
    updatedAt: now,
  };
  const list = readAll();
  list.push(ann);
  writeAll(list);
  return ann;
}

export function updateAnnotation(id: string, patch: Partial<Annotation>): Annotation | null {
  const list = readAll();
  const idx = list.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  const merged = { ...list[idx], ...patch, id: list[idx].id, updatedAt: Date.now() };
  list[idx] = merged;
  writeAll(list);
  return merged;
}

export function deleteAnnotation(id: string): boolean {
  const list = readAll();
  const next = list.filter((a) => a.id !== id);
  if (next.length === list.length) return false;
  writeAll(next);
  return true;
}

export function getAllTags(): string[] {
  const set = new Set<string>();
  for (const a of readAll()) for (const t of a.tags) set.add(t);
  return Array.from(set).sort();
}

const label = (a: Annotation) => ANN_TYPES.find((t) => t.value === a.type)?.label ?? "Note";

export function exportAsText(): string {
  return listAnnotations()
    .map(
      (a) =>
        `[${a.book} ${a.chapter}:${a.verse}] ${a.text ? `${label(a)}: ${a.text}` : "Highlight"}` +
        (a.tags.length ? ` [${a.tags.join(", ")}]` : ""),
    )
    .join("\n");
}

export function exportAsMarkdown(): string {
  const grouped = new Map<string, Annotation[]>();
  for (const a of listAnnotations()) {
    const key = `${a.book} ${a.chapter}:${a.verse}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(a);
  }
  const lines: string[] = ["# ScriptureStack notes", ""];
  for (const [ref, anns] of grouped) {
    lines.push(`## ${ref}`, "");
    for (const a of anns) {
      lines.push(a.text ? `**${label(a)}:** ${a.text}` : `Highlighted (${a.color})`);
      if (a.tags.length) lines.push("", `Tags: ${a.tags.join(", ")}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

export function exportAsJSON(): string {
  return JSON.stringify(listAnnotations(), null, 2);
}

/**
 * Restore annotations from an exportAsJSON() file. Entries are checked field
 * by field (anything could be in a file) and merged by
 * id, keeping whichever copy was updated last.
 */
export function importFromJSON(raw: string): { added: number; updated: number; skipped: number } {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("Expected a list of annotations");

  const types = new Set<string>(ANN_TYPES.map((t) => t.value));
  const colors = new Set<string>(ANN_COLORS);
  const isPosInt = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n > 0;

  const list = readAll();
  const byId = new Map(list.map((a, i) => [a.id, i]));
  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const item of parsed as Array<Record<string, unknown>>) {
    const valid =
      item &&
      typeof item.id === "string" &&
      typeof item.book === "string" &&
      isPosInt(item.chapter) &&
      isPosInt(item.verse) &&
      types.has(item.type as string) &&
      colors.has(item.color as string) &&
      typeof item.text === "string" &&
      Array.isArray(item.tags) &&
      item.tags.every((t) => typeof t === "string") &&
      typeof item.createdAt === "number" &&
      typeof item.updatedAt === "number";
    if (!valid) {
      skipped++;
      continue;
    }
    const ann: Annotation = {
      id: item.id as string,
      deviceId: typeof item.deviceId === "string" ? item.deviceId : getDeviceId(),
      book: item.book as string,
      chapter: item.chapter as number,
      verse: item.verse as number,
      type: item.type as AnnotationType,
      color: item.color as AnnotationColor,
      text: item.text as string,
      tags: item.tags as string[],
      createdAt: item.createdAt as number,
      updatedAt: item.updatedAt as number,
    };
    const idx = byId.get(ann.id);
    if (idx === undefined) {
      byId.set(ann.id, list.length);
      list.push(ann);
      added++;
    } else if (ann.updatedAt > list[idx].updatedAt) {
      list[idx] = ann;
      updated++;
    } else {
      skipped++;
    }
  }

  if (added || updated) writeAll(list);
  return { added, updated, skipped };
}

export function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Safari asks first and only then reads the file, so its address has to stay for a while.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const isHighlight = (a: Annotation) => !a.text;

/** Colours a verse, changes its colour, or clears it when the colour is the same. */
export function toggleHighlight(at: { book: string; chapter: number; verse: number }, color: AnnotationColor) {
  const existing = listForVerse(at.book, at.chapter, at.verse).find(isHighlight);
  if (!existing) createAnnotation({ ...at, type: "note", color, text: "", tags: [] });
  else if (existing.color === color) deleteAnnotation(existing.id);
  else updateAnnotation(existing.id, { color });
}
