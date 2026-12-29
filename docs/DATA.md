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
| `data/search/*.onnx`, `vocab.txt` | download | [bge-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5), MIT, ONNX version by Xenova |
| `src/lib/map/base.json`, `relief.webp` | `build-map.mjs` | [Natural Earth](https://www.naturalearthdata.com), public domain |
| `src/lib/data/author-*.json` | `build-style.ts` | Counted from the BSB |
| `src/lib/data/daily-verses.json` | `build-daily.ts` | A list of verses for the front page, text from the BSB |
| `src/fonts`, `data/og` | download, cut down to Latin and Greek | Gentium Book Plus (served as "Stack Serif", because the license reserves the name) and Atkinson Hyperlegible Next, SIL Open Font License |

The other files in `src/lib/data` (places, journeys, events, prophecies,
manuscripts, feasts) are written by hand. `quotes.test.ts` checks that every Bible
quotation in them matches the BSB, and that every reference exists.

## Changing the text of the BSB

`data/search` has one row for each verse and passage, in Bible order. After a
change to `data/text/BSB`, delete `verses.i8` and `passages.i8`, run
`build-search.ts` (about 15 minutes) and then `build-passage-map.ts` (half a
minute). `npm test` fails if the counts no longer match.
