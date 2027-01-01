import { SETUPS, setup, useSetup } from '../lib/setup.js';
import Icon from './Icon.jsx';

// One small window for every branch, drawn in its own colours, so you can see what you get.
export function Windows() {
  const now = useSetup();
  return (
    <div className="setups" role="group" aria-label="Setups for this whole website">
      {SETUPS.map(([name]) => (
        <button key={name} className={`window ${name}`} aria-pressed={now === name} onClick={(e) => setup(name, e.currentTarget)}><span><Icon of={name} /></span><strong>{name}</strong></button>
      ))}
    </div>
  );
}

// On the dot-man slide: the windows, and the command that would do the same on Linux.
export default function Setups() {
  const now = useSetup();
  return (
    <div className="branches">
      <Windows />
      <p role="status"><code>dot-man navigate {now}</code> <span>{SETUPS.find(([name]) => name === now)[1]}</span></p>
    </div>
  );
}
