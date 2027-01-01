import { useEffect, useRef } from 'react';
import { useHiding } from '../lib/hiding.js';
import { useLook } from '../lib/look.js';
import CatFace from './CatFace.jsx';

// Somewhere behind the lower cards, never the first row, so it can't cover the question.
function pick(old) {
  const wide = matchMedia('(min-width: 561px)').matches;
  const spots = wide ? [[2, 1], [2, 2]] : [[2, 1], [3, 1], [4, 1]];
  const free = spots.filter(([row, col]) => !old || row !== old.row || col !== old.col);
  const [row, col] = free[Math.floor(Math.random() * free.length)];
  return { row, col, left: 4 + Math.random() * 60, tilt: Math.random() < 0.5 ? -9 : 9 };
}

// The cat behind the book cards. Only the tip of one ear shows. It likes words, so you have to spell it:
// press C, A and T in the big question above, in that order, or type them.
const WORD = 'cat';
export default function Lurker() {
  const { spot, state, says, tip, hands, tease, solve } = useHiding('bookshop', pick, ['I only come out for people who can spell.', 'What am I?', 'Press C, A, T in the big question up there.'], () => 'Shh. I was at the good part.');
  const face = useRef(null);
  const look = useLook(face);
  const at = useRef(0);
  const act = useRef(null);
  act.current = (letter, button) => {
    if (!spot) return;
    const marks = () => document.querySelectorAll('#bookshop .letter');
    if (letter === WORD[at.current]) {
      at.current += 1;
      button?.classList.add('lit');
      if (at.current === WORD.length) { at.current = 0; solve(); setTimeout(() => marks().forEach((m) => m.classList.remove('lit')), 1200); }
    } else {
      if (at.current) tease('That is not how you spell me.');
      at.current = letter === WORD[0] ? 1 : 0;
      marks().forEach((m) => m.classList.remove('lit'));
      if (at.current) button?.classList.add('lit');
    }
  };
  useEffect(() => {
    const press = (e) => { const m = e.target.closest?.('#bookshop .letter'); if (m) act.current(m.textContent.toLowerCase(), m); };
    const type = (e) => { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea') && document.querySelector('.first').hasAttribute('data-here')) act.current(e.key.toLowerCase()); };
    document.addEventListener('click', press);
    addEventListener('keydown', type);
    return () => { document.removeEventListener('click', press); removeEventListener('keydown', type); };
  }, []);
  if (!spot) return null;
  return (
    <div className={`lair ${state}`} style={{ gridArea: `${spot.row} / ${spot.col} / ${spot.row + 1} / ${spot.col + 1}`, '--at': `${spot.left}%`, '--tilt': `${spot.tilt}deg` }}>
      <p className={`squeak ${spot.left > 34 ? 'end' : ''}`} role="status">{says}</p>
      <button ref={tip} className="lurker" {...hands} aria-label="Something is hiding between the books">
        <CatFace ref={face} look={look} wear={state === 'out' ? ['bookshop'] : []} />
      </button>
    </div>
  );
}
