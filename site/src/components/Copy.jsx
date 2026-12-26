import { useState } from 'react';

export default function Copy({ text, label, className = 'btn' }) {
  const [said, setSaid] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(text); setSaid('Copied'); } catch { setSaid(text); } // no clipboard: show it instead
    setTimeout(() => setSaid(''), 2500);
  }
  return <button className={className} onClick={copy}><span role="status">{said || label}</span></button>;
}
