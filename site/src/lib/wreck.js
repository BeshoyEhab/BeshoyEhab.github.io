// Breaks the real page, and can put every piece back. A state is the list of things that are broken.
export const WAYS = [
  ['font', 'Change the font'],
  ['flip', 'Turn it upside down'],
  ['paint', 'Repaint it'],
  ['cat', 'Let the cat in'],
  ['gravity', 'Turn on gravity'],
];
const PARTS = 'h1, h2, h3, p, .btn, .card, .save, .bubble, .desktop, .strip, .planet, .mugs, .tile, dl, .panel';
let fallen = [];

// Everything drops to the floor of its slide and piles up on whatever landed first.
function drop(quick) {
  for (const slide of document.querySelectorAll('.first, .project, .about, .contact')) {
    const box = slide.getBoundingClientRect();
    const flipped = document.documentElement.dataset.wreck.includes('flip');
    const floor = new Array(48).fill(0); // how high the pile is, in 48 columns
    const parts = [...slide.querySelectorAll(PARTS)]
      .filter((el) => el.offsetParent && !el.parentElement.closest(PARTS))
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
  if (broken.length) root.dataset.wreck = broken.join(' ');
  else delete root.dataset.wreck;
  if (broken.includes('gravity') && !fallen.length) drop(quick);
  if (!broken.includes('gravity') && fallen.length) lift(quick);
}
