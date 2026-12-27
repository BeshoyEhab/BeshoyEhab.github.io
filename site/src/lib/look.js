import { useEffect, useState } from 'react';

// Where a cat's eyes point: at the pointer, wherever it was last seen on the page.
// With no pointer to follow they rest on whatever rest() gives, or look straight ahead.
export function useLook(face, rest) {
  const [look, setLook] = useState([0, 0]);
  useEffect(() => {
    let at = null;
    let frame = 0;
    const aim = () => {
      frame = 0;
      const b = face.current?.getBoundingClientRect();
      if (!b || b.top > innerHeight) return;
      const to = at || rest?.();
      if (!to) return;
      const x = to[0] - (b.left + b.width / 2);
      const y = to[1] - (b.top + b.height / 2);
      const far = Math.hypot(x, y) || 1;
      const by = Math.min(1, far / 200) * 4;
      setLook([(x / far) * by, (y / far) * by]);
    };
    const soon = () => { frame ||= requestAnimationFrame(aim); };
    const see = (e) => { at = [e.clientX, e.clientY]; soon(); };
    // The page moves under a still mouse, so scrolling has to look again too.
    const seen = ['pointermove', 'pointerdown', 'pointerover', 'wheel'];
    seen.forEach((t) => addEventListener(t, see, { passive: true }));
    ['scroll', 'resize'].forEach((t) => addEventListener(t, soon, { passive: true }));
    aim();
    return () => {
      cancelAnimationFrame(frame);
      seen.forEach((t) => removeEventListener(t, see));
      ['scroll', 'resize'].forEach((t) => removeEventListener(t, soon));
    };
  }, []);
  return look;
}
