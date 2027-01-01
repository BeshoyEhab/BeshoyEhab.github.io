import { useEffect, useRef, useState } from 'react';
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

const code = (old) => { let n; do n = 2 + Math.floor(Math.random() * 3); while (n === old); return n; }; // 2, 3 or 4 blinks
const ROUNDS = 3;

// The cat on the dark side of the Moon. Only its eyes show, when they are open. They blink a number, wait, and
// blink it again. Knock on the Moon that many times. Three numbers in a row bring it out.
export default function Blinker() {
  const { spot, state, says, tip, hands, tease, solve } = useHiding('quantum', pick, ['Watch my eyes.', 'Knock, knock.', 'Count my blinks, then press the Moon that many times. Three rounds.'], () => 'One small step for a cat.', true);
  const face = useRef(null);
  const look = useLook(face);
  const [blinks, setBlinks] = useState(3);
  const [won, setWon] = useState(0);
  const knocks = useRef(0);
  const [mine, setMine] = useState({ n: 0, mark: '' }); // your knocks, as dots on the Moon
  const wipe = useRef(0);
  const timer = useRef(0);
  const act = useRef(null);
  act.current = () => {
    if (!spot || !['ears', 'peek'].includes(state)) return;
    knocks.current += 1;
    setMine({ n: knocks.current, mark: '' });
    clearTimeout(timer.current);
    clearTimeout(wipe.current);
    // It waits until you stop, then it counts.
    timer.current = setTimeout(() => {
      const n = knocks.current;
      knocks.current = 0;
      setMine({ n, mark: n === blinks ? 'yes' : 'no' });
      wipe.current = setTimeout(() => setMine({ n: 0, mark: '' }), 1300);
      if (n !== blinks) { setWon(0); setBlinks(code(blinks)); if (n > 1) tease(`That was ${n}. Watch again.`); return; }
      if (won + 1 === ROUNDS) { solve(); return; }
      setWon(won + 1);
      setBlinks(code(blinks));
      tease(won ? 'One more.' : 'Yes. Again.', 1300);
    }, 900);
  };
  useEffect(() => {
    setBlinks(code());
    const moon = document.querySelector('#quantum .moon');
    const knock = (e) => { if (!e.target.closest('.glint, .head')) { act.current(); moon.classList.remove('knocked'); void moon.offsetWidth; moon.classList.add('knocked'); } };
    moon.addEventListener('click', knock);
    return () => { clearTimeout(timer.current); clearTimeout(wipe.current); moon.removeEventListener('click', knock); };
  }, []);
  if (!spot) return null;
  const length = blinks * 0.5 + 1.9; // seconds: the blinks, then a long rest in the dark
  return (
    <div className={`den dark ${state}`} style={{ '--x': `${spot.x}%`, '--y': `${spot.y}%` }}>
      <button ref={tip} className="glint" {...hands} aria-label="Something is blinking on the dark side of the Moon">
        <svg key={`${blinks}-${won}`} style={{ '--blinks': `blinks-${blinks} ${length}s step-end infinite` }} viewBox="0 0 12 6" aria-hidden="true"><circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="3" r="1.5" /></svg>
      </button>
      <button className="head" {...hands} tabIndex={-1} aria-hidden="true"><CatFace ref={face} look={look} wear={state === 'out' ? ['quantum'] : []} /></button>
      {mine.n > 0 && state !== 'out' && <span className={`knocks ${mine.mark}`} aria-hidden="true">{Array.from({ length: Math.min(mine.n, 8) }, (_, i) => <i key={i} />)}</span>}
      <p className="squeak end" role="status">{says}</p>
    </div>
  );
}
