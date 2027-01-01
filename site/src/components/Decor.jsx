import { useEffect, useState } from 'react';
import { calm } from '../lib/arrive.js';
import { useSetup } from '../lib/setup.js';
import CatFace from './CatFace.jsx';

const any = (from, to) => from + Math.random() * (to - from);
const DOODLES = [
  <path d="M50 8l10 28 30 1-24 18 9 29-25-17-25 17 9-29L10 37l30-1z" />,
  <><circle cx="50" cy="50" r="40" /><circle cx="52" cy="48" r="35" /></>,
  <path d="M10 50q10-40 20 0t20 0 20 0 20 0M10 70q10-20 20 0t20 0 20 0 20 0" />,
  <path d="M20 20h60v60H20zM35 5h60v60H35zM20 20L35 5M80 20L95 5M80 80l15-15M20 80l15-15" />,
  <path d="M15 15L30 75 42 52 70 85 80 75 52 45 78 38z" />,
];

// The small things that come with a setup. They land somewhere else every time.
export default function Decor() {
  const now = useSetup();
  const [spots, setSpots] = useState([]);
  const [coins, setCoins] = useState(0);
  const [pops, setPops] = useState([]);

  useEffect(() => {
    if (now === 'home') setSpots([any(3, 22), any(36, 56), any(68, 88)].map((left) => ({ left, mood: Math.random() < 0.6 ? 'asleep' : '' })));
    else if (now === 'study') setSpots([['left', any(8, 30)], ['right', any(4, 22)], ['right', any(50, 72)]].map(([side, top]) => ({ side, top, turn: any(-25, 25), of: Math.floor(Math.random() * DOODLES.length) })));
    else setSpots([]);
    if (now !== 'gaming') return undefined;
    setCoins(0);
    // Any button pays. Now and then it pays a lot.
    const pay = (e) => {
      if (!e.target.closest?.('button, a')) return;
      const worth = Math.random() < 0.12 ? 50 : Math.random() < 0.3 ? 5 : 1;
      setCoins((c) => c + worth);
      if (calm() || !e.detail) return;
      const id = Math.random();
      setPops((p) => [...p, { id, worth, x: e.clientX, y: e.clientY }]);
      setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 800);
    };
    document.addEventListener('click', pay);
    return () => document.removeEventListener('click', pay);
  }, [now]);

  return (
    <div className={`decor ${now}`} aria-hidden="true">
      {now === 'home' && <>
        <svg className="lights" width="100%" height="46"><defs><pattern id="bulbs" width="200" height="46" patternUnits="userSpaceOnUse"><path d="M0 4Q50 34 100 4T200 4" /><path d="M100 4Q150 34 200 4" /><circle cx="25" cy="17" r="7" fill="#ffd23a" /><circle cx="75" cy="17" r="7" fill="#ff8a7a" /><circle cx="125" cy="17" r="7" fill="#3fd8b4" /><circle cx="175" cy="17" r="7" fill="#ffa447" /></pattern></defs><rect width="100%" height="46" fill="url(#bulbs)" /></svg>
        {spots.map((s, i) => <div key={i} className="nap" style={{ left: `${s.left}%` }}><CatFace mood={s.mood} /></div>)}
      </>}
      {now === 'study' && spots.map((s, i) => <svg key={i} className="doodle" viewBox="0 0 100 100" style={{ [s.side]: '1vw', top: `${s.top}%`, rotate: `${s.turn}deg` }}>{DOODLES[s.of]}</svg>)}
      {now === 'gaming' && <><p className="coins"><i />{coins}</p>{pops.map((p) => <b key={p.id} className="pop" style={{ left: p.x, top: p.y }}>+{p.worth}</b>)}</>}
    </div>
  );
}
