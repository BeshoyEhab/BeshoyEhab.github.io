import { useEffect, useRef, useState } from 'react';
import { calm } from '../lib/arrive.js';
import BEATS from '../lib/beats.json';
import { finished } from '../lib/played.js';
import Icon from './Icon.jsx';
import Dangler from './Dangler.jsx';

// Real test recordings from the project, picked at random, with the trained classifier's real answers.
// It got every "normal" and "odd" one here right. The "fooled" ones are the 8 it got wrong
// out of 594: odd heartbeats that it called normal.
const TOTAL = 16;
const ODD = 5; // one of them is a "fooled" one
const SPIKE = 0.29; // how far into each recording the spike is
const LATE = 0.2; // a tap this late, in heartbeats, still counts
const any = (list) => list[Math.floor(Math.random() * list.length)];
const make = (kind, note = '') => ({ line: any(BEATS[kind]), odd: kind !== 'normal', ai: kind === 'odd', mark: note ? 'shown' : '', note });

function newRun() {
  const spots = Array.from({ length: TOTAL - 2 }, (_, i) => i + 2);
  while (spots.length > ODD) spots.splice(Math.floor(Math.random() * spots.length), 1);
  const trick = 1 + Math.floor(Math.random() * (ODD - 1)); // never the first odd one
  return Array.from({ length: TOTAL }, (_, i) => make(!spots.includes(i) ? 'normal' : i === spots[trick] ? 'fooled' : 'odd'));
}
const points = (beats) => {
  const hit = beats.filter((b) => b.mark === 'hit').length;
  const wrong = beats.filter((b) => b.mark === 'wrong').length;
  return { hit, wrong, you: Math.max(0, hit - wrong), ai: beats.filter((b) => b.told).length };
};
const who = (b) => (b.mark === 'hit' ? (b.ai ? 'both of you' : 'only you') : b.ai ? 'only my classifier' : 'nobody');
// The first race is a plain one. Every race after that has one of these, never the same one twice in a row.
const TWISTS = { fog: 'Now in the fog. You only see the middle.', quick: 'Now with a lot more coffee.', over: 'Now upside down. Spikes point to the floor.' };
const COLOURS = { shown: '#ffe98a', hit: '#8fe388', wrong: '#ffb3a8', missed: '#ffb3a8' };

export default function OddBeat() {
  const [stage, setStage] = useState('idle'); // idle, play, done
  const [score, setScore] = useState({ hit: 0, wrong: 0, you: 0, ai: 0 });
  const [say, setSay] = useState('');
  const canvas = useRef(null);
  const tally = useRef(null);
  const heading = useRef(null);
  const run = useRef({ at: 0, beats: null, playing: false });

  useEffect(() => {
    const el = canvas.current;
    const slide = el.closest('.project');
    const still = calm();
    // Before the race: what is normal and what isn't. After it: the odd ones, and who caught them.
    const lesson = [make('normal'), { ...make('odd', 'different'), line: BEATS.odd[0] }, make('normal'), { ...make('odd', 'different'), line: BEATS.odd[1] }];
    lesson.forEach((b) => { b.note ||= 'normal'; });
    let frame = 0;
    let before = 0;

    function draw() {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      const c = el.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const { beats, playing } = run.current;
      const twist = playing ? run.current.twist : '';
      const idle = run.current.review || lesson;
      const at = still ? Math.floor(run.current.at + 0.5) : run.current.at;
      const size = Math.min(w / 2.6, 280);
      const left = w / 2 - size / 2;
      const get = (k) => (playing ? beats[k] || { line: BEATS.normal[0], mark: '', note: '' } : idle[((k % idle.length) + idle.length) % idle.length]);
      const side = Math.ceil(w / 2 / size) + 1;
      const from = Math.floor(at) - side;
      const to = from + side * 2 + 1;
      for (let k = from; k <= to; k++) {
        const colour = COLOURS[get(k).mark];
        if (colour) { c.fillStyle = colour; c.fillRect(left + (k - at + SPIKE - 0.5) * size, 0, size + 1, h); }
      }
      c.beginPath();
      for (let k = from; k <= to; k++) {
        const { line } = get(k);
        line.forEach((v, i) => c.lineTo(left + (k - at + i / (line.length - 1)) * size, twist === 'over' ? h * 0.4 + v * h * 0.38 : h * 0.55 - v * h * 0.42));
      }
      c.fillStyle = '#17203a'; c.textAlign = 'center'; c.font = `700 ${size < 200 ? 16 : 20}px "Source Sans 3", sans-serif`;
      for (let k = from; k <= to; k++) {
        const b = get(k);
        // The classifier answers once a beat has left the middle, so it can't give anything away.
        const words = b.note || (b.told ? 'classifier: odd' : '');
        if (words) c.fillText(words, left + (k - at + SPIKE) * size, h - (h < 260 ? 14 : 28));
      }
      c.strokeStyle = '#17203a'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
      // Before a race, the classifier slams a red frame on every odd beat as it reaches the middle.
      if (!playing && !run.current.review && !still) {
        for (let k = Math.max(1, from); k <= to; k++) {
          const age = at - (k + SPIKE - 0.5);
          if (!(k % 2) || age < 0) continue;
          const grow = 1 + Math.max(0, 0.25 - age) * 2.4;
          const wide = size * 0.62 * grow;
          const high = h * 0.78 * grow;
          c.strokeStyle = '#c9241a'; c.lineWidth = 7;
          c.strokeRect(left + (k - at + SPIKE) * size - wide / 2, h * 0.47 - high / 2, wide, high);
        }
      }
      if (twist === 'fog') { c.fillStyle = '#e4ecf4'; c.fillRect(0, 0, left, h); c.fillRect(left + size, 0, w, h); }
      if (playing) { c.lineWidth = 3; c.setLineDash([10, 8]); c.strokeRect(left, 6, size, h - 12); c.setLineDash([]); }
    }

    function tick(now) {
      const r = run.current;
      const gap = Math.min(0.05, (now - before) / 1000);
      before = now;
      if (r.playing) {
        r.at += gap * (r.twist === 'quick' ? 1.35 : 1) * (still ? 0.6 : 0.8 + (r.at / TOTAL) * 1.2); // speeds up from 0.8 to 2 beats a second
        const gone = r.beats[Math.floor(r.at - SPIKE - LATE)];
        if (gone && !gone.over) {
          gone.over = true;
          gone.told = gone.ai;
          if (gone.odd && !gone.mark) { gone.mark = 'missed'; setSay('You missed one.'); }
          setScore(points(r.beats));
        }
        if (r.at > TOTAL - 0.3) {
          const p = points(r.beats);
          r.playing = false; r.at = 0;
          r.review = r.beats.filter((b) => b.odd).map((b) => ({ ...b, note: who(b) }));
          finished('ecg', p.you > p.ai ? 'beat my heartbeat classifier' : p.you < p.ai ? 'lost to my heartbeat classifier' : 'tied with my heartbeat classifier');
          setScore({ ...p, trick: r.beats.some((b) => b.odd && !b.ai && b.mark === 'hit') });
          setStage('done');
        }
      } else if (!still) {
        r.at += gap * 0.6;
        // Every second heartbeat here is an odd one.
        if (!r.review && tally.current) tally.current.textContent = Math.min(99, Math.max(0, Math.floor((r.at - SPIKE + 1.5) / 2)));
      }
      draw();
      frame = requestAnimationFrame(tick);
    }
    const start = () => { cancelAnimationFrame(frame); before = performance.now(); frame = requestAnimationFrame(tick); };
    const stop = () => cancelAnimationFrame(frame);
    slide.addEventListener('arrive', start);
    slide.addEventListener('leave', stop);
    if (still) run.current.at = 1;
    draw();
    if ('here' in slide.dataset) start();
    const sizes = new ResizeObserver(draw);
    sizes.observe(el);
    return () => { stop(); sizes.disconnect(); slide.removeEventListener('arrive', start); slide.removeEventListener('leave', stop); };
  }, []);
  useEffect(() => { if (stage === 'done') heading.current?.focus({ preventScroll: true }); }, [stage]);

  const begin = () => {
    const twist = run.current.twist === undefined ? '' : any(Object.keys(TWISTS).filter((t) => t !== run.current.twist));
    run.current = { at: -1.5, beats: newRun(), playing: true, twist };
    setScore({ hit: 0, wrong: 0, you: 0, ai: 0 });
    setSay(TWISTS[twist] || 'Tap the different ones when they reach the middle.');
    setStage('play');
  };
  function tap() {
    const r = run.current;
    if (!r.playing) return;
    // The heartbeat whose spike is inside the box, or an odd one that only just left it.
    const now = calm() ? r.at : r.at + 0.5 - SPIKE;
    const k = Math.round(now);
    const last = r.beats[k - 1];
    const b = last?.odd && !last.mark && now - (k - 0.5) < LATE ? last : r.beats[k];
    if (!b || b.mark) return;
    b.mark = b.odd ? 'hit' : 'wrong';
    setSay(b.odd ? 'Got it.' : 'That one was normal. You lose a point.');
    setScore(points(r.beats));
  }
  // Tap on press, not on release, so a quick tap counts at the right moment.
  const press = { onPointerDown: (e) => { if (e.button === 0) tap(); }, onClick: (e) => { if (e.detail === 0) tap(); } };

  const { you, ai } = score;
  let title = 'Can you beat my heartbeat classifier?';
  let text = 'These are real recordings. A normal heartbeat is one thin spike. Tap the ones that look different.';
  if (stage === 'play') { title = `You ${you}, my classifier ${ai}.`; text = say; }
  if (stage === 'done') {
    title = you > ai ? `You win, ${you} to ${ai}.` : you < ai ? `It wins, ${ai} to ${you}.` : `A draw, ${you} each.`;
    text = `One of these really fooled it, ${score.trick ? 'and you caught it' : 'and it got past you too'}. ${score.wrong ? `${score.wrong} wrong ${score.wrong === 1 ? 'tap' : 'taps'} cost you. ` : ''}In our full test it missed 8 out of 594.`;
  }

  return (
    <div className="which">
      <div className="screen"><canvas className="strip" ref={canvas} aria-hidden="true" onPointerDown={stage === 'play' ? press.onPointerDown : undefined} />{stage === 'idle' && <p className="tally" aria-hidden="true">My classifier <b ref={tally}>0</b>, you 0</p>}{stage !== 'play' && <Dangler />}</div>
      <div className="play">
        <h2 ref={heading} tabIndex={-1}>{title}</h2>
        <p role="status">{text}</p>
        {stage === 'play'
          ? <button key="tap" className="btn tap" autoFocus {...press}><Icon of="hand" />Tap</button>
          : <button key="start" className="btn" onClick={begin}><Icon of={stage === 'done' ? 'again' : 'flag'} />{stage === 'done' ? 'Race again' : 'Start the race'}</button>}
      </div>
    </div>
  );
}
