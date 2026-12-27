/** Text with whole words picked out. */
export function Marked({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return text;
  const any = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return text.split(new RegExp(`\\b(${any})\\b`, "gi")).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}
