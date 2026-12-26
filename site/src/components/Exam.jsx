import { useState } from 'react';
import { exam } from '../lib/exam.js';

// Every question is a square. Press one to see what the search did with it.
export default function Exam() {
  const [at, setAt] = useState(exam.findIndex((q) => !q.ok));
  const { ask, right, found, ok } = exam[at];
  return (
    <>
      <div className="exam" role="group" aria-label="The 40 questions">
        {exam.map((q, i) => (
          <button key={q.ask} className={q.ok ? 'ok' : 'no'} aria-pressed={i === at} aria-label={`${q.ask} ${q.ok ? 'Right' : 'Wrong'}`} onClick={() => setAt(i)}>{q.ok ? '✓' : '✗'}</button>
        ))}
      </div>
      <div className="asked" role="status">
        <p className="bubble">{ask}</p>
        <p><strong>{ok ? 'Right.' : 'Wrong.'}</strong> {found.length ? <>It found <strong>{found[0]}</strong> first.</> : "It said it doesn't know."}</p>
        {ok && right.length > 0 && !right.includes(found[0]) && <p>The right one was in its top three: <strong>{found.find((t) => right.includes(t))}</strong></p>}
        {!ok && <p>{right.length ? <>A right answer: <strong>{right[0]}</strong></> : "It should have said it doesn't know."}</p>}
      </div>
    </>
  );
}
