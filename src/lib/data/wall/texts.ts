import { parseReference, readHref, refLabel } from "../../reference";
import { COVENANTS, WALL_EVENTS } from "./index";
import { LINES } from "./people";
import PICTURES from "./pictures.json";
import type { Certainty, Picture } from "./types";

export type WallText = {
  text: string;
  refs: { label: string; href: string }[];
  when?: string;
  sure: Certainty;
  place?: string;
  covenant?: { name: string; promise: string; sign: string };
  picture?: Picture;
};
export type WallTexts = { events: Record<string, WallText>; lines: Record<string, Pick<WallText, "text" | "refs"> & { about?: true }> };

const links = (refs: string[] = []) =>
  refs.flatMap((r) => {
    const p = parseReference(r);
    return p ? [{ label: refLabel(p), href: readHref(p) }] : [];
  });

export function wallTexts(): WallTexts {
  const pictures = PICTURES as Record<string, Picture | undefined>;
  return {
    events: Object.fromEntries(
      WALL_EVENTS.map((e) => {
        const c = COVENANTS.find((k) => k.id === e.covenant);
        return [
          e.id,
          {
            text: e.text,
            refs: links(e.refs),
            sure: e.sure,
            ...(e.when && { when: e.when }),
            ...(e.place && { place: e.place }),
            ...(c && { covenant: { name: c.name, promise: c.promise, sign: c.sign } }),
            ...(pictures[e.id] && { picture: pictures[e.id] }),
          },
        ];
      }),
    ),
    lines: Object.fromEntries(
      LINES.map((l) => [l.id, { text: l.text, refs: links(l.refs), ...(l.about && { about: l.about }) }]),
    ),
  };
}
