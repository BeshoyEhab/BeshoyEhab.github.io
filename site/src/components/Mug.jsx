import { useEffect, useRef } from 'react';
import { calm } from '../lib/arrive.js';
import { FRAMES, drawFrame, outline, paintOf, sheet } from '../lib/mugs.js';

// Plays the mug with a drawing on it. It only moves while its slide is on screen,
// and stands still for people who asked for less motion.
export default function Mug({ art, cursor = -1, still = false, ...rest }) {
  const canvas = useRef(null);
  const now = useRef({ k: 0, s: null, paint: null, cursor });
  const draw = () => {
    const { k, s, paint, cursor: c } = now.current;
    const pen = canvas.current?.getContext('2d');
    if (!s || !pen) return;
    drawFrame(pen, s, k, paint);
    if (c >= 0) outline(pen, c);
  };
  useEffect(() => {
    let timer = 0;
    let gone = false;
    sheet().then((s) => {
      if (gone) return;
      now.current.s = s;
      now.current.paint = paintOf(art, s);
      draw();
      const slide = canvas.current.closest('.project');
      if (!still && !calm()) timer = setInterval(() => { if ('here' in slide.dataset) { now.current.k = (now.current.k + 1) % FRAMES; draw(); } }, 100);
    }).catch(() => {});
    return () => { gone = true; clearInterval(timer); };
  }, [still]);
  useEffect(() => {
    now.current.cursor = cursor;
    if (now.current.s) { now.current.paint = paintOf(art, now.current.s); draw(); }
  }, [art, cursor]);
  return <canvas ref={canvas} width="132" height="176" {...rest} />;
}
