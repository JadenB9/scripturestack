/** Plain word search (BM25) with a light English stemmer. */

const COMMON = new Set(
  "a an and are as at be been but by did do does for from had has have he her him his how i if in into is it its me my not of on or our she so than that the their them then there these they this those to us was we were what when where which who whom why will with would you your about say says said bible verse verses".split(
    " ",
  ),
);

/** Enough stemming for loves/loved/loving/loveth to meet. */
export function stem(word: string): string {
  let w = word.replace(/['\u2019]s?$/, "").replace(/['\u2019]/g, "");
  if (w.length > 4 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.length > 4 && /(ss|sh|ch|x|z)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && /[^sui]s$/.test(w)) w = w.slice(0, -1);
  const cut = /^(.*[aeiouy].*?)(ing|ed|eth|est)$/.exec(w);
  if (cut && cut[1].length > 2) w = cut[1].replace(/([bdgmnprt])\1$/, "$1");
  return w.length > 3 ? w.replace(/e$/, "").replace(/i$/, "y") : w;
}

const split = (text: string) => text.toLowerCase().match(/[a-z]+(?:['\u2019][a-z]+)?/g) ?? [];

/** What the reader typed, without the words every verse has. */
export function queryStems(query: string): string[] {
  const words = split(query);
  const useful = words.filter((w) => !COMMON.has(w));
  return [...new Set((useful.length ? useful : words).map(stem))];
}

export type KeywordIndex = {
  /** Scores for the rows that have at least one of the words. */
  score(stems: string[]): Map<number, number>;
};

export function buildKeywordIndex(texts: string[]): KeywordIndex {
  const postings = new Map<string, number[]>(); // row, times, row, times, ...
  const lengths = new Uint16Array(texts.length);
  let total = 0;
  const stems = new Map<string, string>();
  texts.forEach((text, row) => {
    const words = split(text);
    lengths[row] = words.length;
    total += words.length;
    for (const w of words) {
      if (COMMON.has(w)) continue;
      let s = stems.get(w);
      if (s === undefined) stems.set(w, (s = stem(w)));
      let list = postings.get(s);
      if (!list) postings.set(s, (list = []));
      if (list[list.length - 2] === row) list[list.length - 1]++;
      else list.push(row, 1);
    }
  });
  const average = total / texts.length;

  return {
    score(wanted) {
      const scores = new Map<number, number>();
      for (const s of wanted) {
        const list = postings.get(s);
        if (!list) continue;
        const rows = list.length / 2;
        const idf = Math.log(1 + (texts.length - rows + 0.5) / (rows + 0.5));
        for (let i = 0; i < list.length; i += 2) {
          const tf = list[i + 1];
          const norm = 1.2 * (0.4 + (0.6 * lengths[list[i]]) / average);
          scores.set(list[i], (scores.get(list[i]) ?? 0) + (idf * tf * 2.2) / (tf + norm));
        }
      }
      return scores;
    },
  };
}
