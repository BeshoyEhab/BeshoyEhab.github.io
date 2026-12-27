import { useEffect, useRef, useState } from 'react';
import { calm, useArrive } from '../lib/arrive.js';
import { finished } from '../lib/played.js';
import { COLOURS, COLS, ROWS, keep, makeGif, squareAt } from '../lib/mugs.js';
import Barista from './Barista.jsx';
import Copy from './Copy.jsx';
import Mug from './Mug.jsx';

const EMPTY = new Uint8Array(COLS * ROWS);
// Small pictures for people who say they can't draw. Every number is a colour.
const IDEAS = [
  ['1...........1', '11.........11', '141.......141', '1441111111441', '1444444444441', '1441444441441', '1441444441441', '1444444444441', '1444141414441', '1444414144441', '.14444444441.', '..111111111..'],
  ['..222...222..', '.22222.22222.', '2288222222222', '2282222222222', '2222222222222', '2222222222222', '.22222222222.', '..222222222..', '...2222222...', '....22222....', '.....222.....', '......2......'],
  ['....11111....', '..118888811..', '.18888888881.', '.18888888881.', '1888118118881', '1888118118881', '1888888888881', '1888881888881', '1888811188881', '1888881888881', '1888888888881', '1818818818881', '.1.11.11.111.'],
  ['......55.....', '.....5.......', '..2225222....', '.222222222...', '22822222222..', '28222222222..', '22222222222..', '22222222222..', '.222222222...', '.222222222...', '..222.222....'],
];
function picture(rows) {
  const art = new Uint8Array(EMPTY);
  const left = Math.floor((COLS - rows[0].length) / 2);
  const top = Math.floor((ROWS - rows.length) / 2);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') art[(top + y) * COLS + left + x] = Number(c); }));
  return art;
}
const INSTALL = "pip install 'animated-fetch[media]' && animated-fetch --art ~/Downloads/my-mug.gif";

export default function DrawMug() {
  const [art, setArt] = useState(EMPTY);
  const [colour, setColour] = useState(2);
  const [mine, setMine] = useState(false); // is the drawing the visitor's, or the example?
  const [busy, setBusy] = useState(null); // how much of the GIF is done
  const [say, setSay] = useState('');
  const [cursor, setCursor] = useState(-1); // for drawing with the keyboard
  const root = useRef(null);
  const live = useRef(EMPTY); // the drawing right now, even between two renders
  const last = useRef(null);
  const timer = useRef(0);
  const touched = useRef(false);
  const idea = useRef(0);

  const show = (next) => { live.current = next; setArt(next); };
  const blank = !art.some(Boolean);

  // Draws the first idea by itself, square by square, until someone touches anything.
  useArrive(root, () => {
    const whole = picture(IDEAS[0]);
    const squares = [...whole.keys()].filter((i) => whole[i]);
    let n = 0;
    const next = () => {
      if (touched.current) return;
      n += 4;
      const part = new Uint8Array(EMPTY);
      squares.slice(0, n).forEach((i) => { part[i] = whole[i]; });
      show(part);
      if (n < squares.length) timer.current = setTimeout(next, 45);
    };
    if (!touched.current) next();
  });
  useEffect(() => {
    if (calm()) show(picture(IDEAS[0])); // no drawing by itself, just the finished example
    return () => clearTimeout(timer.current);
  }, []);

  // The first touch wipes the example, so the mug is yours.
  function start() {
    if (touched.current) return;
    touched.current = true;
    clearTimeout(timer.current);
    show(EMPTY);
  }
  function change(next) { show(next); setMine(true); setSay(''); }
  function done() { if (live.current.some(Boolean)) { keep(live.current); finished('fetch', 'drew on my mug'); } }

  // Fills every square between the last point and this one, so a fast line has no gaps.
  function line(to) {
    const from = last.current || to;
    const next = new Uint8Array(live.current);
    const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
    for (let n = 0; n <= steps; n++) {
      const x = Math.round(from.x + ((to.x - from.x) * n) / steps);
      const y = Math.round(from.y + ((to.y - from.y) * n) / steps);
      if (x >= 0 && y >= 0 && x < COLS && y < ROWS) next[y * COLS + x] = colour;
    }
    last.current = to;
    change(next);
  }
  function down(e) {
    if (e.button) return;
    start();
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = null;
    line(squareAt(e.currentTarget, e.clientX, e.clientY));
  }
  function move(e) {
    if (!last.current) return;
    const el = e.currentTarget;
    const points = e.nativeEvent.getCoalescedEvents?.() || [];
    (points.length ? points : [e]).forEach((p) => line(squareAt(el, p.clientX, p.clientY)));
  }
  function up() { if (last.current) { last.current = null; done(); } }
  const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function key(e) {
    const middle = Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2);
    const at = cursor < 0 ? middle : cursor;
    if (STEP[e.key]) {
      const x = Math.min(COLS - 1, Math.max(0, (at % COLS) + STEP[e.key][0]));
      const y = Math.min(ROWS - 1, Math.max(0, Math.floor(at / COLS) + STEP[e.key][1]));
      setCursor(y * COLS + x);
    } else if (e.key === ' ' || e.key === 'Enter') {
      start();
      last.current = null;
      line({ x: at % COLS, y: Math.floor(at / COLS) });
      last.current = null;
      setCursor(at);
      done();
    } else return;
    e.preventDefault();
    e.stopPropagation(); // these keys turn the slides everywhere else
  }

  function surprise() {
    touched.current = true;
    clearTimeout(timer.current);
    idea.current = (idea.current + 1) % IDEAS.length;
    change(picture(IDEAS[idea.current]));
    done();
  }
  function clear() { start(); show(EMPTY); setMine(false); setSay(''); keep(null); }
  async function download() {
    if (busy !== null || blank) return;
    touched.current = true;
    setBusy(0); setSay('');
    try {
      const url = URL.createObjectURL(await makeGif(live.current, setBusy));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'my-mug.gif';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setSay('saved');
    } catch { setSay('failed'); }
    setBusy(null);
  }

  let text = 'Use your mouse or finger, right on the mug.';
  if (say === 'saved') text = 'Saved as my-mug.gif. One command shows it in your terminal.';
  else if (say === 'failed') text = "That didn't work. Please try again.";
  else if (mine) text = 'Looks great. Take it home, it keeps steaming.';

  return (
    <div className="which" ref={root}>
      <div className="screen">
        <div className="mugs">
          <div className="cup"><Mug art={art} cursor={cursor} className="easel" tabIndex={0} role="application" aria-label="A steaming mug you can draw on. Move with the arrow keys and press space to paint."
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onBlur={() => setCursor(-1)} />
            <Barista /></div>
          <code>{mine ? 'animated-fetch --art my-mug.gif' : 'animated-fetch --art mug -o logo=none'}</code>
        </div>
      </div>
      <div className="play">
        <h2>{mine ? 'Nice mug.' : 'Draw on my mug.'}</h2>
        <p role="status">{text}</p>
        <div className="paints" role="group" aria-label="Colours">
          {COLOURS.map(([name, hex], i) => <button key={name} className={`paint ${i ? '' : 'eraser'}`} style={{ background: hex }} aria-pressed={colour === i} aria-label={name} title={name} onClick={() => setColour(i)} />)}
        </div>
        <div className="row">
          <button className="btn main" aria-disabled={busy !== null || blank} onClick={download}>{busy === null ? 'Download the GIF' : `Making it, ${busy}%`}</button>
          {say === 'saved' ? <Copy text={INSTALL} label="Copy the command" /> : <button className="btn" onClick={surprise}>I can't draw</button>}
          <button className="btn" aria-disabled={blank} onClick={clear}>Clear</button>
        </div>
      </div>
    </div>
  );
}
