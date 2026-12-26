// The same BM25 search, stopwords and cutoff as github.com/BeshoyEhab/nilebooks-telegram-bot
import SHOP from './shop.json';

export const CUTOFF = 2;

const STOP = new Set(('a an and are as at be by can do does for from have how i if in is it me my of on or our '
  + 'please than that the there this to was we what when where which who will with you your yours').split(' '));
export const words = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w));

const entries = [
  ...SHOP.books.map((b) => ({
    title: b.title,
    words: words(Object.entries(b).map(([k, v]) => `${k.replace('_', ' ')} ${v}`).join(' ')),
  })),
  ...SHOP.policies.map((p) => ({ title: p.question, words: words(`${p.question} ${p.answer}`) })),
];
const average = entries.reduce((n, e) => n + e.words.length, 0) / entries.length;
const rarity = new Map();
for (const e of entries) for (const w of new Set(e.words)) rarity.set(w, (rarity.get(w) || 0) + 1);
for (const [w, n] of rarity) rarity.set(w, Math.log((entries.length - n + 0.5) / (n + 0.5)));
const floor = (0.25 * [...rarity.values()].reduce((a, b) => a + b, 0)) / rarity.size;
for (const [w, v] of rarity) if (v < 0) rarity.set(w, floor);

export function search(question) {
  const asked = words(question);
  return entries.map((e) => {
    let score = 0;
    const matched = new Set();
    for (const w of asked) {
      const f = e.words.filter((x) => x === w).length;
      if (!f) continue;
      matched.add(w);
      score += (rarity.get(w) * f * 2.5) / (f + 1.5 * (0.25 + (0.75 * e.words.length) / average));
    }
    return { title: e.title, score, matched: [...matched] };
  }).sort((a, b) => b.score - a.score).slice(0, 3);
}

// What the search would answer with, or null when nothing scores high enough.
export function pick(question) {
  const [best] = search(question);
  return best.score >= CUTOFF ? best.title : null;
}
