import { useEffect, useRef, useState } from 'react';
import { found, has } from './found.js';

// How every hidden cat behaves. Only a tip of it shows, and pressing that never catches it: it looks out
// and maybe says something, see WHEN. Each cat has its own puzzle, and calls solve() when you
// get it right. tease() is for a wrong try. The states are ears, peek, out and gone.
// Which press gets which clue: a hint, 3 silent looks, a hint, 5 silent looks, the answer, and then nothing ever again.
const WHEN = { 0: 0, 4: 1, 10: 2 };

// A shy cat only talks. It stays hidden until you solve it, so you can see what you are doing.
export function useHiding(game, pick, clues, line, shy = false) {
  const [spot, setSpot] = useState(null);
  const [state, setState] = useState('ears');
  const [says, setSays] = useState('');
  const now = useRef('ears');
  const tip = useRef(null); // the part that shows
  const timer = useRef(0);
  const asked = useRef(0);
  const be = (next) => { now.current = next; setState(next); };
  const awake = () => ['ears', 'peek'].includes(now.current);

  useEffect(() => {
    if (has(game)) return undefined; // once found it stays found
    setSpot(pick());
    return () => clearTimeout(timer.current);
  }, []);

  function tease(text, ms = 3400) {
    if (!awake()) return;
    if (!shy) be('peek');
    setSays(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setSays(''); be('ears'); }, ms);
  }
  function clue(otherwise = '') {
    if (!awake()) return;
    const text = clues[WHEN[asked.current]];
    asked.current += 1;
    tease(text || otherwise, text ? 4200 : 1600);
  }
  function solve() {
    if (!awake() || has(game)) return;
    clearTimeout(timer.current);
    setSays(line());
    found(game);
    be('out');
    timer.current = setTimeout(() => be('gone'), 4200);
  }
  return { spot: state === 'gone' ? null : spot, state, says, tip, tease, clue, solve, hands: { onClick: () => clue() } };
}
