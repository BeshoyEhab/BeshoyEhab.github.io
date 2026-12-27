import { useRef } from 'react';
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

// The cat behind the mug. Only the tip of one ear shows, in the steam. You see it behind the picture of the
// mug, so the steam goes over it. The part you press lies on top, and ends at the rim, where drawing starts.
export default function Barista() {
  const { spot, state, says, tip, hands } = useHiding('fetch', pick, () => 'One purr-over, coming up.');
  const face = useRef(null);
  const look = useLook(face);
  if (!spot) return null;
  const style = { '--along': spot.along, '--at': `${spot.along * 62}%`, '--tilt': `${spot.tilt}deg` };
  return (
    <>
      <div className={`lair rim behind ${state}`} style={style} aria-hidden="true">
        <div className="lurker"><CatFace ref={face} look={look} wear={state === 'out' ? ['fetch'] : []} /></div>
      </div>
      <div className={`lair rim ${state}`} style={style}>
        <p className={`squeak ${spot.along > 0.5 ? 'end' : ''}`} role="status">{says}</p>
        <button ref={tip} className="lurker" {...hands} aria-label="Something is hiding behind the mug" />
      </div>
    </>
  );
}
