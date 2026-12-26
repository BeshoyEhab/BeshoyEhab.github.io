import { useEffect, useRef, useState } from 'react';
import Copy from './Copy.jsx';
import { makeGif } from '../lib/mugs.js';

const LOGOS = [['python', 'Python'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['rust', 'Rust'], ['go', 'Go'], ['arch', 'Arch'], ['apple', 'Apple'], ['windows', 'Windows'], ['none', 'No logo']];
const SIZES = [[2, 'Small'], [4, 'Big'], [8, 'Huge']];

export default function MugMaker({ rows, mug, choose, command, back }) {
  const [size, setSize] = useState(4);
  const [dark, setDark] = useState(false);
  const [busy, setBusy] = useState(null); // how much of the GIF is done
  const [say, setSay] = useState('');
  const heading = useRef(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  async function download() {
    if (busy !== null) return;
    setBusy(0); setSay('');
    try {
      const url = URL.createObjectURL(await makeGif(mug, size, dark, setBusy));
      const link = document.createElement('a');
      link.href = url;
      link.download = `mug-${mug.view}-${mug.logo}.gif`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setSay('Saved. Use it anywhere.');
    } catch { setSay("That didn't work. Please try again."); }
    setBusy(null);
  }
  const pick = (name, list, value, set) => (
    <div className="row pick" role="group" aria-label={name}>
      {list.map(([v, text]) => <button key={v} className="btn" aria-pressed={value === v} onClick={() => set(v)}>{text}</button>)}
    </div>
  );
  return (
    <div className="play maker">
      <h2 ref={heading} tabIndex={-1}>Make your own mug.</h2>
      {pick('view', rows.view, mug.view, (v) => choose('view', v))}
      {pick('steam', rows.steam, mug.steam, (v) => choose('steam', v))}
      {pick('logo', LOGOS, mug.logo, (v) => choose('logo', v))}
      <div className="row sizes">
        {pick('size', SIZES, size, setSize)}
        {pick('background', [[false, 'See-through'], [true, 'Dark']], dark, setDark)}
      </div>
      <div className="row">
        <button className="btn main" aria-disabled={busy !== null} onClick={download}>{busy === null ? 'Download the GIF' : `Making it, ${busy}%`}</button>
        <Copy text={command} label="Copy the command" />
        <button className="btn" onClick={back}>Back to work</button>
      </div>
      <p role="status">{say || `${mug.view === 'top' ? 160 * size : 132 * size} by ${mug.view === 'top' ? 150 * size : 176 * size} pixels, and it loops forever.`}</p>
    </div>
  );
}
