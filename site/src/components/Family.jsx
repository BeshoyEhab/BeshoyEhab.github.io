import { useEffect, useRef, useState } from 'react';
import { onFound } from '../lib/found.js';
import { useLook } from '../lib/look.js';
import CatFace, { COSTUMES } from './CatFace.jsx';

function Kitten({ costume, nth }) {
  const face = useRef(null);
  const look = useLook(face);
  return <div className="kitten" style={{ '--nth': nth }}><CatFace ref={face} look={look} wear={[costume]} /></div>;
}

// Everybody you found, together on the last slide. They only come when you have all of them.
export default function Family() {
  const [all, setAll] = useState(false);
  useEffect(() => onFound((got) => setAll(got.length === Object.keys(COSTUMES).length)), []);
  if (!all) return null;
  return <div className="family" aria-hidden="true">{Object.keys(COSTUMES).map((c, i) => <Kitten key={c} costume={c} nth={i} />)}</div>;
}
