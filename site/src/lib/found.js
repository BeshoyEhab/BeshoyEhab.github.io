// The hidden cats somebody has found. The big cat at the end wears what they wore. Kept only in this tab.
const got = new Set();
const listeners = new Set();

export function found(game) {
  got.add(game);
  listeners.forEach((f) => f([...got]));
}
export const has = (game) => got.has(game);
export function onFound(f) {
  listeners.add(f);
  f([...got]);
  return () => listeners.delete(f);
}
