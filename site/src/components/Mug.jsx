import { useEffect, useRef } from 'react';
import { calm } from '../lib/arrive.js';
import { FRAMES, sheet } from '../lib/mugs.js';

// Plays one mug from its sheet of frames. It only moves while its slide is on screen,
// and stands still on the shelf or for people who asked for less motion.
export default function Mug({ mug, label, still = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    let timer = 0;
    let gone = false;
    sheet(mug).then(({ image, w, h }) => {
      const el = canvas.current;
      if (gone || !el) return;
      el.width = w;
      el.height = h;
      const pen = el.getContext('2d');
      const slide = el.closest('.project');
      let k = 0;
      const draw = () => { pen.clearRect(0, 0, w, h); pen.drawImage(image, (k % 8) * w, Math.floor(k / 8) * h, w, h, 0, 0, w, h); };
      draw();
      if (!still && !calm()) timer = setInterval(() => { if ('here' in slide.dataset) { k = (k + 1) % FRAMES; draw(); } }, 100);
    }).catch(() => {});
    return () => { gone = true; clearInterval(timer); };
  }, [mug.view, mug.steam, mug.logo, still]);
  return <canvas ref={canvas} width="132" height="176" role="img" aria-label={label} data-mug={`${mug.view} ${mug.steam} ${mug.logo}`} />;
}
