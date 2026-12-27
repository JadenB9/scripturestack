/**
 * BERT's uncased WordPiece tokenizer, enough of it for bge-small-en-v1.5.
 * Gives the same ids as Hugging Face's tokenizer.json for that model.
 */

const CLS = 101;
const SEP = 102;
const UNK = 100;

export type Tokenizer = (text: string, maxTokens?: number) => number[];

export function makeTokenizer(vocabTxt: string): Tokenizer {
  const vocab = new Map<string, number>();
  vocabTxt.split(/\r?\n/).forEach((token, id) => {
    if (token) vocab.set(token, id);
  });

  const pieces = (word: string): number[] => {
    if (word.length > 100) return [UNK];
    const out: number[] = [];
    let start = 0;
    while (start < word.length) {
      let end = word.length;
      let id: number | undefined;
      while (end > start) {
        id = vocab.get((start ? "##" : "") + word.slice(start, end));
        if (id !== undefined) break;
        end--;
      }
      if (id === undefined) return [UNK];
      out.push(id);
      start = end;
    }
    return out;
  };

  return (text, maxTokens = 512) => {
    const words = text
      .replace(/[\u0000\uFFFD]/g, "")
      .replace(/\s+/g, " ")
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Mn}/gu, "")
      // punctuation (and every other ASCII symbol) is a token of its own
      .replace(/[!-/:-@[-`{-~\p{P}]/gu, " $& ")
      .split(/\s+/)
      .filter(Boolean);
    const ids = [CLS];
    for (const w of words) {
      for (const id of pieces(w)) {
        if (ids.length === maxTokens - 1) return [...ids, SEP];
        ids.push(id);
      }
    }
    ids.push(SEP);
    return ids;
  };
}
