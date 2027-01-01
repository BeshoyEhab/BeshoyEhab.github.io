// The slides. On a computer each one stacks over the last like a sheet of paper,
// and scrolling always comes to rest on one. On phones the page scrolls normally.
const slides = [...document.querySelectorAll('.first, .project, .about, .contact')];
const last = slides.at(-1);
const main = document.querySelector('main');
const dock = document.querySelector('.dock');
const links = [...dock.querySelectorAll('a')];
const wide = matchMedia('(min-width: 1000px) and (min-height: 560px)');

let stops = []; // where each slide starts, if none of them were stacked
let extra = []; // how much taller than the screen each one is
let view = 0;
let rest = 0;
let movedAt = -1e4;

function measure() {
  document.documentElement.toggleAttribute('data-deck', wide.matches);
  document.documentElement.toggleAttribute('data-ready', true);
  view = innerHeight - dock.offsetHeight;
  let y = main.offsetTop;
  slides.forEach((s, i) => {
    y += parseFloat(getComputedStyle(s).marginTop);
    stops[i] = y;
    y += s.offsetHeight;
    extra[i] = Math.max(0, s.offsetHeight - (s === last ? innerHeight : view)); // no project row on the last one
    s.style.top = wide.matches ? `${-extra[i]}px` : ''; // a tall slide shows its end before the next one covers it
  });
}

const current = () => Math.max(0, stops.findLastIndex((y) => y <= scrollY + view / 2));

function go(i, toEnd = false, behavior) {
  clearTimeout(letGo);
  drag = null;
  movedAt = performance.now();
  rest = i;
  scrollTo({ top: stops[i] + (toEnd ? extra[i] : 0), behavior });
}

// One slide up or down. False means there is more of this slide to scroll first.
function step(way) {
  const i = current();
  if (way > 0 ? scrollY < stops[i] + extra[i] - 8 : scrollY > stops[i] + 8) return false;
  const next = i + way;
  if (next < 0 || next >= slides.length) return false;
  go(next, way < 0);
  return true;
}

// One notch of a mouse wheel is one slide. On a trackpad the next slide follows your fingers:
// let go and it finishes the move, or goes back if you barely moved. Turn back whenever you like.
// Each slide holds for a moment when it lands, so one flick is one slide.
const ENOUGH = 0.2; // let go after this much and it goes on by itself
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hold = () => (calm.matches ? 650 : 250); // ms a slide holds once it lands. With less motion it lands at once, so it holds for longer
let drag = null; // the move being made: between slide low and low + 1, at is 0 to 1
let landedAt = -1e4;
let landSize = 0; // how fast you were scrolling when it landed
let wheelAt = -1e4;
let wheelSize = 0;
let mouse = false;
let letGo = 0;

const place = (d, at) => { const a = stops[d.low] + extra[d.low]; return a + (stops[d.low + 1] - a) * at; };

function draw(now) {
  const d = drag;
  if (!d) return;
  const ms = Math.min(50, now - d.drawn);
  d.drawn = now;
  d.shown += (d.at - d.shown) * (1 - Math.exp(-ms / (mouse ? 95 : 70)));
  const there = d.done && (calm.matches || Math.abs(d.at - d.shown) < 0.003);
  if (there) d.shown = d.at;
  // With reduced motion nothing moves until the move is decided, then it just changes.
  if (there || !calm.matches) scrollTo({ top: place(d, d.shown), behavior: 'instant' });
  if (there) {
    drag = null;
    rest = d.low + d.at;
    landedAt = performance.now();
    landSize = wheelSize;
  } else requestAnimationFrame(draw);
}
function finish(at) {
  clearTimeout(letGo);
  const d = drag;
  if (!d) return;
  d.at = at;
  d.done = true;
}
function decide() {
  const d = drag;
  if (!d) return;
  const gone = Math.abs(d.at - d.from);
  const onward = d.way === (d.from ? -1 : 1);
  finish(gone >= (onward ? Math.max(ENOUGH, 150 / view) : 0.8) ? 1 - d.from : d.from);
}

addEventListener('wheel', (e) => {
  const panel = document.querySelector('dialog[open]');
  if (panel) { // the page behind an open panel stays where it is
    const box = panel.getBoundingClientRect(); // the dark part around a panel also counts as the panel
    const beside = e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
    if (beside || panel.scrollHeight <= panel.clientHeight) e.preventDefault();
    return;
  }
  if (!wide.matches || e.ctrlKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const now = performance.now();
  const size = Math.abs(e.deltaY);
  const way = Math.sign(e.deltaY);
  const pause = now - wheelAt > 150;
  const faster = size >= 20 && size > wheelSize * 1.6;
  if (pause) mouse = size >= 40;
  wheelAt = now;
  wheelSize = size;

  if (!drag) {
    const since = now - landedAt;
    // A trackpad keeps sending the end of a swipe after you let go. That isn't a new one.
    const again = pause || (mouse && size >= 40 && size >= landSize) || faster || (since > 600 && size > landSize * 0.6 && size >= 20);
    if (now - movedAt < 500 || since < hold() || !again) {
      if (since < 1500 || now - movedAt < 1500) { e.preventDefault(); return; }
    }
    const i = current();
    if (way > 0 ? scrollY < stops[i] + extra[i] - 8 : scrollY > stops[i] + 8) return; // more of this slide to read
    e.preventDefault();
    if (!slides[i + way]) return;
    const from = way > 0 ? 0 : 1;
    drag = { low: way > 0 ? i : i - 1, from, at: from, shown: from, way, done: false, drawn: now };
    requestAnimationFrame(draw);
  }
  e.preventDefault();
  const d = drag;
  if (mouse) { // the other way takes it back
    if (size >= 40) { d.way = way; finish(way > 0 ? 1 : 0); }
    return;
  }
  if (d.done) {
    // Changed your mind while it was finishing: scroll the other way to take it back.
    if (way === (d.at ? 1 : -1) || size < 8) return;
    d.done = false;
    d.at = d.shown;
  }
  d.way = way;
  d.at = Math.min(1, Math.max(0, d.at + (way * size) / view));
  if (d.at === 0 || d.at === 1) { finish(d.at); return; }
  clearTimeout(letGo);
  letGo = setTimeout(decide, 160);
}, { passive: false });

const KEYS = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };
addEventListener('keydown', (e) => {
  let way = KEYS[e.key];
  if (!way || !wide.matches || document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target.closest('input, textarea') || (e.key === ' ' && e.target.closest('button, a'))) return;
  if (e.key === ' ' && e.shiftKey) way = -1;
  // Holding a key down doesn't run through the slides.
  if (e.repeat || performance.now() - movedAt < 400) e.preventDefault();
  else if (step(way)) e.preventDefault();
});

// Dragging the scrollbar or swiping can stop anywhere, so finish the move.
let settling = 0;
function settle() {
  if (!wide.matches || drag) return;
  const i = Math.max(0, stops.findLastIndex((y) => y <= scrollY + 2));
  const past = scrollY - stops[i] - extra[i];
  if (past <= 2 || i === slides.length - 1) { rest = i; return; }
  const share = past / (stops[i + 1] - stops[i] - extra[i]);
  const onward = rest <= i ? share > 0.12 : share > 0.88;
  go(onward ? i + 1 : i, !onward);
}

// Marks the project you are on, and tells its slide when to start its story.
let here = -1;
let arriving = 0;
function look() {
  const i = current();
  if (i === here) return;
  const old = slides[here];
  if (old && 'here' in old.dataset) { delete old.dataset.here; old.dispatchEvent(new Event('leave')); }
  here = i;
  for (const a of links) {
    const on = slides[i].contains(document.querySelector(a.hash));
    a.toggleAttribute('aria-current', on);
    if (on) a.setAttribute('aria-current', 'true');
    if (on && dock.scrollWidth > dock.clientWidth) dock.scrollLeft = a.offsetLeft - 16;
  }
  clearTimeout(arriving);
  arriving = setTimeout(() => { slides[i].dataset.here = ''; slides[i].dispatchEvent(new Event('arrive')); }, 500);
}
// The project row steps aside for the last slide.
const tuck = () => dock.toggleAttribute('data-away', last.getBoundingClientRect().top < innerHeight * 0.6);
addEventListener('scroll', () => {
  look();
  tuck();
  clearTimeout(settling);
  settling = setTimeout(settle, 170);
}, { passive: true });

const slideOf = (hash) => slides.findIndex((s) => hash.length > 1 && s.contains(document.querySelector(hash)));
const jumps = [...links, ...main.querySelectorAll('a[href="#work"]')];
for (const a of jumps) {
  a.addEventListener('click', (e) => {
    if (!wide.matches) return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    go(slideOf(a.hash));
    if (!links.includes(a)) document.querySelector(a.hash).focus({ preventScroll: true }); // Tab carries on from there
  });
}

// Tabbing to something on a covered slide brings that slide back.
addEventListener('focusin', (e) => {
  if (!wide.matches || !e.target.matches(':focus-visible')) return;
  const i = slides.findIndex((s) => s.contains(e.target));
  if (i >= 0 && i !== current()) go(i);
});

// Another setup can put the slides in another order. You stay on the one you were on.
addEventListener('setup', ({ detail }) => {
  const mine = slides[here];
  slides.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  here = slides.indexOf(mine);
  measure();
  if (wide.matches) go(here, false, 'instant');
  else if (mine.contains(detail.button)) scrollBy({ top: detail.button.getBoundingClientRect().top - detail.top, behavior: 'instant' });
  else mine.scrollIntoView({ behavior: 'instant', block: 'start' });
});

measure();
new ResizeObserver(measure).observe(main);
addEventListener('resize', () => { measure(); if (wide.matches) go(rest, false, 'instant'); });
if (wide.matches && jumps.some((a) => a.hash === location.hash)) go(slideOf(location.hash), false, 'instant');
look();
tuck();
