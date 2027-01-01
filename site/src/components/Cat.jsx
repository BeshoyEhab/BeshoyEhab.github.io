import { useEffect, useRef, useState } from 'react';
import { cairo } from '../lib/cairo.js';
import { finished, onFinished } from '../lib/played.js';
import { onKept } from '../lib/mugs.js';
import { onFound } from '../lib/found.js';
import { familyPhoto } from '../lib/photo.js';
import { useLook } from '../lib/look.js';
import CatFace, { COSTUMES } from './CatFace.jsx';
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
  'I have my own branch. It is called nap.',
  'Somebody spun my planets once. I still feel it.',
];
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

function remember(done, now) {
  const did = Object.values(done);
  if (now?.part === 'morning' && !('fetch' in done)) return [`${did.length ? `You ${list(did.slice(-3))}. Now` : 'Good morning from Cairo.'} I need a coffee, and nobody drew on my mug.`, MISSED.find(([game]) => game === 'fetch')];
  const missed = MISSED.find(([game]) => !(game in done));
  if (!missed) return ['You played all five games. Now you have to say hello. Those are the rules.'];
  const text = did.length ? `You ${list(did.slice(-3))}.` : now?.weekend ? "It's the weekend in Cairo." : now?.part === 'evening' ? 'Good evening from Cairo.' : 'You made it to the end.';
  return [`${text} ${missed[1]}`, missed];
}

const email = () => {
  const m = document.querySelector('.mail').getBoundingClientRect();
  return [m.left + m.width / 2, m.top + m.height / 2];
};
// Where the hidden cats are, said without giving it all away.
const HIDDEN = [
  ['bookshop', 'Somebody in the bookshop reads too much.'],
  ['dotman', 'Somebody behind the red button has standards.'],
  ['quantum', 'Somebody on the Moon does not like to talk.'],
  ['ecg', 'Somebody under the heartbeats never loses the beat.'],
  ['fetch', 'Somebody behind the mug is still waiting to be served.'],
];
// What it says while you hold it, by seconds. There is no prize.
const HOLDING = [[60, 'One whole minute. You win nothing. Like, why?'], [45, 'Is everything all right at home?'], [30, 'You can let go, you know.'], [15, 'You are still here.'], [3, 'Purr.']];
const STOP = ['Stop it.', 'I said stop.', 'Last warning.'];
const CROSS = 9; // fast pokes in a row before it minds
const MAD = 15;

// The big cat at the end. Its eyes follow the pointer, or rest on the email address when there is
// no pointer to follow. Poke it too fast and it turns its back on you, until it forgives you.
export default function Cat() {
  const [n, setN] = useState(0);
  const [chat, setChat] = useState(LINES);
  useEffect(() => setChat([...LINES].sort(() => Math.random() - 0.5)), []);
  const [done, setDone] = useState({});
  useEffect(() => onFinished((d) => { setDone(d); setN(0); }), []);
  const [gift, setGift] = useState(null); // the mug you drew on
  useEffect(() => onKept(setGift), []);
  const [owned, setOwned] = useState([]); // what the cats you found were wearing
  const [hint, setHint] = useState(''); // where a cat you missed is hiding
  useEffect(() => onFound((all) => { setOwned(all); setHint(all.length === HIDDEN.length ? 'You found all of us. Family photo!' : ''); }), []);
  const [off, setOff] = useState([]); // what you took off again
  const wear = owned.filter((c) => !off.includes(c));
  const [shot, setShot] = useState(0); // how many photos you took
  const [now, setNow] = useState(null); // the time in Cairo
  useEffect(() => {
    const tell = () => setNow(cairo());
    tell();
    const clock = setInterval(tell, 60000);
    return () => clearInterval(clock);
  }, []);
  const [woken, setWoken] = useState(false);
  const [mood, setMood] = useState('');
  const [angry, setAngry] = useState(''); // what it says while it is angry
  const pokes = useRef({ count: 0, at: 0 });
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const root = useRef(null);
  const face = useRef(null);
  const look = useLook(face, email);
  const [memory, missed] = remember(done, now);
  const asleep = now?.part === 'night' && !woken && !mood;
  const unseen = HIDDEN.find(([game]) => !owned.includes(game));
  const lines = [unseen ? unseen[1] : 'You found me everywhere. I need better hiding places.', ...chat];

  const calmDown = (ms, text, first) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      pokes.current.count = 0;
      if (first) { setMood('cross'); setAngry(first); calmDown(ms / 2, text); } else { setMood(''); setAngry(text); }
    }, ms);
  };
  const [held, setHeld] = useState('');
  const hold = useRef({ since: 0, clock: 0, long: false });
  function grab() {
    const h = hold.current;
    if (h.since || mood || asleep) return;
    h.since = performance.now();
    h.long = false;
    h.clock = setInterval(() => {
      const seconds = (performance.now() - h.since) / 1000;
      const line = HOLDING.find(([from]) => seconds >= from);
      if (!line) return;
      h.long = true; // letting go is not a poke any more
      setHeld(line[1]);
      if (line === HOLDING[0]) { clearInterval(h.clock); finished('minute', 'held me for a whole minute'); }
    }, 250);
  }
  function drop() { clearInterval(hold.current.clock); hold.current.since = 0; setHeld(''); }
  useEffect(() => () => clearInterval(hold.current.clock), []);
  const petting = { onPointerDown: (e) => { if (e.button > 0) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } grab(); }, onPointerUp: drop, onPointerCancel: drop, onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => { if (e.key === ' ') grab(); }, onKeyUp: drop, onBlur: drop };
  function poke(e) {
    if (hold.current.long) { hold.current.long = false; return; }
    const p = pokes.current;
    p.count = e.timeStamp - p.at < 500 ? p.count + 1 : 1;
    p.at = e.timeStamp;
    if (mood === 'mad' || p.count >= MAD) {
      setAngry(mood === 'mad' ? "I can't hear you." : "I'm not talking to you.");
      setMood('mad');
      // It turns round first, still angry, and forgives you later. A mug makes that quicker.
      calmDown(gift ? 10000 : 20000, gift ? 'Fine. But only because of the mug.' : 'Fine. I forgive you.', "I'm watching you.");
    } else if (p.count >= CROSS) {
      setMood('cross');
      setAngry(STOP[Math.floor((p.count - CROSS) / 2)]);
      calmDown(8000, '');
    } else if (asleep) {
      setWoken(true);
      setHint(`What? It's ${now.clock} here. My human is probably still awake.`);
    } else if (mood !== 'cross') {
      setAngry('');
      setHint('');
      setN((n + 1) % (lines.length + 1));
    }
  }

  function dress(costume) {
    if (mood) setAngry("I'm not getting changed for you.");
    else setOff(off.includes(costume) ? off.filter((c) => c !== costume) : [...off, costume]);
  }
  async function photo() {
    let text = mood === 'mad' ? "That's my good side." : asleep ? 'Zzz. Wait, was that a photo?' : 'Everyone looked at the camera. That never happens.';
    try {
      const big = root.current.querySelector('.pet svg');
      const url = URL.createObjectURL(await familyPhoto({ big, kittens: [...document.querySelectorAll('.family svg')], mug: root.current.querySelector('.gift') }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'family-photo.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setShot((s) => s + 1);
    } catch { text = 'Somebody blinked. Try again.'; }
    if (mood) setAngry(text); else { setAngry(''); setHint(text); }
  }
  function clue(text) { if (!mood) { setAngry(''); setHint(text); } }

  return (
    <div ref={root} className={`bigcat ${owned.includes('quantum') ? 'roomy' : ''} ${owned.includes('fetch') && owned.length > 1 ? 'capped' : ''}`}>
      <p className="bubble" role="status">{held || angry || hint || (asleep ? `It's ${now.clock} in Cairo. Shh.` : n ? lines[n - 1] : memory)}</p>
      <div className="row">
        {!unseen && (!shot || !missed) && <button className="btn" onClick={photo}>Say cheese</button>}
        {(unseen || shot > 0) && !n && !angry && missed && <button className="btn" onClick={() => document.querySelector(`.dock .${missed[0]}`).click()}>{missed[2]}</button>}
        <div className="wardrobe" role="group" aria-label={`Costumes, ${owned.length} of ${HIDDEN.length} found`}>{HIDDEN.map(([game, text]) => (owned.includes(game)
          ? <button key={game} className="btn costume" aria-pressed={wear.includes(game)} aria-label={COSTUMES[game].name} title={COSTUMES[game].name} onClick={() => dress(game)}><svg className="catface" viewBox={COSTUMES[game].box} aria-hidden="true">{COSTUMES[game].drawing}</svg></button>
          : <button key={game} className="btn costume" aria-label="A cat you have not found. Get a clue." title="Get a clue" onClick={() => clue(text)}>?</button>))}</div>
      </div>
      <button className={`pet ${held ? 'purring' : ''}`} {...petting} onClick={poke} aria-label="Pet the cat"><CatFace ref={face} look={look} mood={asleep ? 'asleep' : mood} dark={now?.part === 'evening' || now?.part === 'night'} wear={wear} /></button>
      {shot > 0 && <i key={shot} className="flash" />}
      {gift && <Mug art={gift} className="gift" role="img" aria-label="The mug you drew on" />}
    </div>
  );
}
