import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { calm, useArrive } from '../lib/arrive.js';
import { tumble } from '../lib/tumble.js';
import { finished } from '../lib/played.js';
import { useSetup } from '../lib/setup.js';
import { BRANCHES, branchOf, flick, newRound, wreck } from '../lib/wreck.js';
import Icon from './Icon.jsx';
import { Windows } from './Setups.jsx';
import Tail from './Tail.jsx';

// What each bug is called, and what I say when it happens.
const BUGS = {
  tilt: ['Crooked', 'Who leaned on it?', 'Everything was straight a second ago.'],
  flip: ['Upside down', 'Well, now it broke.', 'But every press was saved. Pick what to fix.'],
  gravity: ['Gravity', 'Everything fell down.', 'I knew I forgot some screws.'],
  font: ['New font', 'Not the font!', 'I picked that font for days. Please stop.'],
  huge: ['Huge words', 'WHY SO LOUD?', 'That only works because you broke the font first.'],
  paint: ['New paint', 'My colours!', 'I had a whole system for those.'],
  wide: ['Wide words', 'I n e e d s p a c e .', 'So do my words, apparently.'],
  gray: ['No colours', 'Now it is 1950.', 'Somebody bring back the colours. Any colours.'],
  jelly: ['Jelly buttons', 'Why do they wobble?', 'Buttons are supposed to stand still.'],
  blank: ['Blank buttons', 'What does this one do?', 'Press it and find out. I have no idea.'],
  giant: ['Giant cat', 'Who fed it?', 'It was a normal cat five minutes ago.'],
  tiny: ['Tiny cards', 'I need glasses.', 'The books are still there. Somewhere.'],
  flat: ['Flat Earth', 'Not this again.', 'Please do not show this to anybody online.'],
  squeeze: ['Squeezed heartbeats', 'Too much coffee.', 'Nobody has a heart that fast.'],
  ice: ['Iced coffee', 'Now it is cold.', 'I only left it alone for a minute.'],
  reverse: ['Experience in reverse', 'My first job is my last?', 'You can read this one in a mirror.'],
  cat: ['A cat', 'Now there is a cat.', 'Leave the button alone.'],
  crowd: ['More cats', 'It called its friends.', 'You opened the door, not me.'],
  cards: ['Messy cards', 'My bookshop!', 'Somebody has to tidy those cards. Not you.'],
  bubble: ['Mirrored customer', 'My customers!', 'They talk backwards now.'],
  spin: ['Spinning planets', 'My planets!', 'I get dizzy just thinking about it.'],
  swap: ['Swapped planets', 'Where is Earth?', 'You moved it. To the other side.'],
  ink: ['Wrong ink', 'My heartbeats!', 'No doctor wants that colour.'],
  upside: ['Flipped heartbeats', 'Call a doctor.', 'Those hearts beat downwards now.'],
  mug: ['Upside down mug', 'My coffee!', 'The mug is upside down. Go and look.'],
  stretch: ['Wide mug', 'That is a bathtub.', 'It was upside down already, and now this.'],
  secret: ['Hidden experience', 'My career!', 'You blacked out every job I had.'],
};
const START = ["Don't press this button.", 'I mean it. It breaks this website, the real one.'];
// The button does nothing once everything is broken. Some people keep pressing it.
const WHY = { 10: ['It is already broken.', 'All of it. Look around.'], 50: ['50 presses.', 'Nothing is going to happen.'], 99: ['99.', 'Go on, then.'], 100: ['100 presses. Like, why?', 'I told you nothing would happen.'] };
const FIXED = ['Good as new.', 'That is dot-man. On Linux, going back is one command:'];

// A branch of bugs: where it is, then its bugs in the order they build on each other.
// Pressing where it is fixes the whole branch. With nothing to fix there, it takes you to its slide.
function Lane({ id, name, slide, bugs, on, onPick, onBranch, fresh }) {
  const hurt = bugs.some((b) => on.includes(b));
  const does = hurt ? `${name}. Fix all of it.` : slide ? `${name}. Go and look.` : name;
  return (
    <li className={`lane ${id === 'paint' ? 'colours' : id}`}>
      <button className={`place ${hurt ? 'hurt' : ''}`} aria-disabled={!hurt && !slide} onClick={() => onBranch(id)} aria-label={does} title={does}><Icon of={id} />{hurt && <i><Icon of="fix" /></i>}</button>
      {bugs.map((bug) => <button key={bug} className={`bug ${fresh === bug ? 'fresh' : ''}`} aria-pressed={on.includes(bug)} aria-label={BUGS[bug][0]} title={BUGS[bug][0]} onClick={() => onPick(bug)}><Icon of={bug} /></button>)}
    </li>
  );
}

export default function DontPress() {
  const [on, setOn] = useState([]); // the bugs on the page right now
  const [round, setRound] = useState(null); // what the button breaks this time, in order
  const [seen, setSeen] = useState([]); // the ones it broke so far, also if you fixed them again
  const [drawer, setDrawer] = useState(false); // is the list of every bug open?
  const [kept, setKept] = useState(false); // the notch stays once you fixed everything
  const [says, setSays] = useState(START);
  const [fixing, setFixing] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [crowd, setCrowd] = useState([]);
  const [fresh, setFresh] = useState(''); // the bug that was just added, never one that was there already
  const now = useRef([]);
  const most = useRef(0); // the most bugs there were at once, for the cat behind the button
  const [repair, setRepair] = useState(''); // how the page got fixed: by hand, or with the big button
  const timer = useRef(0);
  const root = useRef(null);
  const boom = useRef(null);
  const notch = useRef(null);
  const setup = useSetup();

  const show = (next) => {
    if (next.includes('crowd') && !now.current.includes('crowd')) setCrowd(Array.from({ length: 4 }, (_, i) => ({ left: i * 20 + Math.random() * 12, size: 90 + Math.random() * 110 })));
    most.current = Math.max(most.current, next.length);
    setFresh(next.length > now.current.length ? next.at(-1) : '');
    now.current = next;
    setOn(next);
    wreck(next, calm());
  };
  useArrive(root, () => setNudge(true));

  // While nothing is broken yet, some letters fall off by themselves each time you arrive.
  const undo = useRef(null);
  const untouched = says === START;
  useEffect(() => {
    if (!untouched || calm()) return undefined;
    const slide = root.current.closest('.project');
    let stop = () => {};
    let timer = 0;
    const leave = () => { clearTimeout(timer); stop(); };
    const arrive = () => { leave(); timer = setTimeout(() => { if (!document.documentElement.dataset.wreck) stop = tumble(slide, boom.current, undo.current); }, 700); };
    slide.addEventListener('arrive', arrive);
    slide.addEventListener('leave', leave);
    addEventListener('resize', leave);
    if ('here' in slide.dataset) arrive();
    return () => { leave(); slide.removeEventListener('arrive', arrive); slide.removeEventListener('leave', leave); removeEventListener('resize', leave); };
  }, [untouched]);

  const left = (round || []).filter((b) => !on.includes(b));
  const over = round !== null && !left.length;

  const dead = useRef(0);
  function press() {
    if (fixing) return;
    if (over) {
      dead.current += 1;
      if (WHY[dead.current]) setSays(WHY[dead.current]);
      if (dead.current === 100) finished('dotman', 'pressed a dead button 100 times');
      return;
    }
    setNudge(false);
    setDrawer(false);
    let order = round;
    if (!order) { order = newRound(); setRound(order); }
    const bug = order.find((b) => !now.current.includes(b));
    if (!bug) return;
    // What came before it on its branch is always there already, unless you fixed it in between.
    show(flick(now.current, bug));
    setSeen((s) => [...new Set([...s, bug])]);
    setSays(BUGS[bug].slice(1));
  }
  function whole(how) { // nothing is broken any more
    setRepair(how === 'hand' && most.current >= 4 ? 'hand' : how === 'hand' ? '' : 'lazy');
    most.current = 0;
    finished('dotman', 'fixed my whole website');
    setSays(FIXED);
    setRound(null);
    setSeen([]);
    setKept(true);
  }
  function pick(bug) {
    if (fixing) return;
    const before = now.current;
    const next = flick(before, bug);
    show(next);
    if (next.length > before.length) {
      setSays(BUGS[bug].slice(1));
      if (branchOf(bug).slide) visit(branchOf(bug).id);
    } else repaired(before, next);
  }
  function branch(id) {
    if (fixing) return;
    const { bugs, slide } = BRANCHES.find((b) => b.id === id);
    const before = now.current;
    const next = before.filter((b) => !bugs.includes(b));
    if (next.length === before.length) { if (slide) visit(id); return; }
    show(next);
    repaired(before, next, true);
  }
  function repaired(before, next, all) {
    if (!next.length) {
      if (!drawer && document.activeElement?.closest('.history')) boom.current.focus({ preventScroll: true });
      whole('hand');
    } else if (next.length === 1 && next[0] === 'cat') {
      finished('dotman', 'kept my cat');
      setSays(['You kept the cat.', 'Good choice. Everything else is back to normal.']);
    } else {
      const gone = before.length - next.length;
      setSays(all ? [gone > 1 ? `One press, ${gone} fixes.` : 'One down.', 'That was the whole branch. The others are still broken.'] : gone > 1 ? [`One press, ${gone} fixes.`, 'Those were on the same branch, and built on the one you fixed.'] : ['One down.', 'Only that branch changed. The others are still broken.']);
    }
  }
  // Takes off the newest bug first, so you watch each disaster undo itself. Then the bar goes away.
  function fixAll() {
    clearTimeout(timer.current);
    setFixing(true);
    const walk = () => {
      if (now.current.length) {
        show(calm() ? [] : now.current.slice(0, -1));
        timer.current = setTimeout(walk, calm() ? 0 : 280);
        return;
      }
      const inside = document.activeElement?.closest('.history'); // the button you pressed is about to go
      setFixing(false);
      setDrawer(false);
      whole();
      if (inside) setTimeout(() => notch.current?.focus({ preventScroll: true }));
    };
    walk();
  }
  function visit(id) {
    document.querySelector(id === 'work' ? '.slim a[href="#work"]' : `.dock .${id}`).click();
  }

  useEffect(() => () => { clearTimeout(timer.current); wreck([], true); }, []);
  const bar = drawer || (round !== null && (on.length > 0 || fixing));
  useEffect(() => {
    if (!bar) return undefined;
    const key = (e) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      if (now.current.length) fixAll(); else setDrawer(false);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const fixed = says === FIXED;
  // While you press the button, the bar only tells about branches it has touched.
  const lanes = drawer ? BRANCHES : BRANCHES.map((b) => ({ ...b, bugs: b.bugs.filter((bug) => seen.includes(bug) || on.includes(bug)) })).filter((b) => b.bugs.length);
  const face = <><path d="M12 8 34 24H66L88 8V56Q88 84 50 84T12 56Z" /><circle cx="35" cy="48" r="5" /><circle cx="65" cy="48" r="5" /><path className="mouth" d="M42 62Q46 68 50 62Q54 68 58 62" /></>;
  const tab = (
    <button ref={notch} className="notch" aria-expanded={drawer} aria-label={drawer ? 'Close the list of bugs' : 'Break one thing at a time'} title={drawer ? 'Close' : 'Break one thing at a time'} onClick={() => setDrawer(!drawer)}>
      <Icon of="bug" />{on.length > 0 && <b>{on.length}</b>}
    </button>
  );

  return (
    <div className="which" ref={root}>
      <div className="play dont">
        {untouched
          ? <h2 aria-label={START[0]}><span>{START[0].split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="whole" aria-hidden="true">{[...w].map((c, j) => <span key={j} className="ch">{c}</span>)}</span></Fragment>)}</span></h2>
          : <h2>{says[0]}</h2>}
        <p role="status">{says[1]}</p>
        {untouched && <code ref={undo} className="command undo" aria-hidden="true">dot-man navigate main</code>}
        {fixed ? <code className="command">dot-man navigate c83e5f0</code> : null}
        <div className="mount">
          <button ref={boom} className={`btn boom ${nudge && !on.length ? 'nudge' : ''}`} aria-disabled={over} onClick={press}>{over ? 'Ouch' : on.length ? 'Stop it' : "Don't press"}</button>
          {!on.length && <Tail earned={repair === 'hand'} lazy={repair === 'lazy'} />}
        </div>
      </div>
      {(bar || kept || setup !== 'main') && createPortal(
        <>
          {on.includes('cat') && <svg className="intruder" viewBox="0 0 100 90" aria-hidden="true">{face}</svg>}
          {on.includes('crowd') && crowd.map((c, i) => <svg key={i} className="intruder guest" style={{ left: `min(${c.left}vw, 100vw - ${Math.ceil(c.size) + 4}px)`, width: c.size }} viewBox="0 0 100 90" aria-hidden="true">{face}</svg>)}
          {bar ? (
            <div className={`history ${drawer ? 'drawer' : ''}`} role="region" aria-label="What is broken on this website">
              {drawer && tab}
              {drawer && <Windows />}
              <ol>{lanes.map((b) => <Lane key={b.id} {...b} on={on} fresh={drawer ? '' : fresh} onPick={pick} onBranch={branch} />)}</ol>
              <button className="btn main" aria-disabled={!on.length} onClick={() => on.length && !fixing && fixAll()}><Icon of="fix" />Fix everything</button>
            </div>
          ) : tab}
        </>, document.body)}
    </div>
  );
}
