import { useRef } from 'react';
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

// The cat behind the book cards. Only the tip of one ear shows.
export default function Lurker() {
  const { spot, state, says, tip, hands } = useHiding('bookshop', pick, () => 'Shh. I was at the good part.');
  const face = useRef(null);
  const look = useLook(face);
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
