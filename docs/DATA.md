# Data

Everything the site shows is in the repository. The scripts below made it, and
are only needed to change it. Each one says at the top which downloads it wants.

| Files | Made by | Source and terms |
|---|---|---|
| `data/text/{BSB,KJV,ASV,WEB,YLT}` | `build-text.mjs` | [Berean Bible](https://berean.bible) and [eBible.org](https://ebible.org). Public domain (the KJV outside the United Kingdom) |
| `data/words` | `build-study.mjs` | Berean translation tables, public domain |
| `data/lexicon` | `build-study.mjs` | Strong's dictionaries (1890) prepared by [Open Scriptures](https://github.com/openscriptures/strongs), CC BY-SA. Shortened and joined with counts from the Berean tables. **These files are CC BY-SA too** |
| `data/xrefs`, `public/references/*.bin`, `*.json` | `build-references.mjs` | [OpenBible.info](https://www.openbible.info/labs/cross-references/), CC BY. Every reference with at least one vote, as of the date in `about.json`, and how often chapters point to each other |
| `public/references/books` | by hand | One picture for each book, from Wikimedia Commons. `src/lib/data/book-pictures.ts` has the author, page and license of each |
| `data/commentary` | `build-commentary.mjs` | Matthew Henry (early 1700s, shortened), Jamieson, Fausset and Brown (1871), Spurgeon (1869 to 1885), public domain, from [CrossWire](https://www.crosswire.org/sword/modules/) |
| `data/search/verses.i8`, `passages.*` | `build-search.ts` | Vectors of the BSB, made with the model below |
| `data/search/map.json` | `build-passage-map.ts` | The passage vectors laid out on a plane |
| `data/search/mdbr-leaf-ir-*`, `vocab.txt` | download | [mdbr-leaf-ir](https://huggingface.co/MongoDB/mdbr-leaf-ir) by MongoDB, 2025, Apache 2.0. The 8-bit ONNX files are theirs, only renamed. The weights in `src/lib/search/index.ts` belong to this model |
| `src/lib/map/base.json`, `relief.webp` | `build-map.mjs` | [Natural Earth](https://www.naturalearthdata.com), public domain |
| `src/lib/data/locations.ts` | by hand, coordinates from the download | [OpenBible.info Bible Geocoding Data](https://www.openbible.info/geo/), CC BY 4.0: where each place lies and how far the reference works agree. Names, texts, notes and a few marks are our own |
| `src/lib/data/author-*.json` | `build-style.ts` | Counted from the BSB |
| `src/lib/data/daily-verses.json` | `build-daily.ts` | A list of verses for the front page, text from the BSB |
| `public/timeline` | `timeline-picture.mjs`, one picture at a time | [Wikimedia Commons](https://commons.wikimedia.org). Public domain, CC0, CC BY and CC BY-SA. `src/lib/data/wall/pictures.json` has the title, maker, year, license and page of each one, and `/sources` lists them. **The pictures under CC BY-SA stay under it** |
| `src/fonts`, `data/og` | download, cut down to Latin and Greek | Gentium Book Plus (served as "Stack Serif", because the license reserves the name) and Atkinson Hyperlegible Next, SIL Open Font License |

`/sources` links the license of each, and `/licenses.txt` holds the texts of the
font and code licenses. It is put together from the packages during the build.

The five texts are kept as their sources have them. That goes for the single
bracket in front of "Selah" in the ASV too: eBible.org prints it the same way.

The other files in `src/lib/data` (journeys, events, prophecies, manuscripts,
feasts) are written by hand. `quotes.test.ts` checks that every Bible quotation in
them matches the BSB. `locations.test.ts` checks that every stop of a journey is a
place of the atlas, that all places lie on the map, and that every passage exists.

## Places and journeys

A place in `locations.ts` has a `rank`, which decides from how far out it is named
on the map (1 always, 5 only on the plan of Jerusalem), and a `site`: known,
likely, debated or unknown. A stop in `journeys.ts` is a place, its passages and
one line of text. The lines on the map only show the order of the stops. `via`
gives points for a line to pass, so that ships stay at sea.

The map reaches as far as `BOUNDS` in `src/lib/map/projection.mjs`. After a change
there, run `build-map.mjs` again. The plan of Jerusalem in `src/lib/map/names.ts`
is drawn by hand and only rough.

## The timeline

The timeline is written by hand too, in `src/lib/data/wall`: `bible.ts`,
`church.ts` and `world-*.ts` hold the events, `people.ts` the lives, reigns and
books, and `rivers.ts` how much land each empire held at which time. The events of
`timeline.ts` are part of it, and `bible-known.ts` adds to them. An event needs an
id, a year, a band, a name, a text, a note on how sure the date is, and a picture.
`wall.test.ts` says what is missing. After a new picture run
`scripts/timeline-sheet.mjs`: it puts all of them on one sheet, `all.webp`, for the
zoom steps that show every event at once.

The chart ends with the current year by itself. The two timeline pages are made
again once a day for that. The empires in `rivers.ts` are known up to `MAPPED_TO`
in `src/components/wall/flow.ts` and go on unchanged from there. Whoever adds a
later year to `rivers.ts` moves `MAPPED_TO` along.

## Changing the text of the BSB

`data/search` has one row for each verse and passage, in Bible order. After a
change to `data/text/BSB`, delete `verses.i8` and `passages.i8`, run
`build-search.ts` (about 10 minutes) and then `build-passage-map.ts` (half a
minute). `npm test` fails if the counts no longer match.

## Changing the search model

`src/lib/search/questions.txt` has 91 questions with the passages that should
come up. The model of December 2026 puts a right verse first for 73% of them and
in the first five for 88%; the one before it, bge-small-en-v1.5, 59% and 81%.
A new model needs its own vectors (as above) and its own weights in
`src/lib/search/index.ts`. `npm test` runs the questions and fails if the answers
get clearly worse.
