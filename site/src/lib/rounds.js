// Card titles are the real catalog entries, so the bot's pick can be looked up by title.
const none = { title: null, label: 'None of these', detail: "Tell the customer you don't know." };
const returns = { title: 'Can I return or exchange a book?', detail: "Yes, unopened, within 14 days. We'll refund you." };
const visit = { title: 'Do you have a physical store I can visit?', detail: 'Yes, in Downtown Cairo, open 11 AM to 10 PM.' };
const habits = { title: 'Atomic Habits', detail: 'Build good habits and break bad ones.' };
const train = { title: 'The Girl on the Train', detail: 'A thriller about a missing person.' };

// Always the first one, so everybody starts easy.
const FIRST = {
  question: 'Do you have a book about a desert planet?',
  cards: [{ title: 'The Alchemist', detail: "A shepherd boy's journey across the desert." }, { title: 'Dune', detail: 'An epic set on the desert planet Arrakis.' }, train, none],
  right: 'Dune',
  lesson: 'My bot doesn\'t read, it counts matching words, and only Dune has both "desert" and "planet".',
};

// My search gets these right.
const EASY = [
  {
    question: 'Can you fix my bicycle?',
    cards: [visit, habits, returns, none],
    right: null,
    lesson: "No word matches, so my bot says it doesn't know instead of inventing a bicycle department.",
  },
  {
    question: 'Which book is narrated by Death?',
    cards: [{ title: 'The Midnight Library', detail: 'Between life and death there is a library.' }, { title: 'The Silent Patient', detail: 'A woman shoots her husband, then never speaks again.' }, { title: 'The Book Thief', detail: 'A girl in Nazi Germany steals books.' }, none],
    right: 'The Book Thief',
    lesson: 'Two books mention "death", but only one says "narrated", and rare words score higher.',
  },
  {
    question: 'Do you ship to the Moon?',
    cards: [{ title: 'Do you ship internationally?', detail: 'Not yet. We only ship within Egypt.' }, { title: 'Dune', detail: 'An epic set on the desert planet Arrakis.' }, returns, none],
    right: 'Do you ship internationally?',
    lesson: 'It has no idea what the Moon is, but "ship" was enough.',
  },
  {
    question: 'Do you have the book about a boy wizard?',
    cards: [{ title: 'The Alchemist', detail: "A shepherd boy's journey across the desert." }, { title: 'The Midnight Library', detail: 'Between life and death there is a library.' }, { title: "Harry Potter and the Sorcerer's Stone", label: 'Harry Potter', detail: 'A boy finds out what he really is.' }, none],
    right: "Harry Potter and the Sorcerer's Stone",
    lesson: 'Two books have a boy, but only one has a wizard.',
  },
  {
    question: 'Do you have a book about startups?',
    cards: [habits, { title: 'Zero to One', detail: 'How to build a company that makes something new.' }, train, none],
    right: 'Zero to One',
    lesson: 'Only one book in the shop says "startups", and a rare word scores high.',
  },
];

// And these wrong.
const HARD = [
  {
    question: 'Can I get my money back?',
    cards: [{ title: 'Do you buy back used books?', detail: 'Yes, in good condition, for store credit.' }, returns, { title: 'What payment methods do you accept?', detail: 'Cash on delivery, card, InstaPay or Fawry.' }, none],
    right: 'Can I return or exchange a book?',
    lesson: 'It only matched "back", so the real bot also asks a language model, which knows what a refund is.',
  },
  {
    question: 'Can I return my husband?',
    cards: [{ title: 'The Silent Patient', detail: 'A woman shoots her husband, then never speaks again.' }, returns, { title: 'The Seven Husbands of Evelyn Hugo', detail: 'A Hollywood icon and her seven marriages.' }, none],
    right: null,
    lesson: 'It saw "return" and offered 14 days, unopened.',
  },
  {
    question: 'What time is the next train?',
    cards: [visit, train, { title: 'What are your delivery options and how long does shipping take?', label: 'How long does shipping take?', detail: '1 to 2 days in Cairo, 3 to 5 elsewhere.' }, none],
    right: null,
    lesson: 'It saw "train" and tried to sell a thriller to someone who is late.',
  },
  {
    question: 'I want to quit smoking.',
    cards: [habits, { title: 'The Midnight Library', detail: 'A novel about regret and second chances.' }, returns, none],
    right: 'Atomic Habits',
    lesson: 'You know smoking is a habit, but the word "smoking" isn\'t in the shop, so my bot gave up.',
  },
  {
    question: 'Do you sell pizza?',
    cards: [{ title: 'Do you sell e-books or only physical copies?', label: 'Do you sell e-books?', detail: 'Only paper books for now.' }, habits, visit, none],
    right: null,
    lesson: 'It saw "sell" and talked about e-books to someone who is hungry.',
  },
  {
    question: 'Is the library quiet?',
    cards: [visit, { title: 'The Midnight Library', detail: 'A novel about regret and second chances.' }, { title: 'The Silent Patient', detail: 'A woman shoots her husband, then never speaks again.' }, none],
    right: null,
    lesson: 'It saw "library" and tried to sell a novel. You knew they meant a real one.',
  },
  {
    question: 'Can I visit Mars?',
    cards: [{ title: 'Dune', detail: 'An epic set on the desert planet Arrakis.' }, visit, { title: 'Do you ship internationally?', detail: 'Not yet. We only ship within Egypt.' }, none],
    right: null,
    lesson: 'It saw "visit" and sent an astronaut to Downtown Cairo.',
  },
];

const draw = (list, n, before) => {
  const fresh = list.filter((r) => !before.includes(r));
  const pool = fresh.length >= n ? fresh : list;
  return [...pool].sort(() => Math.random() - 0.5).slice(0, n);
};
// Four customers: the first one, one more it gets right, and two it gets wrong.
export const START = [FIRST, EASY[0], HARD[0], HARD[1]];
export function customers(before = []) {
  const [a, b] = draw(HARD, 2, before);
  const [easy] = draw(EASY, 1, before);
  return [FIRST, ...(Math.random() < 0.5 ? [a, easy] : [easy, a]), b];
}
