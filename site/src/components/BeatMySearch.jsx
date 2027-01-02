import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CUTOFF, pick, search } from '../lib/search.js';
import { START, customers } from '../lib/rounds.js';
import { finished } from '../lib/played.js';
import Icon from './Icon.jsx';
import Lurker from './Lurker.jsx';
import { throwWords } from '../lib/words.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const QUESTION = 'Can you search better than my bot?'; // its letters can be pressed, see Lurker.jsx

function Bars({ question }) {
  return (
    <ul className="bars">
      {search(question).map((r, i) => (
        <li key={r.score ? r.title : i}>
          <strong>{r.score ? r.title : 'No match'}</strong>
          <span className="track"><span className="fill" style={{ width: `${Math.min(100, (r.score / 6) * 100)}%` }} /></span>
          <span className="score">{r.score.toFixed(1)}{r.matched.length > 0 && `, matched ${r.matched.join(', ')}`}</span>
        </li>
      ))}
    </ul>
  );
}

function FoolIt() {
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const [judged, setJudged] = useState(true);
  const [fooled, setFooled] = useState(0);
  const ask = (q) => { if (q.trim()) { setAsked(q.trim()); setText(''); setJudged(false); } };
  const best = asked && pick(asked);
  return (
    <div className="panel fool">
      <h3>Now try to fool it yourself</h3>
      <p>Ask the shop anything. It knows 24 books and 10 store policies. Nothing you type leaves this page.</p>
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} aria-label="Your question" placeholder="Something to help me sleep" />
        <button className="btn">Ask</button>
      </form>
      {!asked && <button className="plain" onClick={() => ask('Is there a book about time travel?')}>Or try: Is there a book about time travel?</button>}
      <div role="status">
        {asked && (
          <>
            <p className="said"><strong>{asked}</strong></p>
            <p>{best ? <>My search picks <strong>{best}</strong></> : <strong>My search says it doesn't know.</strong>}</p>
          </>
        )}
      </div>
      {asked && <Bars key={asked} question={asked} />}
      {asked && !judged && (
        <div className="row">
          <button className="btn" onClick={() => { setFooled(fooled + 1); setJudged(true); }}>Wrong, I fooled it</button>
          <button className="btn" onClick={() => setJudged(true)}>Fair answer</button>
        </div>
      )}
      {fooled > 0 && <p role="status"><strong>Fooled {fooled} {fooled === 1 ? 'time' : 'times'}.</strong> This is the half with no language model, so don't feel bad for it.</p>}
    </div>
  );
}

export default function BeatMySearch() {
  const [ROUNDS, setRounds] = useState(START);
  useEffect(() => setRounds(customers()), []);
  const [round, setRound] = useState(0);
  const [choice, setChoice] = useState(undefined); // undefined: not picked yet. null: "None of these"
  const [score, setScore] = useState({ you: 0, bot: 0 });
  const root = useRef(null);
  const heading = useRef(null);
  const moved = useRef(false);

  const done = round >= ROUNDS.length;
  const r = ROUNDS[round];
  const open = choice !== undefined;
  const botPick = r && pick(r.question);

  // Each new customer's words fly to the bot's pick, and again when you come back to the slide.
  useEffect(() => {
    if (done || open || calm()) return undefined;
    const slide = root.current.closest('.first');
    const matched = search(r.question)[0]?.matched || [];
    let stop = () => {};
    const go = () => { stop(); stop = throwWords(slide.querySelector('.ask'), r.question, matched); };
    go();
    slide.addEventListener('arrive', go);
    return () => { stop(); slide.removeEventListener('arrive', go); };
  }, [r?.question, open]);

  // Changes the state, letting the browser animate the stage from half to full width.
  const change = (update) => {
    moved.current = true;
    const wide = matchMedia('(min-width: 1000px)').matches;
    if (document.startViewTransition && wide && !calm()) document.startViewTransition(() => flushSync(update)).ready.catch(() => {}); // a fast player skips the animation
    else flushSync(update);
  };

  function choose(title) {
    if (open) return;
    change(() => {
      document.documentElement.dataset.playing = '';
      setChoice(title);
      setScore({ you: score.you + (title === r.right), bot: score.bot + (botPick === r.right) });
    });
  }
  const next = () => {
    if (round + 1 === ROUNDS.length) finished('bookshop', score.you > score.bot ? 'beat my bot' : score.you < score.bot ? 'lost to my bot' : 'tied with my bot');
    change(() => { setChoice(undefined); setRound(round + 1); });
  };
  const restart = () => change(() => {
    delete document.documentElement.dataset.playing;
    setChoice(undefined); setRound(0); setScore({ you: 0, bot: 0 }); setRounds(customers(ROUNDS));
  });

  // Keyboard and screen reader users land on what just changed.
  useEffect(() => {
    if (!moved.current) return;
    const h = heading.current;
    h?.focus({ preventScroll: true });
    const box = h?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > innerHeight - 160)) h.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }, [round, open]);

  useEffect(() => {
    const home = document.getElementById('home-link');
    const back = (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'instant' }); restart(); };
    home?.addEventListener('click', back);
    return () => home?.removeEventListener('click', back);
  }, []);

  if (done) {
    const { you, bot } = score;
    const result = you > bot ? 'You win' : you < bot ? 'My bot wins' : "It's a draw";
    return (
      <div className="game finished" ref={root}>
        <div>
          <h2 ref={heading} tabIndex={-1} className="result">{result}, {you} to {bot}.</h2>
          <p className="lead">You just did by hand what my bookshop bot does for every message: search, score, and decide if the answer is good enough.</p>
          <div className="panel">
            <h3>The real project</h3>
            <p>A <a href="https://github.com/BeshoyEhab/nilebooks-telegram-bot" target="_blank">Telegram bot</a> for a demo bookshop and
              a <a href="https://github.com/BeshoyEhab/technest-rag-widget" target="_blank">website widget</a> for a demo electronics store.
              They search products and store policies with BM25, then Groq or Gemini writes the reply. Built with Python.</p>
            <div className="row"><button className="btn" onClick={restart}><Icon of="again" />Play again</button><button className="btn" data-how="bookshop">How it works</button><button className="btn" data-how="test">See its test</button></div>
          </div>
        </div>
        <FoolIt />
      </div>
    );
  }

  const youRight = choice === r.right;
  const botRight = botPick === r.right;
  const verdict = youRight ? (botRight ? 'You both got it.' : 'You beat my bot.') : (botRight ? 'My bot beat you.' : 'You both missed it.');

  return (
    <div className={`game ${open ? 'open' : ''}`} ref={root}>
      <div>
        <h2 aria-label={QUESTION}>{[...QUESTION].map((c, i) => (/[a-z]/i.test(c) ? <span key={i} className="letter" aria-hidden="true">{c}</span> : c))}</h2>
        <p className={`status ${round === 0 && !open ? 'hello' : ''}`}>{round === 0 && !open
          ? 'A customer walks into my demo bookshop. Pick the card that answers. My bot is picking too.'
          : `Customer ${round + 1} of ${ROUNDS.length}. You ${score.you}, my bot ${score.bot}.`}</p>
        <div className="ask">
          <p key={round} className="bubble" ref={open ? null : heading} tabIndex={-1}>{r.question}</p>
          {!open && <i key={`pick${round}`} className="pick" aria-hidden="true"><b>?</b>My bot</i>}
        </div>
        <div className="cards">
          {r.cards.map((c) => {
            const state = !open ? '' : c.title === r.right ? 'right' : (c.title === choice || c.title === botPick) ? 'wrong' : 'out';
            const mine = c.title === choice;
            const bots = c.title === botPick;
            const who = mine && bots ? 'You and my bot' : mine ? 'You' : bots ? 'My bot' : '';
            return (
              <button key={c.label || c.title} className={`card ${state}`} aria-disabled={open} onClick={() => choose(c.title)}>
                <strong>{c.label || c.title}</strong>
                <span>{c.detail}</span>
                {open && (who || state === 'right') && <em>{state === 'right' ? 'Right answer. ' : ''}{who && `${who} picked this.`}</em>}
              </button>
            );
          })}
          <Lurker />
        </div>
      </div>
      {(open || round > 0) && (
        <div className="panel why">
          {open ? (
            <>
              <h3 ref={heading} tabIndex={-1}>{verdict}</h3>
              <p>{r.lesson}</p>
              <Bars question={r.question} />
              <p className="small">It needs at least {CUTOFF.toFixed(1)} before it answers.</p>
              <button className="btn main" onClick={next}>{round + 1 < ROUNDS.length ? 'Next customer' : 'See who won'}</button>
            </>
          ) : (
            <><h3>My bot has picked.</h3><p>Its scores stay hidden until you do.</p></>
          )}
        </div>
      )}
    </div>
  );
}
