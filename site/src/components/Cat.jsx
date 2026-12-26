import { useEffect, useRef, useState } from 'react';
import { onFinished } from '../lib/played.js';
import { onKept } from '../lib/mugs.js';
import Mug from './Mug.jsx';

// What the cat says about each game nobody played, and how to go there.
const MISSED = [
  ['bookshop', 'My bot is still waiting for you.', 'Race my bot'],
  ['dotman', 'Nobody pressed my button. Thank you.', 'Press it anyway'],
  ['fetch', 'Nobody drew on my mug.', 'Draw on it'],
  ['quantum', 'My other cat is waiting to see the Moon.', 'Teleport it'],
  ['ecg', 'My classifier has nobody to race.', 'Race my classifier'],
];
const LINES = [
  'I survived the 3 AM rewrite.',
  'I only answer when I know the answer.',
  'Yes, you can email a person instead.',
  'Meow.',
];
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

function remember(done) {
  const did = Object.values(done);
  const missed = MISSED.find(([game]) => !(game in done));
  if (!missed) return ['You played all five games. Now you have to say hello. Those are the rules.'];
  const text = did.length ? `You ${list(did.slice(-3))}.` : 'You made it to the end.';
  return [`${text} ${missed[1]}`, missed];
}

// The cat from the dot-man desktop. Its eyes follow the pointer, or rest on the
// email address when there is no pointer to follow.
export default function Cat() {
  const [n, setN] = useState(0);
  const [done, setDone] = useState({});
  useEffect(() => onFinished((d) => { setDone(d); setN(0); }), []);
  const [gift, setGift] = useState(null); // the mug you drew on
  useEffect(() => onKept(setGift), []);
  const [memory, missed] = remember(done);
  const face = useRef(null);
  const [look, setLook] = useState([0, 0]);
  useEffect(() => {
    let at = null; // where the pointer was last seen, from anywhere on the page
    let frame = 0;
    const aim = () => {
      frame = 0;
      const b = face.current.getBoundingClientRect();
      if (b.top > innerHeight) return;
      let to = at;
      if (!to) {
        const m = document.querySelector('.mail').getBoundingClientRect();
        to = [m.left + m.width / 2, m.top + m.height / 2];
      }
      const x = to[0] - (b.left + b.width / 2);
      const y = to[1] - (b.top + b.height / 2);
      const far = Math.hypot(x, y) || 1;
      const by = Math.min(1, far / 200) * 4;
      setLook([(x / far) * by, (y / far) * by]);
    };
    const soon = () => { frame ||= requestAnimationFrame(aim); };
    const see = (e) => { at = [e.clientX, e.clientY]; soon(); };
    // The page moves under a still mouse, so scrolling has to look again too.
    const seen = ['pointermove', 'pointerdown', 'pointerover', 'wheel'];
    seen.forEach((t) => addEventListener(t, see, { passive: true }));
    ['scroll', 'resize'].forEach((t) => addEventListener(t, soon, { passive: true }));
    aim();
    return () => {
      cancelAnimationFrame(frame);
      seen.forEach((t) => removeEventListener(t, see));
      ['scroll', 'resize'].forEach((t) => removeEventListener(t, soon));
    };
  }, []);
  return (
    <div className="bigcat">
      <p className="bubble" role="status">{n ? LINES[n - 1] : memory}</p>
      {!n && missed && <button className="btn" onClick={() => document.querySelector(`.dock .${missed[0]}`).click()}>{missed[2]}</button>}
      <button className="pet" onClick={() => setN((n + 1) % (LINES.length + 1))} aria-label="Pet the cat">
        <svg ref={face} viewBox="0 0 100 78" aria-hidden="true">
          <path d="M12 6 34 22H66L88 6V54Q88 78 88 80H12Q12 78 12 54Z" />
          <g className="eyes"><g className="white"><circle cx="35" cy="46" r="9" /><circle cx="65" cy="46" r="9" /></g>
          <g transform={`translate(${look[0]} ${look[1]})`}><circle cx="35" cy="46" r="4.5" /><circle cx="65" cy="46" r="4.5" /></g></g>
          <path className="mouth" d="M42 62Q46 68 50 62Q54 68 58 62" />
        </svg>
      </button>
      {gift && <Mug art={gift} still className="gift" role="img" aria-label="The mug you drew on" />}
    </div>
  );
}
