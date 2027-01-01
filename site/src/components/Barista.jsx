import { useEffect, useRef, useState } from 'react';
import { COLOURS } from '../lib/mugs.js';
import { useHiding } from '../lib/hiding.js';
import { useLook } from '../lib/look.js';
import CatFace from './CatFace.jsx';

// Somewhere along the rim of the mug: 0 is its left side and 1 its right side.
// The first time, its right ear is up in the steam.
function pick(old) {
  if (!old) return { along: 0.25 + Math.random() * 0.2, tilt: -9 };
  let along;
  do along = 0.06 + Math.random() * 0.88; while (Math.abs(along - old.along) < 0.3);
  return { along, tilt: Math.random() < 0.5 ? -9 : 9 };
}

// Three different colours, never the eraser, black or white.
const order = () => [2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, 3);

// The cat behind the mug. Only the tip of one ear shows, in the steam. You see it behind the picture of the
// mug, so the steam goes over it. The part you press lies on top, and ends at the rim, where drawing starts.
// It takes orders in colours: paint with its three colours, one after the other.
export default function Barista({ stroke }) {
  const { spot, state, says, tip, hands, tease, solve } = useHiding('fetch', pick, ['I ordered ages ago.', 'Left to right, please.', 'Paint a bit with my first colour, then the second, then the third.'], () => 'One purr-over, coming up.');
  const face = useRef(null);
  const look = useLook(face);
  const [wish, setWish] = useState([2, 5, 6]);
  const [got, setGot] = useState(0);
  useEffect(() => setWish(order()), []);
  useEffect(() => {
    if (!stroke || !spot) return;
    if (stroke.colour === wish[got]) {
      if (got + 1 === wish.length) solve(); else { setGot(got + 1); tease('Mhm.', 1600); }
    } else if (got && stroke.colour !== wish[got - 1]) { setGot(stroke.colour === wish[0] ? 1 : 0); tease('That is not what I ordered.'); }
  }, [stroke]);
  if (!spot) return null;
  const style = { '--along': spot.along, '--at': `${spot.along * 62}%`, '--tilt': `${spot.tilt}deg` };
  return (
    <>
      <div className={`lair rim behind ${state}`} style={style} aria-hidden="true">
        <div className="lurker"><CatFace ref={face} look={look} wear={state === 'out' ? ['fetch'] : []} /></div>
      </div>
      <div className={`lair rim ${state}`} style={style}>
        <p className={`squeak ${spot.along > 0.5 ? 'end' : ''}`} role="status">{says}{state === 'peek' && <span className="wish" role="img" aria-label={wish.map((c) => COLOURS[c][0]).join(', ')}>{wish.map((c, i) => <i key={c} className={i < got ? 'got' : ''} style={{ background: COLOURS[c][1] }} />)}</span>}</p>
        <button ref={tip} className="lurker" {...hands} aria-label="Something is hiding behind the mug" />
      </div>
    </>
  );
}
