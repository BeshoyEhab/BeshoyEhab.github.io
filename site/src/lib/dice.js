// The die on "More things I made". It hops over the projects, slows down, and stays on one.
const dice = document.getElementById('dice');
const tiles = [...document.querySelectorAll('.tiles a')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let at = -1;
let timer = 0;
dice.addEventListener('click', () => {
  clearTimeout(timer);
  let hops = calm.matches ? 1 : 9 + Math.floor(Math.random() * 4);
  let wait = 60;
  const hop = () => {
    tiles[at]?.classList.remove('picked');
    at = (at + 1 + Math.floor(Math.random() * (tiles.length - 1))) % tiles.length; // never the same one twice
    tiles[at].classList.add('picked');
    hops -= 1;
    wait *= 1.22;
    if (hops > 0) timer = setTimeout(hop, wait);
    else tiles[at].focus({ preventScroll: matchMedia('(min-width: 1000px)').matches });
  };
  hop();
});
