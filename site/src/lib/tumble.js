// Random letters come off the title, bounce off the red button and land. Then the same fall plays
// backwards, which is what dot-man does. Returns a function that puts everything back at once.
const G = 1900; // pixels per second, per second
const STEP = 1 / 60;

function fall(letter, slide, button, delay) {
  const s = slide.getBoundingClientRect();
  const b = button.getBoundingClientRect();
  const l = letter.getBoundingClientRect();
  const R = b.width / 2;
  const r = l.height * 0.32;
  const home = { x: l.left + l.width / 2 - s.left, y: l.top + l.height / 2 - s.top };
  const ball = { x: b.left + R - s.left, y: b.top + R - s.top };
  const floor = Math.min(s.height, b.bottom - s.top + 70) - r;
  // Thrown so that it comes down on the button.
  const t = Math.sqrt((2 * Math.max(40, ball.y - R - home.y + 90)) / G);
  let { x, y } = home;
  let vx = (ball.x + (Math.random() - 0.5) * R * 1.5 - x) / t;
  let vy = -420;
  let angle = 0;
  let spin = (Math.random() - 0.5) * 500;
  const path = Array.from({ length: delay }, () => ({ x: 0, y: 0, angle: 0 }));
  for (let n = 0; n < 150; n++) {
    vy += G * STEP; x += vx * STEP; y += vy * STEP; angle += spin * STEP;
    let hit = false;
    const dx = x - ball.x;
    const dy = y - ball.y;
    const far = Math.hypot(dx, dy);
    const into = far < R + r ? (vx * dx + vy * dy) / far : 0;
    if (into < 0) {
      x = ball.x + (dx / far) * (R + r); y = ball.y + (dy / far) * (R + r);
      vx -= 1.6 * into * (dx / far); vy -= 1.6 * into * (dy / far);
      spin = (Math.random() - 0.5) * 900;
      hit = into < -250;
    }
    if (y > floor) { y = floor; vy = vy > 120 ? -vy * 0.4 : 0; vx *= 0.9; spin *= 0.85; }
    if (x < r || x > s.width - r) { x = Math.min(s.width - r, Math.max(r, x)); vx = -vx * 0.6; }
    path.push({ x: x - home.x, y: y - home.y, angle, hit });
  }
  return path;
}

export function tumble(slide, button, chip) {
  const all = [...slide.querySelectorAll('.ch')];
  const picked = all.map((el) => [Math.random(), el]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(([, el]) => el);
  const paths = picked.map((el, i) => fall(el, slide, button, i * 16));
  const end = Math.max(...paths.map((p) => p.length)) - 1;
  const hold = 40; // frames they stay down
  const back = 3; // times faster on the way home
  let frame = 0;
  let from = 0;
  let last = 0;
  const show = (at) => picked.forEach((el, i) => {
    const p = paths[i][Math.max(0, Math.min(at, paths[i].length - 1))];
    el.style.translate = `${p.x}px ${p.y}px`;
    el.style.rotate = `${p.angle}deg`;
  });
  const stop = () => {
    cancelAnimationFrame(frame);
    chip?.classList.remove('on');
    button.classList.remove('bonk');
    for (const el of picked) { el.style.translate = ''; el.style.rotate = ''; el.classList.remove('off'); }
  };
  const tick = (now) => {
    from ||= now;
    const n = Math.floor((now - from) / (STEP * 1000));
    const rewinding = n > end + hold;
    const at = rewinding ? end - (n - end - hold) * back : Math.min(n, end);
    if (paths.some((p) => p.slice(last + 1, at + 1).some((q) => q.hit))) { button.classList.remove('bonk'); void button.offsetWidth; button.classList.add('bonk'); }
    last = at;
    chip?.classList.toggle('on', n > end);
    show(at);
    if (rewinding && at <= 0) { stop(); return; }
    frame = requestAnimationFrame(tick);
  };
  for (const el of picked) el.classList.add('off');
  frame = requestAnimationFrame(tick);
  return stop;
}
