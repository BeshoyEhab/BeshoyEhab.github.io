import { useRef } from 'react';
import { useHiding } from '../lib/hiding.js';
import { useLook } from '../lib/look.js';
import CatFace from './CatFace.jsx';

// Along the lower edge of the strip. On a wide screen it stays on the right, so it can't cover the question.
// On a phone it stays out of the middle, where its bubble has no room.
function pick(old) {
  const wide = matchMedia('(min-width: 1000px)').matches;
  const next = () => (wide ? 50 + Math.random() * 40 : (Math.random() < 0.5 ? 4 : 48) + Math.random() * 22);
  let at;
  do at = next(); while (old && Math.abs(at - old.at) < 12);
  return { at };
}

// The cat hanging upside down behind the heartbeats. Only the tip of one paw shows, under the edge.
// It is never in the line itself, because that is real data.
export default function Dangler() {
  const { spot, state, says, tip, hands } = useHiding('ecg', pick, () => 'This is called a cat scan.');
  const face = useRef(null);
  const look = useLook(face);
  if (!spot) return null;
  return (
    <div className={`lair under ${state}`} style={{ '--at': `${spot.at}%` }}>
      <button ref={tip} className="paw" {...hands} aria-label="Something is hanging behind the heartbeats">
        <svg viewBox="0 0 30 34" aria-hidden="true"><path d="M3-6V21a12 11 0 0 0 24 0V-6Z" /><path d="M11 27V32M19 27V32" /></svg>
      </button>
      {/* It hangs upside down, so its eyes have to turn the other way. */}
      <button className="bat" {...hands} tabIndex={-1} aria-hidden="true"><CatFace ref={face} look={look.map((v) => -v)} wear={state === 'out' ? ['ecg'] : []} /></button>
      <p className={`squeak ${spot.at > 45 ? 'end' : ''}`} role="status">{says}</p>
    </div>
  );
}
