// 40 customer questions, with the right answers written down before the search saw any of them.
// An empty "right" means the shop can't answer, so the search should say it doesn't know.
import QUESTIONS from '../data/exam.json';
import { CUTOFF, search } from './search.js';

export const exam = QUESTIONS.map(({ ask, right }) => {
  const top = search(ask);
  const found = top[0].score >= CUTOFF ? top.map((t) => t.title) : []; // the language model reads these three
  return { ask, right, found, ok: right.length ? found.some((t) => right.includes(t)) : !found.length };
});
export const passed = exam.filter((q) => q.ok).length;
const count = (list) => `${list.filter((q) => q.ok).length} of ${list.length}`;
export const answered = count(exam.filter((q) => q.right.length));
export const refused = count(exam.filter((q) => !q.right.length));
