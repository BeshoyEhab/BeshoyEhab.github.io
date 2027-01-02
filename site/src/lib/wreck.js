// Breaks the real page, and can put every piece back. A state is the list of bugs that are on.
// Bugs on one branch build on each other: fixing one also takes off those after it.
// Branches don't touch each other. The ones with a slide only break that slide.
export const BRANCHES = [
  { id: 'page', name: 'The page', bugs: ['tilt', 'gravity', 'flip'] },
  { id: 'words', name: 'The words', bugs: ['font', 'huge', 'wide'] },
  { id: 'paint', name: 'The paint', bugs: ['paint', 'gray'] },
  { id: 'buttons', name: 'The buttons', bugs: ['jelly', 'blank'] },
  { id: 'cat', name: 'Cats', bugs: ['cat', 'crowd', 'giant'] },
  { id: 'bookshop', name: 'The bookshop', slide: true, bugs: ['cards', 'bubble', 'tiny'] },
  { id: 'quantum', name: 'The planets', slide: true, bugs: ['spin', 'swap', 'flat'] },
  { id: 'ecg', name: 'The heartbeats', slide: true, bugs: ['ink', 'upside', 'squeeze'] },
  { id: 'fetch', name: 'The mug', slide: true, bugs: ['mug', 'stretch', 'ice'] },
  { id: 'work', name: 'My experience', slide: true, bugs: ['secret', 'reverse'] },
];
export const branchOf = (bug) => BRANCHES.find((b) => b.bugs.includes(bug));

const mix = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const some = (list) => list.slice(0, 1 + Math.floor(Math.random() * Math.min(2, list.length))); // the first, or the first two
// What the button breaks this time, in order: the page, the cat, and four branches picked by chance.
// They take turns, but a branch always stays in its own order. The first one shows right away.
// Upside down is always the last one, and everything before it is in a new order every time.
export function newRound() {
  const others = BRANCHES.filter((b) => !['page', 'cat'].includes(b.id));
  const near = mix(others.filter((b) => !b.slide));
  const far = mix(others.filter((b) => b.slide)).slice(0, 2);
  const queues = [['tilt', 'gravity'], some(['cat', 'crowd']), some(near[0].bugs), some(near[1].bugs), far[0].bugs.slice(0, 2), far[1].bugs.slice(0, 1)];
  const order = [mix(queues.slice(0, 3))[0].shift()];
  while (queues.some((q) => q.length)) order.push(mix(queues.filter((q) => q.length))[0].shift());
  return [...order, 'flip'];
}
// The list after pressing one bug. On brings the ones before it, off takes the ones after it.
export function flick(on, bug) {
  const { bugs } = branchOf(bug);
  const at = bugs.indexOf(bug);
  if (on.includes(bug)) return on.filter((b) => !bugs.slice(at).includes(b));
  return [...on, ...bugs.slice(0, at + 1).filter((b) => !on.includes(b))];
}

const PARTS = 'h1, h2, h3, p, .btn, .card, .save, .bubble, .pick, .strip, .planet, .mugs, .tile, dl, .panel';
let fallen = [];

// Everything drops to the floor of its slide and piles up on whatever landed first.
// Not the red button, because you still need it.
function drop(quick) {
  for (const slide of document.querySelectorAll('.first, .project, .about, .contact')) {
    const box = slide.getBoundingClientRect();
    const flipped = document.documentElement.dataset.wreck.includes('flip');
    const floor = new Array(48).fill(0); // how high the pile is, in 48 columns
    const parts = [...slide.querySelectorAll(PARTS)]
      .filter((el) => el.offsetParent && !el.matches('.boom') && !el.parentElement.closest(PARTS))
      .map((el) => {
        const r = el.getBoundingClientRect();
        // In a slide that is upside down, the floor is at the top of the screen.
        return { el, left: flipped ? box.right - r.right : r.left - box.left, bottom: flipped ? r.top - box.top : box.bottom - r.bottom, w: r.width, h: r.height };
      })
      .filter((p) => p.w && p.h)
      .sort((a, b) => a.bottom - b.bottom);
    for (const p of parts) {
      const a = Math.max(0, Math.floor((p.left / box.width) * 48));
      const b = Math.min(47, Math.floor(((p.left + p.w) / box.width) * 48));
      const pile = Math.max(...floor.slice(a, b + 1));
      const down = Math.max(0, p.bottom - pile);
      floor.fill(pile + p.h * 0.7, a, b + 1);
      const tilt = (Math.random() - 0.5) * Math.min(26, 5000 / p.w);
      p.el.style.transition = quick ? 'none' : `translate ${500 + down * 0.6}ms cubic-bezier(.5, 0, .9, .6), rotate .9s`;
      p.el.style.translate = `0 ${down}px`;
      p.el.style.rotate = `${tilt}deg`;
      fallen.push(p.el);
    }
  }
}
function lift(quick) {
  const back = fallen;
  fallen = [];
  for (const el of back) {
    el.style.transition = quick ? 'none' : 'translate .4s ease-out, rotate .4s';
    el.style.translate = '';
    el.style.rotate = '';
  }
  setTimeout(() => { for (const el of back) if (!fallen.includes(el)) el.style.transition = ''; }, 450);
}

export function wreck(broken, quick) {
  const root = document.documentElement;
  const falls = broken.includes('gravity') && !fallen.length;
  if (falls) { root.dataset.wreck = broken.filter((b) => b !== 'flip').join(' '); drop(quick); } // measured before the page turns over
  if (broken.length) root.dataset.wreck = broken.join(' ');
  else delete root.dataset.wreck;
  if (!broken.includes('gravity') && fallen.length) lift(quick);
}
