import { useEffect } from 'react';

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Calls start() once, when the slide this element sits on has arrived.
// Nothing plays by itself for people who asked for less motion.
export function useArrive(ref, start) {
  useEffect(() => {
    if (calm()) return undefined;
    const slide = ref.current.closest('.project');
    if ('here' in slide.dataset) { start(); return undefined; }
    slide.addEventListener('arrive', start, { once: true });
    return () => slide.removeEventListener('arrive', start);
  }, []);
}
