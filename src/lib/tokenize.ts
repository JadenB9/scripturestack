/** Lower-case words for the counting pages: no punctuation, quotes dropped. */
export function tokenize(text: string, minLength = 1): string[] {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u201C\u201D'"]/g, "")
    .replace(/\u2014/g, " ")
    .replace(/[^a-z\s-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= minLength && /[a-z]/.test(t));
}
