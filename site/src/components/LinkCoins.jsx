import { useEffect, useRef, useState } from 'react';
import { calm, useArrive } from '../lib/arrive.js';
import { finished } from '../lib/played.js';

const LETTERS = 5;
const AIR = 800; // ms a coin spends in the air
const S = Math.SQRT1_2;
const NAME = { H: 'heads', T: 'tails' };

// The same maths as the emulator: four amplitudes, for HH, HT, TH and TT.
export function throwCoins(linked) {
  let q = [S, 0, S, 0]; // H on the first coin
  if (linked) q = [q[0], q[1], q[3], q[2]]; // CNOT: the second follows the first
  else q = [S * (q[0] + q[1]), S * (q[0] - q[1]), S * (q[2] + q[3]), S * (q[2] - q[3])]; // H on the second
  let dice = Math.random();
  const i = q.findIndex((a) => (dice -= a * a) < 0);
  return i < 0 ? 'HH' : ['HH', 'HT', 'TH', 'TT'][i];
}

const Earth = () => <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#2f55e8" /><path fill="#8fe388" d="M12 30Q26 8 44 10Q50 22 36 28Q34 42 20 44Q12 40 12 30ZM62 12Q84 18 92 40Q88 54 78 46Q64 40 62 12ZM24 66Q40 58 48 74Q50 88 38 92Q24 86 24 66ZM70 68Q84 62 88 66Q82 82 70 86Q62 78 70 68Z" /><circle className="edge" cx="50" cy="50" r="48" /></svg>;
const Moon = () => <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#dfe3ea" /><g fill="#b4bcc9"><circle cx="22" cy="34" r="9" /><circle cx="76" cy="20" r="7" /><circle cx="84" cy="62" r="8" /><circle cx="30" cy="82" r="7" /><circle cx="62" cy="88" r="5" /><circle cx="44" cy="12" r="4" /></g><circle className="edge" cx="50" cy="50" r="48" /></svg>;

const Ring = () => <svg className="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" pathLength="60" /></svg>;

export default function LinkCoins() {
  const [quantum, setQuantum] = useState(false);
  const [coins, setCoins] = useState('H?'); // thrown for real in the browser, below
  const [air, setAir] = useState(false); // are they spinning?
  const [guess, setGuess] = useState('');
  const [open, setOpen] = useState(false); // is the Moon coin showing?
  const [code, setCode] = useState(null); // the secret code, once you start making one
  const root = useRef(null);
  const heading = useRef(null);
  const timer = useRef(0);
  const touched = useRef(false);

  useEffect(() => { setCoins(throwCoins(false)); return () => clearTimeout(timer.current); }, []);
  useEffect(() => { if (open) heading.current?.focus({ preventScroll: true }); }, [open]);

  function toss(q, landed) {
    clearTimeout(timer.current);
    const land = () => { const c = throwCoins(q); setAir(false); setCoins(c); landed?.(c); };
    if (calm()) { land(); return; }
    setAir(true);
    timer.current = setTimeout(land, AIR);
  }
  // Both coins go up once when the slide arrives.
  useArrive(root, () => { if (!touched.current) toss(false); });

  function say(side) {
    if (air) return;
    touched.current = true;
    setGuess(side);
    if (quantum && side !== coins[1]) return; // they always match, so look again
    setOpen(true);
    if (quantum) finished('quantum', 'read a coin on the Moon');
  }
  function start(q) {
    setQuantum(q); setGuess(''); setOpen(false); setCode(null);
    toss(q);
  }
  function makeCode(so = '') {
    setCode(so);
    toss(true, (c) => {
      const now = so + c[0]; // both coins show the same side, so both ends write the same letter
      setCode(now);
      if (now.length < LETTERS) timer.current = setTimeout(makeCode, calm() ? 0 : 350, now);
    });
  }

  const ready = code?.length === LETTERS;
  const mine = NAME[coins[0]];
  let title = 'What did the coin on the Moon land on?';
  let text = `Yours landed on ${mine}. Take a guess.`;
  if (code !== null) {
    title = ready ? 'You share a secret code.' : 'Making a secret code.';
    text = ready ? 'You both have it, but nobody sent it, so nobody could steal it on the way. Labs make real secret keys with this idea.' : 'Every throw gives you both the same letter.';
  } else if (!quantum && open) {
    title = guess === coins[1] ? 'Right, but that was luck.' : `No, it was ${NAME[coins[1]]}.`;
    text = 'Normal coins know nothing about each other.';
  } else if (quantum && open) {
    title = 'You knew, without looking.';
    text = 'Nobody can predict how they land, but they always match. This is called entanglement. Now use it.';
  } else if (air) {
    text = 'Both coins are in the air.';
    if (quantum) title = 'Now try quantum coins.';
  } else if (quantum) {
    title = 'Now try quantum coins.';
    text = guess ? `Look at yours: ${mine}. These two always match.` : `These two always match. Yours landed on ${mine}, so the one on the Moon is...`;
  }

  const show = open || code !== null;
  return (
    <div className="which" ref={root}>
      <div className="screen">
        <div className={`coins ${quantum ? 'linked' : ''}`} aria-hidden="true">
          <div className="planet"><Ring /><Earth /><b className={`coin ${air ? 'air' : ''}`}>{air ? '' : coins[0]}</b><strong className={code ? 'code' : ''}>{code || 'Your coin'}</strong></div>
          <div className="planet"><Ring /><Moon /><b className={`coin ${air ? 'air' : show ? '' : 'hidden'}`}>{air ? '' : show ? coins[1] : '?'}</b><strong className={code ? 'code' : ''}>{code || 'On the Moon'}</strong></div>
        </div>
      </div>
      <div className="play">
        <h2 ref={heading} tabIndex={-1}>{title}</h2>
        <p role="status">{text}</p>
        <div className="row">
          {!show && Object.keys(NAME).map((s) => <button key={s} className="btn" aria-disabled={air} onClick={() => say(s)}>{s === 'H' ? 'Heads' : 'Tails'}</button>)}
          {show && !quantum && <button className="btn main" onClick={() => start(true)}>Try quantum coins</button>}
          {show && quantum && code === null && <button className="btn main" onClick={() => makeCode()}>Make a secret code</button>}
          {code !== null && <button className="btn" onClick={() => start(false)}>Start over</button>}
        </div>
      </div>
    </div>
  );
}
