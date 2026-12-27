import { tokenize } from "./tokenize";

/**
 * Two ways of describing how a passage is written, used by the authorship page:
 * six simple counts for the charts, and the frequencies of very common words
 * for the ranking (the cosine form of Burrows's Delta, the usual method for this
 * kind of question).
 */

export type Metrics = {
  sentenceLength: number;
  vocabRichness: number;
  questionFrequency: number;
  imperativeFrequency: number;
  otQuotations: number;
  passiveVoice: number;
};

const COMMANDS =
  /\b(do not|let us|let him|let them|let no|keep|remember|hear|behold|come|go|believe|follow|love|pray|watch|stand|seek|repent|consider|think|rejoice|submit|resist|endure|abstain|flee|receive|give|take|put on|put off|trust|hope|wait|cry|fear|honor)\b/g;
const SCRIPTURE =
  /\b(it is written|the prophets?|says the lord|moses|isaiah|jeremiah|psalms?|the law|scriptures?)\b/g;
const PASSIVE = /\b(is|are|was|were|be|been|being)\s+(\w+ed|written|called|said|given|made|born|known|seen|chosen|sent|taken)\b/g;

const per1000 = (hits: RegExpMatchArray | null, words: number) => ((hits?.length ?? 0) / words) * 1000;

export function measure(text: string): Metrics {
  const lower = text.toLowerCase().replace(/[\u2018\u2019]/g, "'");
  const words = tokenize(text);
  const n = Math.max(words.length, 1);
  const sentences = text.split(/[.!?]+/).filter((s) => /[a-z]/i.test(s)).length || 1;

  // Different words in every hundred. A plain ratio would fall with length.
  let distinct = 0;
  let windows = 0;
  for (let i = 0; i + 100 <= words.length; i += 100) {
    distinct += new Set(words.slice(i, i + 100)).size;
    windows++;
  }
  const vocab = windows ? distinct / windows : (new Set(words).size / n) * 100;

  return {
    sentenceLength: n / sentences,
    vocabRichness: vocab,
    questionFrequency: per1000(text.match(/\?/g), n),
    imperativeFrequency: per1000(lower.match(COMMANDS), n),
    otQuotations: per1000(lower.match(SCRIPTURE), n),
    passiveVoice: per1000(lower.match(PASSIVE), n),
  };
}

/** Share of each word of `list` in the text. */
export function frequencies(text: string, list: string[]): number[] {
  const words = tokenize(text);
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  return list.map((w) => (counts.get(w) ?? 0) / Math.max(words.length, 1));
}

/** Each frequency as standard deviations from its average over all chapters. */
export const zScores = (f: number[], mean: number[], spread: number[]) => f.map((v, i) => (v - mean[i]) / spread[i]);

/** 1 for profiles that lean the same way, 0 for unrelated ones, -1 for opposites. */
export function likeness(a: number[], b: number[]): number {
  let dot = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    aa += a[i] * a[i];
    bb += b[i] * b[i];
  }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}
