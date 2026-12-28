import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { calm, useArrive } from '../lib/arrive.js';
import { finished } from '../lib/played.js';
import { WAYS, wreck } from '../lib/wreck.js';
import Tail from './Tail.jsx';

// What each press does: the name of its save, and what I say about it.
const PRESSES = [
  { title: "Don't press this button.", text: 'I mean it. It breaks this website, the real one.' },
  { save: 'one cat', title: 'I said no.', text: 'Now there is a cat. Leave the button alone.' },
  { save: 'new font', title: 'Not the font!', text: 'I picked that font for days. Please stop.' },
  { save: 'new paint', title: 'My colours!', text: 'You can still walk away. Look at the other pages first.' },
  { save: 'upside down', title: 'Which way is up?', text: 'One more press and nothing holds it together.' },
  { save: 'gravity', title: 'Well, it broke.', text: 'But every press was saved. Pick a save in the bar.' },
];
const END = WAYS.length;

export default function DontPress() {
  const [saved, setSaved] = useState(0); // how many presses have a save
  const [at, setAt] = useState(0); // which save the page shows right now
  const [chosen, setChosen] = useState(null); // the save someone asked to go back to
  const [nudge, setNudge] = useState(false);
  const place = useRef(0);
  const pressed = useRef(false); // ever, for the cat behind the button
  const timer = useRef(0);
  const root = useRef(null);
  const bars = useRef(null); // the row of saves
  const boom = useRef(null);
  const show = (n) => { place.current = n; setAt(n); wreck(WAYS.slice(0, n), calm()); };

  useArrive(root, () => setNudge(true));

  function press() {
    if (place.current === END) return;
    clearTimeout(timer.current);
    pressed.current = true;
    const n = place.current + 1; // pressing after going back starts again from there
    setNudge(false);
    setChosen(null);
    setSaved(n);
    show(n);
  }
  // Passes every save on the way, so you watch each disaster undo itself.
  // Fix everything also closes the bar when it's done.
  function goTo(to, andClose = false) {
    clearTimeout(timer.current);
    setChosen(to);
    const walk = () => {
      if (place.current !== to) {
        show(calm() ? to : place.current + Math.sign(to - place.current));
        timer.current = setTimeout(walk, calm() ? 0 : andClose ? 280 : 550);
        return;
      }
      if (to === 0) finished('dotman', 'fixed my whole website');
      else if (to === 1) finished('dotman', 'kept my cat');
      if (andClose) {
        if (document.activeElement?.closest('.history')) boom.current.focus({ preventScroll: true }); // the button you pressed is about to go
        setSaved(0);
      }
    };
    walk();
  }
  function close() { setSaved(0); setChosen(null); }

  useEffect(() => () => { clearTimeout(timer.current); wreck([], true); }, []);
  // On a phone the row is wider than the screen, so it follows the save you are on.
  useEffect(() => {
    const now = bars.current?.children[at];
    if (now) bars.current.scrollLeft = now.offsetLeft - bars.current.offsetLeft - 40;
  }, [at, saved]);
  useEffect(() => {
    if (!saved) return undefined;
    const key = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) goTo(0, true); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const there = chosen === at;
  const fixed = there && at === 0;
  let { title, text } = PRESSES[at];
  if (fixed) { title = 'Good as new.'; text = 'That is dot-man. On Linux, going back is one command:'; }
  else if (there && at === 1) { title = 'You kept the cat.'; text = 'Good choice. Everything else is back to normal.'; }

  let bar = `You broke my website ${['', 'once', 'twice'][saved] || `${saved} times`}. Press a save to go back.`;
  if (fixed) bar = 'Good as new. That was dot-man, on a whole website.';
  else if (chosen !== null && !there) bar = at > chosen ? 'Rewinding...' : 'Going forward...';
  else if (there && at === 1) bar = 'Everything is fixed, and you kept the cat.';

  return (
    <div className="which" ref={root}>
      <div className="play dont">
        <h2>{title}</h2>
        <p role="status">{text}</p>
        {fixed ? <code className="command">dot-man navigate c83e5f0</code> : null}
        <div className="mount">
          <button ref={boom} className={`btn boom ${nudge && !saved ? 'nudge' : ''}`} aria-disabled={at === END} onClick={press}>{at === END ? 'Ouch' : at ? 'Stop it' : "Don't press"}</button>
          {(!saved || fixed) && <Tail line={() => (pressed.current ? "I'm still fixing what you broke." : 'Thank you for not pressing it.')} />}
        </div>
      </div>
      {saved > 0 && createPortal(
        <>
          {at > 0 && <svg className="intruder" viewBox="0 0 100 90" aria-hidden="true"><path d="M12 8 34 24H66L88 8V56Q88 84 50 84T12 56Z" /><circle cx="35" cy="48" r="5" /><circle cx="65" cy="48" r="5" /><path className="mouth" d="M42 62Q46 68 50 62Q54 68 58 62" /></svg>}
          <div className="history" role="region" aria-label="Saved versions of this website">
            <p role="status">{bar}</p>
            <ol ref={bars}>
              {PRESSES.slice(0, saved + 1).map(({ save }, i) => (
                <li key={i}><button className="save" aria-pressed={i === at} onClick={() => goTo(i)}><strong>{save || 'before you came'}</strong></button></li>
              ))}
            </ol>
            {fixed ? <button className="btn" onClick={close}>Close</button> : <button className="btn main" onClick={() => goTo(0, true)}>Fix everything</button>}
          </div>
        </>, document.body)}
    </div>
  );
}
