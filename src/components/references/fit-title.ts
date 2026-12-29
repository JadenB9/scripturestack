let pen: CanvasRenderingContext2D | null = null;
const done = new Map<string, string>();

/** Breaks a title into at most `lines` lines of `room` pixels, with an ellipsis if words are left over. */
export function fitTitle(title: string, room: number, lines: number): string {
  const key = `${title}|${room}|${lines}`;
  const known = done.get(key);
  if (known !== undefined) return known;
  if (!pen) {
    pen = document.createElement("canvas").getContext("2d")!;
    pen.font = `12px ${getComputedStyle(document.documentElement).getPropertyValue("--serif") || "serif"}`;
  }
  const fits = (text: string) => pen!.measureText(text).width <= room;
  const out = [""];
  for (const word of title.split(" ")) {
    const line = out[out.length - 1];
    const longer = line ? `${line} ${word}` : word;
    if (!line || fits(longer)) {
      out[out.length - 1] = longer;
    } else if (out.length < lines) {
      out.push(word);
    } else {
      const words = line.split(" ");
      while (words.length > 1 && !fits(`${words.join(" ")}…`)) words.pop();
      out[out.length - 1] = `${words.join(" ").replace(/[,;:]$/, "")}…`;
      break;
    }
  }
  const text = out.join("\n");
  done.set(key, text);
  return text;
}
