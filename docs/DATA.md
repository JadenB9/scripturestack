# Data

Everything the site shows is in the repository. The scripts below made it, and
are only needed to change it. Each one says at the top which downloads it wants.

| Files | Made by | Source and terms |
|---|---|---|
| `data/text/{BSB,KJV,ASV,WEB,YLT}` | `build-text.mjs` | [Berean Bible](https://berean.bible) and [eBible.org](https://ebible.org). Public domain (the KJV outside the United Kingdom) |
| `data/words` | `build-study.mjs` | Berean translation tables, public domain |
| `data/lexicon` | `build-study.mjs` | Strong's dictionaries (1890) prepared by [Open Scriptures](https://github.com/openscriptures/strongs), CC BY-SA. Shortened and joined with counts from the Berean tables. **These files are CC BY-SA too** |
| `data/xrefs` | `build-study.mjs` | [OpenBible.info](https://www.openbible.info/labs/cross-references/), CC BY. The ten references of each verse with the most votes |
| `data/commentary` | `build-commentary.mjs` | Matthew Henry (1706), Jamieson, Fausset and Brown (1871), Spurgeon (1869 to 1885), public domain, from [CrossWire](https://www.crosswire.org/sword/modules/) |
| `data/search/verses.i8`, `passages.*` | `build-search.ts` | Vectors of the BSB, made with the model below |
| `data/search/map.json` | `build-passage-map.ts` | The passage vectors laid out on a plane |
| `data/search/*.onnx`, `vocab.txt` | download | [bge-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5), MIT, ONNX version by Xenova |
| `src/lib/map/base.json`, `relief.webp` | `build-map.mjs` | [Natural Earth](https://www.naturalearthdata.com), public domain |
| `src/lib/data/author-*.json` | `build-style.ts` | Counted from the BSB |
| `src/lib/data/daily-verses.json` | `build-daily.ts` | A list of verses for the front page, text from the BSB |
| `public/timeline` | `timeline-picture.mjs`, one picture at a time | [Wikimedia Commons](https://commons.wikimedia.org). Public domain, CC0, CC BY and CC BY-SA. `src/lib/data/wall/pictures.json` has the title, maker, year, license and page of each one, and `/sources` lists them. **The pictures under CC BY-SA stay under it** |
| `src/fonts`, `data/og` | download, cut down to Latin and Greek | Gentium Book Plus (served as "Stack Serif", because the licence reserves the name) and Atkinson Hyperlegible Next, SIL Open Font License |

The other files in `src/lib/data` (places, journeys, events, prophecies,
manuscripts, feasts) are written by hand. So is the timeline, in
`src/lib/data/wall`: `bible.ts`, `church.ts` and `world-*.ts` hold the events,
`people.ts` the lives, reigns and books, and `rivers.ts` how much land each empire
held at which time. The events of `timeline.ts` are part of it, and
`bible-known.ts` adds to them. An event needs an id, a year, a band, a name, a text,
a note on how sure the date is, and a picture; `wall.test.ts` says what is missing. `quotes.test.ts` checks that every Bible
quotation in them matches the BSB, and that every reference exists.

## Changing the text of the BSB

`data/search` has one row for each verse and passage, in Bible order. After a
change to `data/text/BSB`, delete `verses.i8` and `passages.i8`, run
`build-search.ts` (about 15 minutes) and then `build-passage-map.ts` (half a
minute). `npm test` fails if the counts no longer match.
