// The family photo: the cats exactly as they are on the last slide, on one picture to keep.
// It is made here in the browser. Nothing is sent anywhere.
const W = 1200;
const H = 1200;
const INK = '#17203a';
const LOOKS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'display'];

// A picture can't see the style sheet, so every shape takes its own colours along.
function cutOut(svg, box) {
  const copy = svg.cloneNode(true);
  const from = [svg, ...svg.querySelectorAll('*')];
  [copy, ...copy.querySelectorAll('*')].forEach((el, i) => {
    const style = getComputedStyle(from[i]);
    el.setAttribute('style', LOOKS.map((k) => `${k}:${style.getPropertyValue(k)}`).join(';'));
  });
  copy.querySelector('.eyes > g:not(.white)')?.setAttribute('transform', ''); // look at the camera
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('viewBox', box.join(' '));
  copy.setAttribute('width', box[2] * 8);
  copy.setAttribute('height', box[3] * 8);
  return new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = fail;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });
}

export async function familyPhoto({ big, kittens, mug }) {
  const box = [-14, -42, 128, 120]; // the face, and room for a hat on a helmet
  const cats = await Promise.all([big, ...kittens].map((svg) => cutOut(svg, box)));
  await document.fonts.load('400 60px "Bowlby One"');
  const el = document.createElement('canvas');
  el.width = W;
  el.height = H;
  const pen = el.getContext('2d');
  pen.fillStyle = '#fff'; pen.fillRect(0, 0, W, H);
  pen.fillStyle = '#2f55e8'; pen.fillRect(50, 50, W - 100, 900);
  pen.save();
  pen.beginPath(); pen.rect(50, 50, W - 100, 900); pen.clip();
  const put = (image, x, bottom, w) => pen.drawImage(image, x - w / 2, bottom - (w * box[3]) / box[2], w, (w * box[3]) / box[2]);
  put(cats[0], W / 2, 962, 900);
  cats.slice(1).forEach((cat, i) => put(cat, 170 + i * 215, 958 + (i % 2) * 24, 270));
  if (mug) { pen.imageSmoothingEnabled = false; pen.drawImage(mug, 66, 380, 231, 308); }
  pen.restore();
  pen.strokeStyle = INK; pen.lineWidth = 8; pen.strokeRect(50, 50, W - 100, 900); pen.strokeRect(4, 4, W - 8, H - 8);
  pen.fillStyle = INK; pen.textAlign = 'center';
  pen.font = '400 58px "Bowlby One"'; pen.fillText('I found all five cats.', W / 2, 1055);
  pen.font = '400 32px "Source Sans 3", sans-serif'; pen.fillText('beshoyehab.github.io', W / 2, 1120);
  return new Promise((done, fail) => { el.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'); });
}
