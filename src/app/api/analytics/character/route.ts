import { loadChapter } from "@/lib/bible";
import { getBook } from "@/lib/data/books";
import { badRequest, cachedJson } from "@/lib/http";
import { isHeading, isNoteRef, plainVerses, type Chapter } from "@/lib/scripture-text";
import { tokenize } from "@/lib/tokenize";

/**
 * GET /api/analytics/character?book=John
 *
 * Per chapter: warm words against dark words, and how much is story, speech
 * (or letter) and poetry, taken from how the BSB sets the text on the page.
 */

const WARM = new Set(
  "love loved loves loving beloved joy joyful rejoice rejoicing glad peace peaceful hope hopeful faith faithful blessed bless blessing praise praised praising glory glorious glorified mercy merciful light life living alive good goodness save saved salvation deliver delivered deliverance grace gracious righteous righteousness holy holiness comfort comforted".split(
    " ",
  ),
);
const DARK = new Set(
  "death die died dead dying wrath anger angry sin sins sinful sinner sinners evil wicked wickedness curse cursed destroy destruction destroyed judgment judged condemn condemned condemnation fear afraid terror terrified weep wept mourn mourning suffer suffered suffering perish perished darkness dark sorrow sorrowful pain painful enemy enemies".split(
    " ",
  ),
);

const POETRY = /^[qrec]/;

/** Words per kind. Speech is what stands between double quotation marks. */
function texture(chapter: Chapter, letter: boolean) {
  const words = { narrative: 0, discourse: 0, poetry: 0 };
  let speaking = false;
  for (const [kind, ...items] of chapter.b) {
    if (isHeading(kind)) continue;
    for (const item of items) {
      if (typeof item === "number" || isNoteRef(item)) continue;
      for (const part of (typeof item === "string" ? item : item[1]).split(/([\u201C\u201D])/)) {
        if (part === "\u201C") speaking = true;
        else if (part === "\u201D") speaking = false;
        else {
          const n = tokenize(part).length;
          if (POETRY.test(kind)) words.poetry += n;
          else if (speaking || letter) words.discourse += n;
          else words.narrative += n;
        }
      }
    }
  }
  const total = words.narrative + words.discourse + words.poetry || 1;
  const poetry = Math.round((words.poetry / total) * 100);
  const discourse = Math.round((words.discourse / total) * 100);
  return { poetry, discourse, narrative: Math.max(0, 100 - poetry - discourse) };
}

export async function GET(req: Request) {
  const asked = new URL(req.url).searchParams.get("book")?.trim();
  if (!asked) return badRequest("book is required");
  const meta = getBook(asked);
  if (!meta) return badRequest("unknown book");

  const chapters = [];
  for (let n = 1; n <= meta.chapters; n++) {
    const chapter = await loadChapter(meta.name, n);
    const verses = plainVerses(chapter);
    const words = tokenize(verses.map((v) => v.text).join(" "));
    const warm = words.filter((w) => WARM.has(w)).length;
    const dark = words.filter((w) => DARK.has(w)).length;
    const sentiment = Number(((warm - dark) / Math.max(warm + dark, 1)).toFixed(3));
    chapters.push({
      chapter: n,
      sentiment,
      warm,
      dark,
      contentType: texture(chapter, meta.genre === "Epistle"),
      sampleFirstVerse: verses[0]?.text ?? "",
      verseCount: verses.length,
      dominantTone: sentiment > 0.1 ? "positive" : sentiment < -0.1 ? "negative" : "neutral",
    });
  }
  return cachedJson({ book: meta.name, chapters, notIndexed: false });
}
