import { useEffect, useRef, useState } from 'react';
import { calm, useArrive } from '../lib/arrive.js';
import { finished } from '../lib/played.js';
import Break from './Break.jsx';

// Always the same six saves, in the same order. The first three work.
const SAVES = [
  { note: 'fresh install', time: 'Mon 10:00', look: 'plain' },
  { note: 'new wallpaper', time: 'Mon 18:20', look: 'wallpaper' },
  { note: 'added a cat', time: 'Tue 21:15', look: 'cat' },
  { note: 'tiny change', time: 'Wed 23:40', look: 'cat upside' },
  { note: 'rewrote it at 3 AM', time: 'Thu 03:07', look: 'cat fallen' },
  { note: 'final version', time: 'Thu 03:58', look: 'cat pink' },
];
const LAST_GOOD = 2;
const NOW = SAVES.length - 1;

function Desktop({ look, time, broken }) {
  return (
    <div className={`desktop ${look}`} aria-hidden="true">
      <div className="inside">
        <div className="topbar"><span>my desktop</span><b>{time}</b></div>
        <div className="win one"><b>terminal</b><code>{broken ? 'command not found' : 'all good here'}</code></div>
        <div className="win two"><b>editor</b><code>{broken ? 'error on line 1' : 'notes.txt'}</code></div>
        <svg className="kitty" viewBox="0 0 100 90"><path d="M12 8 34 24H66L88 8V56Q88 84 50 84T12 56Z" /><circle cx="35" cy="48" r="5" /><circle cx="65" cy="48" r="5" /><path className="mouth" d="M42 62Q46 68 50 62Q54 68 58 62" /></svg>
      </div>
    </div>
  );
}

export default function WhichSave() {
  const [at, setAt] = useState(NOW);
  const [breaking, setBreaking] = useState(false);
  const [chosen, setChosen] = useState(null); // the save someone asked to go back to
  const screen = useRef(null);
  const timer = useRef(0);
  const touched = useRef(false);
  const heading = useRef(null);
  const there = chosen !== null && at === chosen;
  const fixed = there && at === LAST_GOOD;

  // Shows how it broke, once, when the slide arrives. Any press stops it.
  useArrive(screen, () => {
    if (touched.current) return;
    const tell = (i) => {
      setAt(i);
      if (i < NOW) timer.current = setTimeout(() => tell(i + 1), 850);
    };
    tell(0);
  });
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!fixed) return;
    finished('dotman', 'fixed my desktop');
    heading.current?.focus({ preventScroll: true });
  }, [fixed]);

  // Going back passes every save on the way, so you watch each disaster undo itself.
  function goBack(to) {
    clearTimeout(timer.current);
    // Pressed before the story was over: start from the broken desktop.
    let i = touched.current ? at : NOW;
    touched.current = true;
    setChosen(to);
    if (calm()) { setAt(to); return; }
    setAt(i);
    const walk = () => {
      if (i === to) return;
      i += Math.sign(to - i);
      setAt(i);
      timer.current = setTimeout(walk, 420);
    };
    timer.current = setTimeout(walk, 150);
  }

  let say = 'One of these saves still works and has the cat. Press it.';
  if (chosen !== null && !there) say = at > chosen ? 'Rewinding...' : 'Going forward...';
  else if (fixed) say = 'That is dot-man. It saved your setup, and this one command brought it back:';
  else if (there) say = at < LAST_GOOD ? 'It works, but the cat is gone. You went too far.' : at === NOW ? 'That is the broken one. Go back further.' : 'Still broken. Go back further.';

  return (
    <div className="which">
      <div className="screen" ref={screen}>
        <Desktop look={SAVES[at].look} time={SAVES[at].time} broken={at > LAST_GOOD} />
      </div>
      <div className="play">
        <h2 ref={heading} tabIndex={-1}>{fixed ? 'You fixed it.' : 'I broke my desktop. Take me back.'}</h2>
        <ol className="saves">
          {SAVES.map((s, i) => (
            <li key={s.note}>
              <button className={`save ${i === at && there ? (fixed ? 'good' : 'bad') : ''}`} aria-pressed={i === at} onClick={() => goBack(i)}>
                <strong>{s.note}</strong><span>{s.time}</span>
              </button>
            </li>
          ))}
        </ol>
        <p role="status">{say}</p>
        {fixed && !breaking && <code className="command">dot-man navigate c83e5f0</code>}
        <Break open={breaking} won={fixed} onOpen={() => setBreaking(true)} />
      </div>
    </div>
  );
}
