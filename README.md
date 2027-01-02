# ScriptureStack

A Bible to read, search and study, at
[scripturestack.j4den.com](https://scripturestack.j4den.com).

- **Read** in five public-domain translations, with your own highlights and
  notes. Pick a verse for its cross-references, its Hebrew or Greek words, three
  old commentaries, the other translations and the places where manuscripts
  differ.
- **Search** by meaning: ask in your own words and get the verses that come
  closest, with a map of where they sit in the Bible.
- **Timeline**: one long wall chart from Creation to today that scrolls
  sideways. More than 600 events with pictures, the Bible and the church above the
  years and the rest of the world below, with lives, reigns and empires to scale.
  Zoomed out, all of it fits in one window. The same events are at
  `/timeline/list` as a plain list.
- **Atlas**: 305 places and 55 journeys to click through stop by stop, on one map
  from Spain to Persia, with how sure each site is.
- **Walkthrough, calendar**: 64 events in order on the map, and the
  Hebrew feasts with this year's dates.
- **Study pages**: prophecies and where they are taken up, five manuscripts,
  word counts, book profiles, and how seven New Testament writers differ.
- **Cross-references** as one long wall: the 1,189 chapters in a row, an arc
  between every two that refer to each other, and threads to follow through it.

There are no accounts. Notes, highlights and settings stay in the browser, and
can be exported and imported on the Notes page.

## How it works

It is a Next.js site and nothing else: no database, no other services, no API
keys, no environment variables. The Bible text, the dictionaries, the
commentaries, the map and the search index are files in `data/` and
`src/lib/map/`.

Search runs inside one function. A small language model (mdbr-leaf-ir, 8-bit,
23 MB) turns the question into a vector with WebAssembly and compares it with one
vector for each verse and each headed passage. A word search adds to that, and
answers alone if the model can't be loaded.

Chapters are built once per deploy. API answers are cached by the CDN until the
next deploy. What runs on every visit is `src/proxy.ts`: people, search engines
and the previews of shared links get in, and programs that copy websites get a 403.
Scripts that check the live site need the header `x-site-key`; on your own machine
everybody gets in.

## Development

Node 22 or newer.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

`next.config.ts` lists which data files each function carries. If a route starts
reading a new folder, add it there, or it will work on your machine and fail on
Vercel.

More: [the API](docs/API.md), and [the data, where it comes from and how to
rebuild it](docs/DATA.md).

## Deployment

Vercel builds `main` on every push. The free Hobby plan is enough.
