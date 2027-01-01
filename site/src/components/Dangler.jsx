import { useEffect, useRef, useState } from 'react';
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

// Four beats: short or long, never all the same.
const song = () => { const s = Array.from({ length: 4 }, () => (Math.random() < 0.5 ? 'short' : 'long')); return new Set(s).size > 1 ? s : song(); };
const LONG = 380; // ms you hold for a long one

// The cat hanging upside down behind the heartbeats. Only the tip of one paw shows, under the edge.
// It is never in the line itself, because that is real data. Its paw dips to a rhythm, short and long.
// Press the paw the same way and it comes down. The marks under it show its song, and then what you pressed.
export default function Dangler() {
  const { spot, state, says, tip, hands, clue, solve } = useHiding('ecg', pick, ['Feel my pulse.', 'Now you.', 'Copy my four marks on my paw. Tap for a dot, hold for a line.'], () => 'This is called a cat scan.', true);
  const face = useRef(null);
  const look = useLook(face);
  const [beat, setBeat] = useState(['short', 'long', 'short', 'long']);
  const [lit, setLit] = useState(''); // what the paw does right now
  const [mine, setMine] = useState([]);
  const [drawn, setDrawn] = useState(0); // how much of its song it has shown, as dots and lines
  const since = useRef(0);
  const reset = useRef(0);
  const first = useRef(true);
  const heard = useRef([]);
  const shown = Boolean(spot);
  useEffect(() => { setBeat(song()); return () => clearTimeout(reset.current); }, []);
  useEffect(() => {
    if (!shown || state === 'out') return undefined;
    let i = 0;
    let t = 0;
    const play = () => {
      if (since.current || heard.current.length) { i = 0; setDrawn(0); t = setTimeout(play, 500); return; } // it listens while you play
      if (i === beat.length) { i = 0; t = setTimeout(play, 1900); return; }
      const ms = beat[i] === 'long' ? 720 : 190;
      setLit(beat[i]);
      setDrawn(i + 1);
      t = setTimeout(() => { if (!since.current) setLit(''); i += 1; t = setTimeout(play, 300); }, ms);
    };
    t = setTimeout(play, 900);
    return () => clearTimeout(t);
  }, [beat, shown, state]);
  const down = (e) => { if (e.button > 0 || e.repeat) return; since.current ||= e.timeStamp; clearTimeout(reset.current); setLit('held'); };
  function up(e) {
    if (!since.current) return;
    const kind = e.timeStamp - since.current >= LONG ? 'long' : 'short';
    since.current = 0;
    setLit('');
    const all = [...(heard.current.length < beat.length ? heard.current : []), kind]; // after a wrong try you can start again right away
    heard.current = all;
    setMine(all);
    if (first.current) { first.current = false; clue(); } // the very first press only tells you there is a puzzle
    if (all.length < beat.length) { reset.current = setTimeout(() => { heard.current = []; setMine([]); clue(); }, 2600); return; }
    if (all.every((k, n) => k === beat[n])) solve(); else clue('My heart does not go like that.');
    reset.current = setTimeout(() => { heard.current = []; setMine([]); }, 1600); // long enough to see what you did
  }
  const keys = (e) => e.key === ' ' || e.key === 'Enter';
  const paw = { onPointerDown: down, onPointerUp: up, onPointerLeave: up, onPointerCancel: () => { since.current = 0; setLit(''); }, onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => { if (keys(e)) { e.preventDefault(); e.stopPropagation(); down(e); } }, onKeyUp: (e) => { if (keys(e)) { e.preventDefault(); up(e); } } };
  if (!spot) return null;
  return (
    <div className={`lair under ${state}`} style={{ '--at': `${spot.at}%` }}>
      <button ref={tip} className={`paw ${lit ? 'dip' : ''}`} {...paw} aria-label="Something is hanging behind the heartbeats">
        <svg viewBox="0 0 30 34" aria-hidden="true"><path d="M3-6V21a12 11 0 0 0 24 0V-6Z" /><path d="M11 27V32M19 27V32" /></svg>
      </button>
      {!says && <span className={`beats ${spot.at > 55 ? 'end' : ''}`} aria-hidden="true">{mine.length ? mine.map((k, i) => <i key={i} className={k} />) : beat.slice(0, drawn).map((k, i) => <i key={`its${i}`} className={`${k} its`} />)}</span>}
      {/* It hangs upside down, so its eyes have to turn the other way. */}
      <button className="bat" {...hands} tabIndex={-1} aria-hidden="true"><CatFace ref={face} look={look.map((v) => -v)} wear={state === 'out' ? ['ecg'] : []} /></button>
      <p className={`squeak ${spot.at > 45 ? 'end' : ''}`} role="status">{says}{says && state !== 'out' && mine.length > 0 && <span className="beats said" aria-hidden="true">{mine.map((k, i) => <i key={i} className={k} />)}</span>}</p>
    </div>
  );
}
