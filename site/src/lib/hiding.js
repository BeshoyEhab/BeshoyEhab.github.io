import { useEffect, useRef, useState } from 'react';
import { found, has } from './found.js';

const ESCAPES = ['Too slow.', 'Nope.']; // it gets away this many times before you have it

// How every hidden cat behaves. pick(old) gives its next hiding place. Only a tip of it shows. It ducks when
// a mouse rushes at it, and comes up somewhere else. Now and then it looks out by itself, which is
// how you catch it on a phone. The states are ears, peek, duck, out and gone.
export function useHiding(game, pick, line) {
  const [spot, setSpot] = useState(null);
  const [state, setState] = useState('ears');
  const [says, setSays] = useState('');
  const now = useRef('ears');
  const tip = useRef(null); // the part that shows
  const timer = useRef(0);
  const escapes = useRef(0);
  const be = (next) => { now.current = next; setState(next); };
  const later = (next, ms) => { clearTimeout(timer.current); timer.current = setTimeout(() => be(next), ms); };
  // Down, over to another place, and up again.
  const flee = (ms) => {
    be('duck');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setSays(''); setSpot(pick); timer.current = setTimeout(() => be('ears'), 60); }, ms);
  };

  useEffect(() => {
    if (has(game)) return undefined; // once found it stays found
    setSpot(pick());
    const mouse = matchMedia('(hover: hover)').matches;
    let last = null;
    const rush = (e) => {
      const speed = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) / Math.max(1, e.timeStamp - last.t) : 0;
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (e.pointerType !== 'mouse' || speed < 0.6 || !['ears', 'peek'].includes(now.current)) return;
      const b = tip.current?.getBoundingClientRect();
      if (b && Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - b.top) < 190) flee(1800);
    };
    addEventListener('pointermove', rush, { passive: true });
    const hint = setInterval(() => {
      if (now.current !== 'ears' || document.hidden) return;
      be('peek');
      later('ears', mouse ? 900 : 1900);
    }, mouse ? 45000 : 11000);
    return () => { clearInterval(hint); clearTimeout(timer.current); removeEventListener('pointermove', rush); };
  }, []);

  function grab() {
    if (!['ears', 'peek'].includes(now.current)) return;
    if (escapes.current < ESCAPES.length) {
      setSays(ESCAPES[escapes.current]);
      escapes.current += 1;
      flee(1100);
      return;
    }
    setSays(line());
    found(game);
    be('out');
    later('gone', 3600);
  }
  // A mouse catches it on the way down, before it can duck. With a keyboard it looks out while you are on it.
  const hands = {
    onClick: grab,
    onPointerDown: (e) => { if (e.pointerType === 'mouse' && !e.button) grab(); },
    onFocus: (e) => { if (e.target.matches(':focus-visible') && now.current === 'ears') be('peek'); },
    onBlur: () => { if (now.current === 'peek') be('ears'); },
  };
  return { spot: state === 'gone' ? null : spot, state, says, tip, hands };
}
