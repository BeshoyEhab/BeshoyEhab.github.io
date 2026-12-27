import { useRef } from 'react';
import { useHiding } from '../lib/hiding.js';
import { useLook } from '../lib/look.js';
import CatFace from './CatFace.jsx';

// Somewhere in the shadow of the Moon, in the middle of the dark part. The angle is in degrees,
// from the right side downwards. The sunny part is the same circle as the Moon, moved by (-16, -8).
function pick(old) {
  let angle;
  do angle = -20 + Math.random() * 90; while (old && Math.abs(angle - old.angle) < 25);
  const [x, y] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const b = 16 * x + 8 * y;
  const sunny = Math.sqrt(b * b - 320 + 48 * 48) - b;
  const far = (sunny + 48) / 2;
  return { angle, x: 50 + far * x, y: 50 + far * y };
}

// The cat on the dark side of the Moon. Only its eyes show, when they are open.
export default function Blinker() {
  const { spot, state, says, tip, hands } = useHiding('quantum', pick, () => 'One small step for a cat.');
  const face = useRef(null);
  const look = useLook(face);
  if (!spot) return null;
  return (
    <div className={`den dark ${state}`} style={{ '--x': `${spot.x}%`, '--y': `${spot.y}%` }}>
      <button ref={tip} className="glint" {...hands} aria-label="Something is blinking on the dark side of the Moon">
        <svg viewBox="0 0 12 6" aria-hidden="true"><circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="3" r="1.5" /></svg>
      </button>
      <button className="head" {...hands} tabIndex={-1} aria-hidden="true"><CatFace ref={face} look={look} wear={state === 'out' ? ['quantum'] : []} /></button>
      <p className="squeak end" role="status">{says}</p>
    </div>
  );
}
