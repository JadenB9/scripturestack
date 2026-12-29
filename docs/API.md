# API

The pages use these routes. They need no key and only read. Answers are cached
until the next deploy, except where noted. A wrong request gets
`{ "error": "..." }` with status 400 or 404.

Books go by their English name, URL-encoded: `John`, `1%20Corinthians`,
`Song%20of%20Solomon`.

| Route | Gives |
|---|---|
| `GET /api/health` | `{ "status": "ok" }`, or 503 if the data files are missing |
| `GET /api/read/{book}/{chapter}?translation=KJV` | One chapter. `BSB` (default), `KJV`, `ASV`, `WEB` or `YLT`. With `layout=1`, also its headings, lines and footnotes |
| `GET /api/verse/{book}/{chapter}/{verse}` | The Hebrew or Greek words, and up to eight cross-references with their text |
| `GET /api/commentary?book=John&chapter=3` | Matthew Henry; Jamieson, Fausset and Brown; and Spurgeon on the Psalms |
| `GET /api/lexicon/{word}` | A Strong's entry by number (`G26`), or the words most often translated `love` |
| `GET /api/lexicon/G26?page=1` | Verses 61 to 120 that use the word |
| `GET /api/references/{book}?with=Matthew` | The best supported links between two books, or from one to any other, with both verses |
| `GET /api/references/{book}?chapter=53&with=Acts&withChapter=8` | The same for two chapters. Leave `with` out for all other chapters |
| `GET /api/references/{book}?chapter=53&verse=5` | One verse and up to 40 places it points to |
| `GET /api/search?q=...&limit=20` | See below |
| `GET /api/walkthrough/{stop}` | One event of the walkthrough and its passage |
| `GET /api/analytics/frequency?book=Psalms&from=1&to=30` | The 60 most used words, with verses |
| `GET /api/analytics/frequency/heatmap?words=faith,grace&testament=NT` | How often each word is used in each book |
| `GET /api/analytics/doctrine-map` | Twelve subjects across the New Testament |
| `GET /api/analytics/character?book=John` | Warm and dark words, and story, speech and poetry, by chapter |
| `GET /api/analytics/verse-map?limit=500` | Passages placed so that like is near like |
| `POST /api/analytics/authorship` | `{ "text": "..." }`, 20 to 20,000 characters: the writers it is most like. Not cached and not kept |

## Search

`GET /api/search?q=love+your+enemies&limit=3`, or `POST` with
`{ "query": "...", "limit": 3 }`. The limit goes to 50. `diversify=0` turns off the
step that skips verses nearly the same as one already listed.

```json
{
  "query": "love your enemies",
  "queryTerms": ["love", "your", "enemies"],
  "mode": "meaning",
  "results": [
    { "id": 23278, "book": "Matthew", "chapter": 5, "verse": 44, "text": "...", "similarity": 0.8 }
  ],
  "passages": [
    { "book": "Matthew", "chapter": 5, "from": 38, "to": 48, "title": "Love Your Enemies", "similarity": 0.8 }
  ]
}
```

`mode` is `words` when the model could not be loaded and only the word search
answered. Those answers are not cached. Each address gets 30 searches a minute.
