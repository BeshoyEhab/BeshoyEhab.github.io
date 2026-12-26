// What the visitor has finished, for the cat at the end. Kept only in this tab, until it closes or reloads.
const done = {};
const listeners = new Set();

export function finished(game, what) {
  delete done[game]; // so the latest one comes last
  done[game] = what;
  listeners.forEach((f) => f({ ...done }));
}
export function onFinished(f) {
  listeners.add(f);
  f({ ...done });
  return () => listeners.delete(f);
}
