// A hand that shows what to press on each slide, without a word. It taps a few times after the slide
// arrives, and never comes back to a slide you have already touched.
const SHOWS = [['.first', '.card', 'tap'], ['#dotman', '.boom', 'tap'], ['#quantum', '.play .btn', 'tap'], ['#ecg', '.play .btn', 'tap'], ['#fetch', '.easel', 'draw']];
for (const [where, what, how] of SHOWS) {
  const slide = document.querySelector(where);
  let hand = null;
  let timer = 0;
  const gone = () => { clearTimeout(timer); hand?.remove(); hand = null; };
  const come = () => {
    gone();
    timer = setTimeout(() => {
      const aim = slide.querySelector(what);
      if (!aim?.offsetParent || document.documentElement.dataset.wreck) return;
      const a = aim.getBoundingClientRect();
      const s = slide.getBoundingClientRect();
      hand = document.createElement('i');
      hand.className = `hand ${how}`;
      hand.setAttribute('aria-hidden', 'true');
      hand.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 12V5a2 2 0 0 1 4 0v6l5 1q2 1 1.5 4L18 21h-8l-5-6q0-3 4-1z"/></svg>';
      hand.style.left = `${a.left - s.left + a.width * (how === 'draw' ? 0.42 : 0.66)}px`;
      hand.style.top = `${a.top - s.top + a.height * (how === 'draw' ? 0.6 : 0.62)}px`;
      hand.addEventListener('animationend', gone);
      slide.append(hand);
    }, 1100);
  };
  const touched = () => { gone(); slide.removeEventListener('arrive', come); };
  slide.addEventListener('arrive', come);
  slide.addEventListener('leave', gone);
  addEventListener('resize', gone);
  for (const t of ['pointerdown', 'keydown', 'click']) slide.addEventListener(t, touched);
}
