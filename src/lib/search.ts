// Menu search: exact word matching first, typo-tolerant matching as a fallback.
//
// The menu uses the exact matcher. Only when that finds nothing does it try the
// fuzzy matcher, so normal searches never get "close but wrong" results, while
// "piza", "burgar", "shwarma" or "zingr" still find the right dishes.

export type SearchDoc = { text: string; words: string[] };

/** Lowercase, drop accents and punctuation, collapse spaces. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function toDoc(parts: (string | null | undefined)[]): SearchDoc {
  const text = normalize(parts.filter(Boolean).join(" "));
  return { text, words: text ? text.split(" ") : [] };
}

export function queryTokens(q: string): string[] {
  const n = normalize(q);
  return n ? n.split(" ") : [];
}

/** Every query word appears somewhere in the text (also inside longer words). */
export function exactMatch(doc: SearchDoc, tokens: string[]): boolean {
  return tokens.every((t) => doc.text.includes(t));
}

/** How many typos a query word may contain: none below 4 letters, 1 up to 6, then 2. */
export function allowedTypos(length: number): number {
  return length < 4 ? 0 : length < 7 ? 1 : 2;
}

/**
 * Edit distance counting insertions, deletions, substitutions and swaps of two
 * neighbouring letters ("pizaz" → "pizza" = 1). Stops early once above `max`.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** A query word is "close" to a menu word, either the whole word or its start (still typing). */
function close(token: string, word: string): boolean {
  const k = allowedTypos(token.length);
  if (k === 0) return false;
  if (editDistance(token, word, k) <= k) return true;
  return word.length > token.length && editDistance(token, word.slice(0, token.length), k) <= k;
}

/** Like exactMatch, but each word of 4+ letters may have a small typo. */
export function fuzzyMatch(doc: SearchDoc, tokens: string[]): boolean {
  return tokens.every((t) => doc.text.includes(t) || doc.words.some((w) => close(t, w)));
}
