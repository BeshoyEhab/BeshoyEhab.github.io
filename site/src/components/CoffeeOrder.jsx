import { useEffect, useRef, useState } from 'react';
import { calm, useArrive } from '../lib/arrive.js';
import Copy from './Copy.jsx';
import { finished } from '../lib/played.js';

const ROWS = {
  view: [['side', 'From the side'], ['angled', 'At an angle'], ['top', 'From above']],
  steam: [['true', 'Hot'], ['false', 'Cold']],
  logo: [['python', 'Python logo'], ['none', 'No logo']],
};
// Nobody says what they want, you work it out. Each customer needs one more thing than the last.
const CUSTOMERS = [
  [
    { says: "I'm a pigeon.", wants: { view: 'top' }, hints: { view: 'Where does a pigeon see your table from?' }, happy: 'One happy pigeon.' },
    { says: "I'm a ceiling fan.", wants: { view: 'top' }, hints: { view: 'Look up. Now think about what I see.' }, happy: 'One happy ceiling fan.' },
    { says: "I'm the drone outside your window.", wants: { view: 'top' }, hints: { view: "I'm flying higher than that." }, happy: 'One happy drone.' },
  ],
  [
    { says: "I'm an ant, and I just ran 5 km.", wants: { view: 'side', steam: 'false' }, hints: { view: "I'm an ant. I can't see that high.", steam: "I'm sweating. Not a hot one, please." }, happy: 'One happy ant.' },
    { says: "I'm a cat on the floor. It's August in Cairo.", wants: { view: 'side', steam: 'false' }, hints: { view: "I'm down here, next to the mug.", steam: 'August. In Cairo. Hot coffee?' }, happy: 'One happy cat.' },
  ],
  [
    { says: 'I want to see the mug and the coffee. I forgot my coat, and I write JavaScript.', wants: { view: 'angled', steam: 'true', logo: 'none' }, hints: { view: 'I want to see both, the mug and the coffee.', steam: "I'm freezing here.", logo: 'JavaScript. Not Python.' }, happy: 'One happy JavaScript developer.' },
    { says: "Show me the mug and the coffee. I came from the snow, and I'm scared of snakes.", wants: { view: 'angled', steam: 'true', logo: 'none' }, hints: { view: 'I want to see both, the mug and the coffee.', steam: "I'm still frozen.", logo: 'There is a python on my mug!' }, happy: 'One happy customer, no snakes.' },
  ],
];
const ROUNDS = CUSTOMERS.length;
// Three new customers, never the ones who were just here.
const invite = (before) => CUSTOMERS.map((list, i) => {
  const others = list.filter((c) => c !== before?.[i]);
  return others[Math.floor(Math.random() * others.length)];
});
const START = { view: 'side', steam: 'true', logo: 'python' };
const file = (m) => `/mugs/${m.view}-${m.steam}-${m.logo}.gif`;

export default function CoffeeOrder() {
  const [orders, setOrders] = useState(CUSTOMERS.map((list) => list[0]));
  useEffect(() => setOrders(invite()), []);
  const [n, setN] = useState(0);
  const [mug, setMug] = useState(START);
  const [say, setSay] = useState('');
  const [served, setServed] = useState(false);
  const [shelf, setShelf] = useState([]); // every mug served so far
  const root = useRef(null);
  const heading = useRef(null);
  const timer = useRef(0);
  const touched = useRef(false);

  const order = orders[n];
  const last = served && n === ROUNDS - 1;
  const command = `animated-fetch --art mug${Object.keys(ROWS).filter((k) => mug[k] !== START[k]).map((k) => ` -o ${k}=${mug[k]}`).join('')}`;

  // The mug turns through its three views once, to show that it can.
  useArrive(root, () => {
    if (touched.current) return;
    ['angled', 'top', 'side'].forEach((view, i) => {
      setTimeout(() => { if (!touched.current) setMug({ ...START, view }); }, 900 * (i + 1));
    });
  });
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (served) heading.current?.focus({ preventScroll: true }); }, [served]);

  const touch = () => { touched.current = true; };
  const choose = (k, v) => { touch(); setSay(''); setMug({ ...mug, [k]: v }); };
  function serve() {
    touch();
    const wrong = Object.keys(order.wants).find((k) => order.wants[k] !== mug[k]);
    if (wrong) setSay(order.hints[wrong]);
    else { setSay(''); setServed(true); setShelf([...shelf, mug]); if (n === ROUNDS - 1) finished('fetch', 'served three coffees'); }
  }
  function next() { setServed(false); setN(last ? 0 : n + 1); if (last) { setMug(START); setShelf([]); setOrders(invite(orders)); } }

  return (
    <div className="which" ref={root}>
      <div className="screen">
        <div className="mugs">
          <Mug mug={mug} />
          <code>{command}</code>
          <div className="shelf" aria-hidden="true">{orders.map((o, i) => <span key={o.says}>{shelf[i] && <Mug mug={shelf[i]} />}</span>)}</div>
        </div>
      </div>
      <div className="play">
        <h2 ref={heading} tabIndex={-1}>{last ? 'Three happy customers.' : served ? order.happy : 'What does this customer want?'}</h2>
        {served ? (
          <>
            <p>{last ? `${order.happy} You just wrote three real commands. Install it, paste one, and the mug is in your terminal.` : 'And that was a real command. It works in any terminal.'}</p>
            <div className="row">
              {last && <Copy text={`pip install animated-fetch && ${command}`} label="Copy the last one" />}
              <button className="btn" onClick={next}>{last ? 'Open again' : 'Next customer'}</button>
            </div>
          </>
        ) : (
          <>
            <p className="bubble">{order.says}</p>
            {Object.keys(order.wants).map((k) => (
              <div className="row pick" key={k} role="group" aria-label={k}>
                {ROWS[k].map(([v, name]) => <button key={v} className="btn" aria-pressed={mug[k] === v} onClick={() => choose(k, v)}>{name}</button>)}
              </div>
            ))}
            <div className="row serve"><button className="btn main" onClick={serve}>Serve it</button><p role="status">{say}</p></div>
          </>
        )}
      </div>
    </div>
  );
}

// People who asked for less motion get the first frame, drawn once.
function Mug({ mug }) {
  const canvas = useRef(null);
  const [still, setStill] = useState(false);
  useEffect(() => setStill(calm()), []);
  useEffect(() => {
    if (!still) return;
    const img = new Image();
    img.onload = () => {
      const el = canvas.current;
      if (!el) return;
      el.width = img.naturalWidth; // the mugs come in two shapes, and this also clears the old one
      el.height = img.naturalHeight;
      el.getContext('2d').drawImage(img, 0, 0);
    };
    img.src = file(mug);
  }, [still, mug]);
  const alt = `A coffee mug drawn in terminal characters: ${Object.keys(ROWS).map((k) => ROWS[k].find(([v]) => v === mug[k])[1].toLowerCase()).join(', ')}`;
  return still ? <canvas ref={canvas} width="320" height="352" role="img" aria-label={alt} /> : <img src={file(mug)} width="320" height="352" alt={alt} />;
}
