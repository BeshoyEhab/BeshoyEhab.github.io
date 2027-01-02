import { useEffect, useRef, useState } from 'react';
import { calm, useArrive } from '../lib/arrive.js';
import { finished } from '../lib/played.js';
import { teleport } from '../lib/teleport.js';
import Icon from './Icon.jsx';
import Blinker from './Blinker.jsx';

const Earth = () => <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#2f55e8" /><path fill="#8fe388" d="M12 30Q26 8 44 10Q50 22 36 28Q34 42 20 44Q12 40 12 30ZM62 12Q84 18 92 40Q88 54 78 46Q64 40 62 12ZM24 66Q40 58 48 74Q50 88 38 92Q24 86 24 66ZM70 68Q84 62 88 66Q82 82 70 86Q62 78 70 68Z" /><circle className="edge" cx="50" cy="50" r="48" /></svg>;
const Moon = () => <svg aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#dfe3ea" /><g fill="#b4bcc9"><circle cx="22" cy="34" r="9" /><circle cx="76" cy="20" r="7" /><circle cx="84" cy="62" r="8" /><circle cx="30" cy="82" r="7" /><circle cx="62" cy="88" r="5" /><circle cx="44" cy="12" r="4" /></g>
  <path fill="#17203a" d="M63.1 3.8A48 48 0 1 1 20.9 88.2A48 48 0 0 0 63.1 3.8Z" /><g fill="#3f4b69"><circle cx="90" cy="45" r="1.8" /><circle cx="87" cy="57" r="3" /><circle cx="80" cy="74" r="1.6" /><circle cx="84" cy="78" r="1.3" /><circle cx="66" cy="84" r="2.6" /><circle cx="52" cy="92" r="1.7" /><circle cx="84" cy="30" r="1.4" /></g><circle className="edge" cx="50" cy="50" r="48" /></svg>;
const Ring = () => <svg aria-hidden="true" className="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" pathLength="60" /></svg>;
// It winks, so you can tell when it is mirrored.
const Cat = () => (
  <svg viewBox="0 0 100 90"><path className="head" d="M12 8 34 24H66L88 8V56Q88 84 50 84T12 56Z" />
    <circle cx="35" cy="48" r="7" /><path className="line" d="M57 49Q65 42 73 49" /><path className="line" d="M42 63Q46 69 50 63Q54 69 58 63" /></svg>
);
const Duck = () => (
  <svg viewBox="0 0 100 90"><path className="head" d="M20 62Q8 50 6 38 22 48 34 46 34 42 34 30 34 8 54 8 74 8 74 28 74 36 68 42 84 50 80 66 76 84 50 84 28 84 20 62Z" />
    <path className="beak" d="M73 24 96 30 73 38Z" /><circle cx="60" cy="26" r="5" /><path className="line" d="M40 62Q52 72 62 60" /></svg>
);
const Cup = () => (
  <svg viewBox="0 0 100 90"><path className="line" d="M68 38H84Q94 38 94 50T82 64H68M28 14Q34 8 28 2M46 14Q52 8 46 2" /><path className="head" d="M10 24H70V70Q70 84 56 84H24Q10 84 10 70Z" />
    <circle cx="28" cy="46" r="5" /><path className="line" d="M46 47Q52 41 58 47M34 60Q40 67 46 60" /></svg>
);
const Robot = () => (
  <svg viewBox="0 0 100 90"><path className="line" d="M30 22V6" /><circle cx="30" cy="6" r="5" /><path className="head" d="M12 22H88V80H12Z" />
    <circle cx="34" cy="44" r="8" /><path className="line" d="M58 44H76M32 65H56" /></svg>
);
// The cat always goes first. After that it's a surprise. None of them looks the same in a mirror.
const TRAVELLERS = { cat: Cat, duck: Duck, mug: Cup, robot: Robot };
const nextOne = (old) => { const rest = Object.keys(TRAVELLERS).filter((w) => w !== old); return rest[Math.floor(Math.random() * rest.length)]; };
const flip = (turn, mirror) => `scale(${mirror ? -1 : 1}, ${turn ? -1 : 1})`;
const wrong = (turn, mirror) => (turn && mirror ? 'upside down and mirrored' : turn ? 'upside down' : 'mirrored');

// One of the two notes from Earth. It shows what to do, and gets a tick once the box is like that.
function Note({ n, icon, yes, no, needed, done }) {
  return (
    <li className={`sticky ${needed ? '' : 'never'}`}>
      <b aria-hidden="true">{n}</b>
      <span className="sign" aria-hidden="true"><Icon of={icon} /></span>
      <strong>{needed ? yes : no}</strong>
      {done && <span className="ticked" role="img" aria-label="Done"><Icon of="tick" /></span>}
    </li>
  );
}

export default function Teleport() {
  const [stage, setStage] = useState('home'); // home, sending, box, notes, fix, open
  const [who, setWho] = useState('cat');
  const [tilt, setTilt] = useState(18);
  const [trip, setTrip] = useState({}); // what the two measurements on Earth said
  const [turn, setTurn] = useState(false); // the repairs you made
  const [mirror, setMirror] = useState(false);
  const [read, setRead] = useState(false); // did you wait for the notes?
  const root = useRef(null);
  const heading = useRef(null);
  const timer = useRef(0);

  // The story starts by itself and stops at the closed box. The rest is yours.
  const touched = useRef(false);
  useArrive(root, () => { timer.current = setTimeout(() => !touched.current && send(), 900); });
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (stage === 'open') heading.current?.focus({ preventScroll: true }); }, [stage]);
  const later = (next, ms) => { clearTimeout(timer.current); timer.current = setTimeout(setStage, calm() ? 0 : ms, next); };

  function send() {
    touched.current = true;
    setTurn(false); setMirror(false); setRead(false);
    setTrip(teleport(tilt));
    setStage('sending');
    later('box', 1300);
  }
  function getNotes() { setRead(true); setStage('notes'); later('fix', 1300); }
  // What is still wrong with the cat after your repairs.
  const turned = trip.turn !== turn;
  const mirrored = trip.mirror !== mirror;
  const safe = !turned && !mirrored;
  function open() {
    setStage('open');
    if (safe) finished('quantum', `teleported my ${who}`);
  }
  function home() { if (safe) setWho(nextOne(who)); setStage('home'); setTilt((Math.random() < 0.5 ? -1 : 1) * (12 + Math.round(Math.random() * 18))); }

  const TEXT = {
    home: [`Teleport my ${who} to the Moon.`, 'No rocket and no copy. Only quantum.'],
    sending: ['Teleporting...', `Hold on, ${who}.`],
    box: [`The ${who} is in the box.`, 'It may be upside down or mirrored. Earth wrote two notes that say how to fix it. Get them first.'],
    notes: ['Two notes are on their way.', 'They travel like any message, so this is never faster than light.'],
    fix: [safe ? 'Now open it.' : 'Do what the notes say.', `Sending the ${who} meant measuring it twice on Earth. Each answer became a note.`],
    open: safe
      ? [`My ${who} is on the Moon!`, read ? 'And it left Earth, because quantum things can be moved but never copied. Labs really do this, with particles instead.' : 'You opened it without the notes and got lucky. That works one time in four.']
      : [`Oh no, my ${who}.`, `It came out ${wrong(turned, mirrored)}. ${read ? 'Do exactly what the notes say.' : 'The notes would have told you how to fix it.'}`],
  };
  const [title, text] = TEXT[stage];
  const Traveller = TRAVELLERS[who];
  const boxed = ['box', 'notes', 'fix'].includes(stage);

  return (
    <div className="which" ref={root}>
      <div className="screen">
        <div className={`worlds ${stage === 'home' || stage === 'open' ? '' : 'linked'}`}>
          <div className="planet" aria-hidden="true"><Ring /><Earth />
            {(stage === 'home' || stage === 'sending') && <div className={`rider ${stage === 'sending' ? 'leaving' : ''}`}><div style={{ transform: `rotate(${tilt}deg)` }}><Traveller /></div></div>}
            {stage === 'box' && <div className="rider waiting"><i className="slip">1</i><i className="slip">2</i></div>}
            <strong>{stage === 'home' ? `My ${who}` : stage === 'sending' ? 'Bye' : stage === 'box' ? 'Two notes' : `No ${who}`}</strong></div>
          <div className="planet moon"><Ring /><Moon />
            {(boxed || stage === 'sending') && <div className={`rider crate ${stage === 'sending' ? 'coming' : ''}`} aria-hidden="true"><div style={{ transform: flip(turn, mirror) }}>?</div></div>}
            {stage === 'open' && <div className="rider landed" aria-hidden="true"><div style={{ transform: `${flip(turned, mirrored)} rotate(${tilt}deg)` }}><Traveller /></div></div>}
            <Blinker />
            <strong aria-hidden="true">{stage === 'open' ? (safe ? `My ${who}` : `My poor ${who}`) : boxed ? `Some ${who}` : 'The Moon'}</strong></div>
          {stage === 'notes' && <><i className="memo one" aria-hidden="true">1</i><i className="memo two" aria-hidden="true">2</i></>}
        </div>
      </div>
      <div className="play">
        <h2 ref={heading} tabIndex={-1}>{title}</h2>
        <p role="status">{text}</p>
        {stage === 'fix' && <ul className="stickies" aria-label="The notes from Earth">
          <Note n="1" icon="over" yes="Turn it over" no="Don't turn it" needed={trip.turn} done={!turned} />
          <Note n="2" icon="mirror" yes="Mirror it" no="Don't mirror it" needed={trip.mirror} done={!mirrored} />
        </ul>}
        <div className="row">
          {(stage === 'home' || stage === 'sending') && <button className="btn main" aria-disabled={stage !== 'home'} onClick={() => stage === 'home' && send()}><Icon of="link" />Teleport it</button>}
          {(stage === 'box' || stage === 'notes') && <button className="btn main" aria-disabled={stage !== 'box'} onClick={() => stage === 'box' && getNotes()}><Icon of="letter" />Get the notes</button>}
          {stage === 'fix' && <><button className="btn" aria-pressed={turn} onClick={() => setTurn(!turn)}><Icon of="over" />Turn it over</button><button className="btn" aria-pressed={mirror} onClick={() => setMirror(!mirror)}><Icon of="mirror" />Mirror it</button></>}
          {boxed && <button className={`btn ${stage === 'fix' && safe ? 'main' : ''}`} aria-disabled={stage === 'notes'} onClick={() => stage !== 'notes' && open()}><Icon of="box" />{stage === 'fix' ? 'Open the box' : 'Just open it'}</button>}
          {stage === 'open' && <button className="btn main" onClick={home}><Icon of="again" />{safe ? 'Bring it back' : 'Try again'}</button>}
        </div>
      </div>
    </div>
  );
}
