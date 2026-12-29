import type { Genre } from "@/lib/data/books";
import type { Colors } from "./draw";

/** The colors of the page, which a canvas has to be told. */
export function readColors(): Colors {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string) => style.getPropertyValue(name).trim();
  const genre = (g: Genre) => get(`--g-${g.toLowerCase()}`);
  return {
    sides: [get("--g-law"), get("--g-gospel"), get("--red")],
    genres: {
      Law: genre("Law"),
      History: genre("History"),
      Poetry: genre("Poetry"),
      Wisdom: genre("Wisdom"),
      Prophecy: genre("Prophecy"),
      Gospel: genre("Gospel"),
      Epistle: genre("Epistle"),
      Apocalyptic: genre("Apocalyptic"),
    },
    ink: get("--ink"),
    paper: get("--paper"),
    rule: get("--rule-2"),
    red: get("--red"),
    serif: get("--serif") || "serif",
  };
}
