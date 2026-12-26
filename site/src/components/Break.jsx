import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { calm } from '../lib/arrive.js';
import { finished } from '../lib/played.js';
import { WAYS, wreck } from '../lib/wreck.js';

const NAMES = { font: 'new font', flip: 'upside down', paint: 'new paint', cat: 'one cat', gravity: 'gravity' };

// The visitor breaks this very website. Every break is a save, and any save can be brought back.
export default function Break({ open, won, onOpen }) {
  const [saves, setSaves] = useState([]); // what was broken, in order
  const [at, setAt] = useState(0); // how many of them are on the page right now
  const [fixed, setFixed] = useState(false);
  const timer = useRef(0);
  const place = useRef(0);
  const show = (n, list = saves) => { place.current = n; setAt(n); wreck(list.slice(0, n), calm()); };

  function ruin(way) {
    clearTimeout(timer.current);
    const list = [...saves.slice(0, place.current), way]; // breaking an older save starts again from there
    setFixed(false);
    setSaves(list);
    show(list.length, list);
  }
  function goBack(to) {
    clearTimeout(timer.current);
    if (calm()) show(to);
    const walk = () => {
      if (place.current !== to) {
        show(place.current + Math.sign(to - place.current));
        timer.current = setTimeout(walk, 550);
      } else if (to === 0) { setFixed(true); finished('dotman', 'broke my website and fixed it'); }
    };
    walk();
  }
  function close() { setSaves([]); setFixed(false); }

  useEffect(() => () => { clearTimeout(timer.current); wreck([], true); }, []);
  useEffect(() => {
    if (!saves.length) return undefined;
    const key = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) goBack(0); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const now = saves.slice(0, at);
  return (
    <>
      {open ? (
        <div className="break">
          <p><strong>Go on, break this website.</strong> Every change is saved at the bottom.</p>
          <div className="row">
            {WAYS.map(([way, text]) => <button key={way} className="btn" aria-disabled={now.includes(way)} onClick={() => now.includes(way) || ruin(way)}>{text}</button>)}
          </div>
        </div>
      ) : <button className="btn" onClick={onOpen}>{won ? 'Now break this website' : 'Or break this website'}</button>}
      {saves.length > 0 && createPortal(
        <>
          {now.includes('cat') && <svg className="intruder" viewBox="0 0 100 90" aria-hidden="true"><path d="M12 8 34 24H66L88 8V56Q88 84 50 84T12 56Z" /><circle cx="35" cy="48" r="5" /><circle cx="65" cy="48" r="5" /><path className="mouth" d="M42 62Q46 68 50 62Q54 68 58 62" /></svg>}
          <div className="history" role="region" aria-label="Saved versions of this website">
            <p role="status">{fixed ? 'Good as new. That was dot-man, on a whole website.' : `You broke my website ${['', 'once', 'twice'][saves.length] || `${saves.length} times`}. Press a save to go back.`}</p>
            <ol>
              {['before you came', ...saves.map((s) => NAMES[s])].map((name, i) => (
                <li key={`${i}${name}`}><button className="save" aria-pressed={i === at} onClick={() => goBack(i)}><strong>{name}</strong></button></li>
              ))}
            </ol>
            {fixed ? <button className="btn" onClick={close}>Close</button> : <button className="btn main" onClick={() => goBack(0)}>Fix everything</button>}
          </div>
        </>, document.body)}
    </>
  );
}
