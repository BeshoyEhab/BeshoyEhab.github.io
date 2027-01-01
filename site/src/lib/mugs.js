// The mug is one sheet of 56 frames, 8 across, drawn by animated-fetch itself. You draw on its front.
import MUG from '../data/mug.json';

export const FRAMES = 56;
export const COLS = 23; // the front of the mug, in squares of 4 pixels
export const ROWS = 20;
const LEFT = 8;
const TOP = 68;
const CELL = 4;
const SCALE = 4; // how much bigger the GIF is
export const COLOURS = [['Eraser', '#d0d0d0'], ['Black', '#17203a'], ['Red', '#e23b2e'], ['Orange', '#ff9a3c'], ['Yellow', '#ffd23a'], ['Green', '#35b86a'], ['Blue', '#2f55e8'], ['Pink', '#ff7ac0'], ['White', '#ffffff']];

let loading = null;
export function sheet() {
  loading ||= new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done({ image, w: image.naturalWidth / 8, h: image.naturalHeight / 7 });
    image.onerror = fail;
    image.src = '/mugs/side-hot-none.png';
  }).catch((e) => { loading = null; throw e; }); // a failed one can be tried again
  return loading;
}

function board(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return [el, el.getContext('2d', { willReadFrequently: true })];
}
export function drawFrame(pen, { image, w, h }, k, paint) {
  pen.clearRect(0, 0, w, h);
  pen.drawImage(image, (k % 8) * w, Math.floor(k / 8) * h, w, h, 0, 0, w, h);
  if (paint) pen.drawImage(paint, 0, 0);
}
// The steam is white and see-through, in four strengths. A GIF has no see-through colours, and a terminal
// drops faint ones, so there the same four are solid and light.
const STEAM = [[71, [150, 156, 164]], [128, [180, 186, 193]], [184, [210, 214, 220]], [235, [238, 240, 243]]];
const SOLID = 245; // anything fainter than this is steam
const rgbOf = (c) => [1, 3, 5].map((n) => parseInt(COLOURS[c][1].slice(n, n + 2), 16));
const shaded = (rgb, shade) => rgb.map((v) => Math.min(255, Math.round((v * shade) / 208)));

// Your squares, with the shade of the mug on them, so they look printed on it. The shades come from
// a file and not from the picture, because Brave and others change the colours a page reads back.
export function paintOf(art, s) {
  const [el, pen] = board(s.w, s.h);
  art.forEach((c, i) => {
    if (!c) return;
    const left = (i % COLS) * CELL;
    const top = Math.floor(i / COLS) * CELL;
    for (let y = top; y < top + CELL; y++) {
      const [from, to] = MUG.rows[y]; // the bottom corners are round
      for (let x = Math.max(left, from); x < left + CELL && x <= to; x++) {
        pen.fillStyle = `rgb(${shaded(rgbOf(c), MUG.shades[x])})`;
        pen.fillRect(LEFT + x, TOP + y, 1, 1);
      }
    }
  });
  return el;
}
// Which square is under the pointer, or -1.
export function squareAt(el, clientX, clientY) {
  const box = el.getBoundingClientRect();
  const x = Math.floor((((clientX - box.left) / box.width) * el.width - LEFT) / CELL);
  const y = Math.floor((((clientY - box.top) / box.height) * el.height - TOP) / CELL);
  return { x, y };
}
export function outline(pen, i) {
  pen.strokeStyle = '#17203a';
  pen.strokeRect(LEFT + (i % COLS) * CELL - 0.5, TOP + Math.floor(i / COLS) * CELL - 0.5, CELL + 1, CELL + 1);
}

// The last drawing a visitor made, for the cat at the end. Kept only in this tab.
let yours = null;
const listeners = new Set();
export function keep(art) { yours = art; listeners.forEach((f) => f(yours)); }
export function onKept(f) { listeners.add(f); f(yours); return () => listeners.delete(f); }

// Makes the GIF here in the browser. Nothing is sent anywhere.
export async function makeGif(art, progress) {
  const [{ GIFEncoder }, s] = await Promise.all([import('gifenc'), sheet()]);
  const { w, h } = s;
  const paint = paintOf(art, s);
  const [, pen] = board(w, h);
  // Every colour that can be on this mug. What is read back snaps to the nearest one.
  const used = [...new Set(art)].filter(Boolean);
  const palette = [[18, 16, 14], ...STEAM.map(([, rgb]) => rgb), ...MUG.colours, ...used.flatMap((c) => [...new Set(MUG.shades)].map((d) => shaded(rgbOf(c), d)))]; // colour 0 is the empty part
  const known = new Map();
  const nearest = (r, g, b) => {
    let best = STEAM.length + 1; // the mug never borrows a colour from the steam
    let least = Infinity;
    for (let n = best; n < palette.length; n++) {
      const far = (palette[n][0] - r) ** 2 + (palette[n][1] - g) ** 2 + (palette[n][2] - b) ** 2;
      if (far < least) { least = far; best = n; }
    }
    return best;
  };
  const small = [];
  for (let k = 0; k < FRAMES; k++) {
    drawFrame(pen, s, k, paint);
    const { data } = pen.getImageData(0, 0, w, h);
    const frame = new Uint8Array(w * h);
    for (let i = 0; i < frame.length; i++) {
      const p = i * 4;
      const alpha = data[p + 3];
      if (alpha < STEAM[0][0] / 2) continue;
      if (alpha < SOLID) { // its colour can't be trusted once it is see-through, its strength can
        frame[i] = 1 + STEAM.reduce((best, [a], n) => (Math.abs(a - alpha) < Math.abs(STEAM[best][0] - alpha) ? n : best), 0);
        continue;
      }
      const colour = (data[p] << 16) | (data[p + 1] << 8) | data[p + 2];
      if (!known.has(colour)) known.set(colour, nearest(data[p], data[p + 1], data[p + 2]));
      frame[i] = known.get(colour);
    }
    small.push(frame);
  }
  const W = w * SCALE;
  const gif = GIFEncoder();
  for (let k = 0; k < FRAMES; k++) {
    const big = new Uint8Array(W * h * SCALE);
    for (let y = 0; y < h; y++) {
      const row = y * SCALE * W;
      for (let x = 0; x < w; x++) big.fill(small[k][y * w + x], row + x * SCALE, row + (x + 1) * SCALE);
      for (let r = 1; r < SCALE; r++) big.copyWithin(row + r * W, row, row + W);
    }
    gif.writeFrame(big, W, h * SCALE, { palette: k ? undefined : palette, delay: 100, repeat: 0, transparent: true, transparentIndex: 0, dispose: 2 });
    progress(Math.round(((k + 1) / FRAMES) * 100));
    await new Promise((r) => setTimeout(r)); // lets the page breathe
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}
