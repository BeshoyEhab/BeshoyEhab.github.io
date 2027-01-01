// The branches of this website. Each one is a whole setup, like a dot-man branch is a whole desktop.
// Nothing is remembered: a refresh always brings back main.
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { calm } from './arrive.js';

export const SETUPS = [
  ['main', 'This is how you found it.'],
  ['work', 'No games. My experience and how I built things come first.'],
  ['home', 'Shoes off. Mind the cats.'],
  ['gaming', 'Every button is worth something now.'],
  ['study', 'It is exam season. Please be quiet.'],
  ['server', 'No screen, no design. It still works.'],
];
let now = 'main';
const listeners = new Set();

function apply(name) {
  const root = document.documentElement;
  now = name;
  if (name === 'main') delete root.dataset.setup; else root.dataset.setup = name;
  // At work, the experience comes right after the first slide. These two have no games in them, so they can move.
  const about = document.getElementById('work').closest('.about');
  const more = document.getElementById('more');
  if (name === 'work') document.querySelector('.first').after(about, more);
  else document.getElementById('fetch').after(more, about);
  flushSync(() => listeners.forEach((f) => f(name)));
}

// The new setup spreads over the page from the button you pressed.
export function setup(name, button) {
  if (name === now) return;
  const root = document.documentElement;
  const box = button.getBoundingClientRect();
  const change = () => { apply(name); dispatchEvent(new CustomEvent('setup', { detail: { button, top: box.top } })); };
  if (!document.startViewTransition || calm()) { change(); return; }
  root.style.setProperty('--x', `${box.left + box.width / 2}px`);
  root.style.setProperty('--y', `${box.top + box.height / 2}px`);
  root.classList.add('switching');
  const move = document.startViewTransition(change);
  move.ready.catch(() => {}); // a fast visitor skips the animation
  move.finished.finally(() => root.classList.remove('switching'));
}
export function useSetup() {
  const [name, setName] = useState('main');
  useEffect(() => { setName(now); listeners.add(setName); return () => listeners.delete(setName); }, []);
  return name;
}
