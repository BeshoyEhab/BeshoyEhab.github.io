import { useEffect, useRef } from 'react';
import { useHiding } from '../lib/hiding.js';
import { useLook } from '../lib/look.js';
import CatFace from './CatFace.jsx';

// Left or right of the button, from a bit under its middle to near its top.
function pick(old) {
  const side = old ? -old.side : Math.random() < 0.5 ? -1 : 1;
  return { side, up: -25 + Math.random() * 85 };
}

// The cat behind the big red button. Only the tip of its tail shows. Its head comes out at the upper corner.
// It is a builder: it comes out when you broke at least four things and fixed them one by one, without the big blue button.
export default function Tail({ earned, lazy }) {
  const { spot, state, says, tip, hands, tease, solve } = useHiding('dotman', pick, ['I only work with people who fix things.', 'By hand. I do not trust big buttons.', 'Break four things or more, then fix them one by one. Never press Fix everything.'], () => 'You did that by hand? You are hired.');
  const face = useRef(null);
  const look = useLook(face);
  useEffect(() => { if (!spot) return; if (earned) solve(); else if (lazy) tease('The big blue button? Lazy.'); }, [Boolean(spot), earned, lazy]);
  if (!spot) return null;
  const up = Math.sin((spot.up * Math.PI) / 180);
  return (
    <div className={`den ${state} ${spot.side < 0 ? 'left' : ''}`} style={{ '--side': spot.side, '--turn': `${spot.side * (90 - spot.up)}deg`, '--up': up }}>
      <button ref={tip} className="tailtip" {...hands} aria-label="Something is hiding behind the button">
        <svg viewBox="0 0 26 60" aria-hidden="true"><path d="M14 66C10 46 20 36 15 24 13 18 10 15 12 9" /><path className="hair" d="M14 66C10 46 20 36 15 24 13 18 10 15 12 9" /></svg>
      </button>
      <button className="head" {...hands} tabIndex={-1} aria-hidden="true"><CatFace ref={face} look={look} wear={state === 'out' ? ['dotman'] : []} /></button>
      <p className={`squeak ${spot.side > 0 ? 'end' : ''}`} role="status">{says}</p>
    </div>
  );
}
