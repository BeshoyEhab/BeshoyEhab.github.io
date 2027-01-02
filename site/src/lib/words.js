// The words the bot searches with jump out of the question and dive into its face-down pick.
export function throwWords(ask, question, matched) {
  const bubble = ask?.querySelector('.bubble');
  const pick = ask?.querySelector('.pick');
  if (!bubble || !pick) return () => {};
  const words = question.match(/[A-Za-z]+/g) || [];
  const hits = words.filter((w) => matched.some((m) => w.toLowerCase().startsWith(m)));
  const used = (hits.length ? hits : [...words].sort((a, b) => b.length - a.length)).slice(0, 3);
  const a = ask.getBoundingClientRect();
  const b = bubble.getBoundingClientRect();
  const p = pick.getBoundingClientRect();
  const chips = used.map((word, i) => {
    const chip = document.createElement('i');
    chip.className = 'flying';
    chip.textContent = word;
    chip.setAttribute('aria-hidden', 'true');
    ask.append(chip);
    const x = b.left - a.left + (b.width * (i + 0.5)) / (used.length + 0.5) - chip.offsetWidth / 2;
    const y = b.top - a.top + b.height / 2 - chip.offsetHeight / 2;
    const tx = p.left - a.left + p.width / 2 - chip.offsetWidth / 2;
    const ty = p.top - a.top + p.height / 2 - chip.offsetHeight / 2;
    const run = chip.animate([
      { translate: `${x}px ${y}px`, scale: 0.6, opacity: 0 },
      { translate: `${x}px ${y - 64}px`, scale: 1.25, rotate: `${i % 2 ? 9 : -9}deg`, opacity: 1, offset: 0.25 },
      { translate: `${x}px ${y - 56}px`, scale: 1.2, rotate: `${i % 2 ? -6 : 6}deg`, opacity: 1, offset: 0.65 },
      { translate: `${tx}px ${ty}px`, scale: 0.2, opacity: 1 },
    ], { duration: 1600, delay: 2900 + i * 280, easing: 'ease-in-out', fill: 'both' });
    run.onfinish = () => { chip.remove(); pick.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], 260); };
    return chip;
  });
  return () => chips.forEach((c) => c.remove());
}
