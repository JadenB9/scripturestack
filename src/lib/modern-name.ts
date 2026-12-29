import type { Location } from "./data/locations";

/**
 * Where a place lies today, for a line under its name: "Today Harran, Turkey", but just
 * "Rome, Italy" where the name is still the same and "Near Anata, West Bank" where it is no name.
 */
export function modernName({ name, modernName }: Location) {
  const now = modernName?.replace(" (traditional)", ", by tradition") ?? "";
  const plain = !now || now.startsWith(name) || /^(Near|North|South|East|West|Central|Church)/.test(now);
  return plain ? now : `Today ${now}`;
}
