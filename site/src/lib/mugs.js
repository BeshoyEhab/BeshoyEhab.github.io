// Every mug is one sheet of 56 frames, 8 across, drawn by animated-fetch itself.
export const FRAMES = 56;
const cache = new Map();

export function sheet({ view, steam, logo }) {
  const file = `/mugs/${view}-${steam === 'true' ? 'hot' : 'cold'}-${logo}.png`;
  if (!cache.has(file)) {
    const loading = new Promise((done, fail) => {
      const image = new Image();
      image.onload = () => done({ image, w: image.naturalWidth / 8, h: image.naturalHeight / 7 });
      image.onerror = fail;
      image.src = file;
    });
    loading.catch(() => cache.delete(file)); // a failed one can be tried again
    cache.set(file, loading);
  }
  return cache.get(file);
}

const DARK = [18, 16, 14];

// Makes the GIF here in the browser, at any whole-number size.
export async function makeGif(mug, scale, dark, progress) {
  const [{ GIFEncoder }, { image, w, h }] = await Promise.all([import('gifenc'), sheet(mug)]);
  const board = document.createElement('canvas');
  board.width = w;
  board.height = h;
  const pen = board.getContext('2d', { willReadFrequently: true });
  const palette = [DARK]; // colour 0 is the empty part
  const known = new Map();
  const small = [];
  for (let k = 0; k < FRAMES; k++) {
    pen.clearRect(0, 0, w, h);
    pen.drawImage(image, (k % 8) * w, Math.floor(k / 8) * h, w, h, 0, 0, w, h);
    const { data } = pen.getImageData(0, 0, w, h);
    const frame = new Uint8Array(w * h);
    for (let i = 0; i < frame.length; i++) {
      const p = i * 4;
      if (data[p + 3] < 128) continue;
      const colour = (data[p] << 16) | (data[p + 1] << 8) | data[p + 2];
      if (!known.has(colour)) { known.set(colour, palette.length); palette.push([data[p], data[p + 1], data[p + 2]]); }
      frame[i] = known.get(colour);
    }
    small.push(frame);
  }
  const W = w * scale;
  const H = h * scale;
  const gif = GIFEncoder();
  for (let k = 0; k < FRAMES; k++) {
    const big = new Uint8Array(W * H);
    for (let y = 0; y < h; y++) {
      const row = y * scale * W;
      for (let x = 0; x < w; x++) big.fill(small[k][y * w + x], row + x * scale, row + (x + 1) * scale);
      for (let r = 1; r < scale; r++) big.copyWithin(row + r * W, row, row + W);
    }
    gif.writeFrame(big, W, H, { palette: k ? undefined : palette, delay: 100, repeat: 0, transparent: !dark, transparentIndex: 0, dispose: dark ? 1 : 2 });
    progress(Math.round(((k + 1) / FRAMES) * 100));
    await new Promise((r) => setTimeout(r)); // lets the page breathe
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: 'image/gif' });
}
