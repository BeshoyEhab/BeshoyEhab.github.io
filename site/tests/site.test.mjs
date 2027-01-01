// Plays the whole site like a visitor. Build it first, then:  SIZE=phone node --test tests/site.test.mjs
// The sizes are desk, laptop, small, big, phone and calm (less motion). Without SIZE it is desk.
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { open, serve, wait } from './browser.mjs';

const SIZE = process.env.SIZE || 'desk';
const phone = SIZE === 'phone';
const skip = phone && 'phones scroll freely';
let site;
let page;
before(async () => { site = await serve(); page = await open(SIZE); });
after(async () => { await page?.close(); site?.close(); });
beforeEach(() => page.go(`${site.url}/`));
afterEach(async (t) => {
  if (!t.passed) await page.picture(t.name.replace(/\W+/g, '-'));
  assert.deepEqual(page.errors, [], 'errors on the page');
});

const slideNow = () => page.run(() => {
  const el = document.elementFromPoint(12, 6).closest('.first, .project, .about, .contact');
  return el.id || el.classList[0];
});
const CATS = [
  ['bookshop', '.cards', '.lurker', 'glasses'], ['dotman', '.mount', '.tailtip', 'hat'], ['quantum', '.moon', '.glint', 'helmet'],
  ['ecg', '#ecg .screen', '.paw', 'mirror'], ['fetch', '.cup', 'button.lurker', 'cap'],
];
// Every cat has its own puzzle. These solve them the way a visitor would.
const SOLVE = {
  async bookshop() {
    await page.run(() => { for (const c of 'cat') [...document.querySelectorAll('#bookshop .letter')].find((l) => l.textContent.toLowerCase() === c).click(); });
  },
  async dotman() {
    for (let i = 0; i < 5; i++) { await page.run(() => document.querySelector('.boom').click()); await wait(60); }
    await page.until('everything is fixed by hand', () => { const all = [...document.querySelectorAll('.bug[aria-pressed=true]')]; all.at(-1)?.click(); return !all.length; });
  },
  async quantum() {
    for (let round = 0; round < 3; round++) {
      await page.until('the eyes are back', () => document.querySelector('.den.dark.ears .glint'));
      await page.run(() => { const n = Number(getComputedStyle(document.querySelector('.glint svg')).animationName.split('-')[1]); for (let i = 0; i < n; i++) document.querySelector('#quantum .moon').click(); });
      await wait(1000);
    }
  },
  async ecg() {
    // Watches the paw, and learns its song: four beats, then a long rest.
    const song = await page.run(() => new Promise((done) => {
      const paw = document.querySelector('.paw');
      let beats = []; let since = 0; let rest = performance.now();
      const seen = new MutationObserver(() => {
        const now = performance.now();
        const dip = paw.classList.contains('dip');
        if (dip && !since) { if (now - rest > 1300) { if (beats.length === 4) { seen.disconnect(); done(beats); return; } beats = []; } since = now; } else if (!dip && since) { beats.push(now - since > 450); since = 0; rest = now; }
      });
      seen.observe(paw, { attributes: true });
    }));
    for (const long of [...song.map((l) => !l), ...song]) { // all wrong first, then right again straight away
      await page.run(() => document.querySelector('.paw').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      await wait(long ? 550 : 60);
      await page.run(() => document.querySelector('.paw').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
      await wait(120);
    }
  },
  async fetch() {
    await page.run(() => document.querySelector('.cup button.lurker').click());
    const wish = await page.until('its order', () => { const w = document.querySelector('.wish'); return w && w.getAttribute('aria-label').split(', '); });
    for (const colour of wish) {
      await page.run((c) => { document.querySelector(`.paint[aria-label="${c}"]`).click(); document.querySelector('.easel').scrollIntoView({ block: 'nearest', behavior: 'instant' }); }, colour);
      const [x, y] = await page.run(() => { const r = document.querySelector('.easel').getBoundingClientRect(); return [r.left + r.width * 0.4, r.top + r.height * 0.7]; });
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      await wait(150);
    }
  },
};
async function catchCat([slide, area]) {
  if (slide !== 'bookshop') await page.slide(slide);
  await page.until(`the ${slide} cat hides`, (a) => document.querySelector(`${a} .ears`), [area]);
  await SOLVE[slide]();
  await page.until(`the ${slide} cat comes out`, (a) => document.querySelector(`${a} .out`), [area], 3000);
}

test('nothing is wider than the screen, and every slide fits', async () => {
  const { over, tall } = await page.run(() => ({
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tall: [...document.querySelectorAll('.project, .about, .contact')].filter((s) => s.offsetHeight > innerHeight).map((s) => s.id || s.className),
  }));
  assert.ok(over <= 0, `${over}px too wide`);
  if (!phone) assert.deepEqual(tall, []);
});

test('one notch of the wheel is one slide, and so is a quick spin', { skip }, async () => {
  assert.equal(await slideNow(), 'first');
  await page.wheel(100);
  assert.equal(await slideNow(), 'dotman');
  await page.wheel(-100);
  assert.equal(await slideNow(), 'first');
  await page.wheel(120, 4);
  assert.equal(await slideNow(), 'dotman');
  await page.wheel(-120, 4);
  assert.equal(await slideNow(), 'first');
  await page.wheel(120, 4, undefined, 100); // a slower spin
  assert.equal(await slideNow(), 'dotman');
  await page.wheel(-120, 4, undefined, 100);
  assert.equal(await slideNow(), 'first');
});

test('End and Home go to the last and the first slide', { skip }, async () => {
  await page.key('End');
  await page.until('the last slide', () => document.elementFromPoint(12, 6).closest('.contact'));
  await wait(900); // let it arrive
  await page.key('Home');
  await page.until('the first slide', () => document.elementFromPoint(12, 6).closest('.first'));
});

test('every link on the site leads somewhere', async () => {
  const links = await page.run(() => [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')))]);
  for (const link of links) {
    if (link.startsWith('#')) assert.ok(await page.run((id) => !!document.getElementById(id), link.slice(1)), link);
    else if (link.startsWith('/')) assert.equal((await fetch(site.url + link)).status, 200, link);
    else assert.match(link, /^(https:|mailto:|tel:)/);
  }
});

test('links that leave the page open a new tab, and the others stay', async () => {
  const wrong = await page.run(() => [...document.querySelectorAll('a[href]')].filter((a) => (/^https?:|\.pdf$/.test(a.getAttribute('href'))) !== (a.target === '_blank')).map((a) => a.outerHTML));
  assert.deepEqual(wrong, []);
});

test('a page that does not exist says so', async () => {
  assert.equal((await fetch(`${site.url}/nope`)).status, 404);
  await page.go(`${site.url}/nope`);
  assert.equal(await page.text('h1'), "I don't know this page.");
  page.errors.length = 0; // the 404 itself
});

test('How it works opens and closes', async () => {
  for (const id of ['dotman', 'quantum', 'ecg', 'fetch']) {
    await page.slide(id);
    await page.press(`#${id}`, 'How it works');
    await page.until(`the ${id} panel`, (x) => document.querySelector('dialog[open]')?.classList.contains(x), [id]);
    await page.key('Escape');
    await page.until('it closes', () => !document.querySelector('dialog[open]'));
  }
});

test('the 30 second card keeps its word', async () => {
  await page.run(() => { const real = setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms === 30000 ? 800 : ms, ...a); });
  await page.press('.intro', 'In 30 seconds');
  await page.until('the card', () => document.querySelector('#how-quick[open]'));
  const { cut, wide } = await page.run(() => { const d = document.getElementById('how-quick'); return { cut: d.scrollHeight - d.clientHeight, wide: d.scrollWidth - d.clientWidth }; });
  assert.ok(cut <= 0, `${cut}px of the card is hidden`);
  assert.ok(wide <= 0, 'the card scrolls sideways');
  await page.picture('quick');
  await page.until('time is up', () => /^That was 30 seconds/.test(document.querySelector('.late').textContent));
  await page.press('#how-quick', 'Close');
  await page.until('it closes', () => !document.querySelector('dialog[open]'));
});

test('the page stays still behind an open panel', { skip }, async () => {
  await page.press('.first', 'See the test');
  await page.until('a panel long enough to scroll', () => { const d = document.querySelector('dialog[open]'); return d && d.scrollHeight > d.clientHeight; });
  await page.wheel(100, 4, 8); // beside the panel
  assert.equal(await page.run(() => scrollY), 0);
  await page.wheel(100, 4); // on it
  assert.ok(await page.run(() => document.querySelector('dialog[open]').scrollTop > 0), 'the panel does not scroll');
  assert.equal(await page.run(() => scrollY), 0);
});

test('the bookshop game can be played to the end', async () => {
  for (let i = 0; i < 4; i++) {
    await page.until('cards to pick', () => { const c = document.querySelector('#bookshop .game:not(.open) .card'); c?.click(); return c; });
    await page.until('the answer, and a way on', () => { const b = document.querySelector('#bookshop .open .btn.main'); b?.click(); return b; });
    await page.until('the next customer', () => !document.querySelector('#bookshop .open'));
  }
  await page.until('a result', () => /\d to \d/.test(document.querySelector('.result, #bookshop h2').textContent));
});

test('the red button breaks the site, and one press fixes it', async () => {
  await page.slide('dotman');
  for (let i = 0; i < 5; i++) { await page.run(() => document.querySelector('.boom').click()); await wait(300); }
  assert.ok(await page.run(() => document.documentElement.dataset.wreck));
  await wait(600); // the newest bug pops in big
  const cut = await page.run(() => [...document.querySelectorAll('.history button')].filter((b) => { const r = b.getBoundingClientRect(); const row = b.closest('ol')?.getBoundingClientRect(); return r.left < (row?.left ?? 0) - 1 || r.right > (row?.right ?? innerWidth) + 1 || r.bottom > innerHeight; }).map((b) => b.textContent));
  await page.picture('saves');
  assert.deepEqual(cut, [], 'these saves are cut off');
  await wait(1500);
  await page.press('.history', 'Fix everything');
  await page.until('the site is whole again', () => !document.documentElement.dataset.wreck && document.querySelector('.dont .command'));
  await page.until('the bar closes by itself, and leaves a notch', () => !document.querySelector('.history') && document.querySelector('.notch'));
});

test('bugs on one branch depend on each other, and branches do not', async () => {
  await page.slide('dotman');
  await page.run(() => document.querySelector('.boom').click());
  await page.press('.history', 'Fix everything');
  await page.until('the notch', () => document.querySelector('.notch'));
  await page.run(() => document.querySelector('.notch').click());
  const wreck = () => page.run(() => (document.documentElement.dataset.wreck || '').split(' ').filter(Boolean).sort());
  const bug = (name) => page.run((n) => document.querySelector(`.bug[aria-label="${n}"]`).click(), name);
  await page.until('the drawer', () => document.querySelectorAll('.drawer .bug').length === 27);
  const off = await page.run(() => [...document.querySelectorAll('.drawer button')].filter((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }).map((b) => b.title));
  assert.deepEqual(off, [], 'off the screen');
  await page.picture('drawer');
  await bug('Wide mug'); // brings the one before it
  assert.deepEqual(await wreck(), ['mug', 'stretch']);
  await bug('New paint');
  assert.deepEqual(await page.run(() => document.documentElement.dataset.wreck.split(' ').length), 3);
  await bug('Upside down mug'); // takes the one after it, and leaves the paint alone
  assert.deepEqual(await wreck(), ['paint']);
  await bug('Flat Earth');
  assert.deepEqual(await wreck(), ['flat', 'paint', 'spin', 'swap']);
  await page.run(() => document.querySelector('.lane.quantum .place').click()); // where it lives fixes the whole branch
  assert.deepEqual(await wreck(), ['paint']);
  await page.key('Escape');
  await page.until('all fixed', () => !document.documentElement.dataset.wreck && !document.querySelector('.history'));
});

test('the cats on the Moon and under the heartbeats stay hidden while you solve them', async () => {
  await page.slide('quantum');
  await page.until('the eyes', () => document.querySelector('.den.dark.ears .glint'));
  const moon = () => page.run(() => ({ hidden: !!document.querySelector('.den.dark.ears'), dots: document.querySelectorAll('.knocks i').length }));
  for (let n = 1; n <= 5; n++) { await page.run(() => document.querySelector('#quantum .moon').click()); await wait(80); assert.deepEqual(await moon(), { hidden: true, dots: n }); }
  await page.picture('knocks');
  await page.until('five is never right', () => document.querySelector('.knocks.no'));
  assert.equal((await moon()).hidden, true);
  await page.until('the dots go away', () => !document.querySelector('.knocks'));
  await page.slide('ecg');
  await page.until('the paw', () => document.querySelector('.under.ears .paw'));
  for (let n = 1; n <= 4; n++) {
    for (const type of ['pointerdown', 'pointerup']) await page.run((t) => document.querySelector('.paw').dispatchEvent(new PointerEvent(t, { bubbles: true })), type);
    await wait(120);
    assert.deepEqual(await page.run(() => ({ hidden: !!document.querySelector('.under.ears'), marks: document.querySelectorAll('.beats i:not(.its)').length })), { hidden: true, marks: n });
  }
  assert.ok(await page.run(() => { const r = document.querySelector('.beats i').getBoundingClientRect(); const b = document.querySelector('.under .squeak').getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }), 'your marks are not in the bubble');
  await page.picture('paw');
});

test('fixing one bug leaves the other bugs alone', async () => {
  await page.slide('dotman');
  for (let i = 0; i < 6; i++) { await page.run(() => document.querySelector('.boom').click()); await wait(60); }
  await wait(700);
  const popped = await page.run(async () => {
    const seen = [];
    document.addEventListener('animationstart', (e) => { if (e.animationName === 'fresh') seen.push(e.target.title); });
    const on = document.documentElement.dataset.wreck.split(' ');
    const last = document.querySelector('.bug.fresh') || [...document.querySelectorAll('.bug[aria-pressed=true]')].at(-1);
    last.click();
    await new Promise((r) => setTimeout(r, 300));
    const left = document.documentElement.dataset.wreck.split(' ');
    return { seen, classes: document.querySelectorAll('.bug.fresh').length, kept: left.every((b) => on.includes(b)), fewer: left.length < on.length };
  });
  assert.deepEqual(popped, { seen: [], classes: 0, kept: true, fewer: true });
  await page.press('.history', 'Fix everything');
  await page.until('everything is fixed', () => !document.documentElement.dataset.wreck && !document.querySelector('.history'));
});

test('a broken page never gets wider than the screen', async () => {
  const width = await page.run(() => innerWidth);
  await page.slide('dotman');
  await page.run(() => { window.widest = 0; const look = () => { window.widest = Math.max(window.widest, innerWidth); requestAnimationFrame(look); }; look(); });
  for (let round = 0; round < 3; round++) {
    await page.until('everything is broken', () => { const b = document.querySelector('.boom'); b.click(); return b.textContent === 'Ouch'; });
    await wait(1800);
    const on = await page.run(() => { const b = document.querySelector('.boom'); if (innerWidth < 1000) b.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.boom, .history') ? '' : 'something'; });
    assert.equal(on, '', 'something lies on the red button');
    await page.press('.history', 'Fix everything');
    await page.until('fixed', () => !document.documentElement.dataset.wreck && !document.querySelector('.history'));
  }
  await page.run(() => document.querySelector('.notch').click());
  await page.until('the drawer', () => document.querySelector('.drawer'));
  for (const bug of ['More cats', 'Giant cat', 'Wide words', 'Jelly buttons', 'Gravity', 'Squeezed heartbeats', 'Iced coffee', 'Experience in reverse']) { await page.run((n) => document.querySelector(`.bug[aria-label="${n}"]`).click(), bug); await wait(300); }
  await page.key('Escape');
  await wait(3600);
  assert.equal(await page.run(() => window.widest), width);
});

test('the button breaks something else every time', async () => {
  const rounds = new Set();
  for (let i = 0; i < 4; i++) {
    await page.go(`${site.url}/`);
    await page.slide('dotman');
    await page.until('everything is broken', () => { const b = document.querySelector('.boom'); b.click(); return b.textContent === 'Ouch'; });
    const order = await page.run(() => document.documentElement.dataset.wreck);
    assert.match(order, / flip$/, 'upside down comes last');
    assert.match(order, /gravity/);
    rounds.add(order);
  }
  assert.ok(rounds.size > 1, 'four times the same');
});

test('every setup fits, and main comes back as it was', async () => {
  const order = () => page.run(() => [...document.querySelectorAll('main > *')].map((s) => s.id || s.className));
  const before = await order();
  for (const name of ['work', 'home', 'gaming', 'study', 'server', 'main']) {
    await page.slide('dotman');
    await page.run((n) => document.querySelector(`#dotman .window.${n}`).click(), name);
    await page.until(name, (n) => (document.documentElement.dataset.setup || 'main') === n && !document.documentElement.classList.contains('switching'), [name]);
    await wait(300);
    assert.ok(await page.run(() => { const r = document.querySelector('#dotman').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), `${name} lost the slide you were on`);
    const { over, tall } = await page.run(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, tall: [...document.querySelectorAll('.project, .about, .contact')].filter((s) => s.offsetHeight > innerHeight).map((s) => `${s.id || s.className} ${s.offsetHeight}`) }));
    assert.ok(over <= 0, `${name} is ${over}px too wide`);
    if (!phone) assert.deepEqual(tall, [], name);
    for (const id of process.env.SHOTS ? ['dotman', 'first', 'quantum', 'ecg', 'fetch'] : []) { if (id === 'first') await page.run(() => scrollTo({ top: 0, behavior: 'instant' })); else await page.slide(id); await wait(400); await page.picture(`${name}-${id}`); }
    if (name === 'work') { assert.equal((await order())[1], 'about'); if (!phone) assert.ok(await page.run(() => !document.querySelector('#quantum .which').offsetParent)); }
  }
  assert.deepEqual(await order(), before);
});

test('the die picks a project', async () => {
  await page.run(() => document.getElementById('dice').click());
  await page.until('one project', () => document.activeElement?.matches('.tile.picked'));
});

test('the cat is only safe on the Moon if you follow the notes', async () => {
  await page.slide('quantum');
  const send = async () => { await page.run(() => { Math.random = () => 0.9; }); await page.press('#quantum', 'Teleport it'); await page.until('the box lands', () => [...document.querySelectorAll('#quantum button')].some((b) => b.textContent === 'Get the notes')); };
  await send();
  await page.press('#quantum', 'Just open it');
  await page.until('a poor cat', () => document.querySelector('.moon strong').textContent === 'My poor cat');
  await page.press('#quantum', 'Try again');
  await send();
  await page.press('#quantum', 'Get the notes');
  await page.until('two big notes', () => document.querySelectorAll('.sticky').length === 2);
  await wait(700);
  const notes = await page.run(() => ({ said: [...document.querySelectorAll('.sticky strong')].map((n) => n.textContent), done: document.querySelectorAll('.sticky .ticked').length, small: Math.min(...[...document.querySelectorAll('.sticky')].map((n) => n.offsetHeight)), tall: document.getElementById('quantum').offsetHeight - innerHeight }));
  assert.deepEqual(notes.said, ['Turn it over', 'Mirror it']);
  assert.equal(notes.done, 0);
  assert.ok(notes.small >= 110, `a note is only ${notes.small}px tall`);
  if (!phone) assert.ok(notes.tall <= 0, `with the notes the slide is ${notes.tall}px too tall`);
  for (const word of ['Turn it over', 'Mirror it']) {
    await page.until(word, (w) => { const b = [...document.querySelectorAll('#quantum button')].find((x) => x.textContent === w); b?.click(); return b; }, [word]);
  }
  await page.until('both notes are done', () => document.querySelectorAll('.sticky .ticked').length === 2);
  await page.press('#quantum', 'Open the box');
  await page.until('a safe cat', () => document.querySelector('.moon strong').textContent === 'My cat');
});

test('the heartbeat race ends, and nobody wins by doing nothing', async () => {
  await page.slide('ecg');
  await page.press('#ecg', 'Start the race');
  await page.until('no cat during the race', () => !document.querySelector('.under'));
  await page.until('the race is over', () => /^It wins, 4 to 0/.test(document.querySelector('#ecg h2').textContent), [], 40000);
});

test('the mug keeps your drawing, and gives it to you as a GIF', async () => {
  await page.slide('fetch');
  await page.press('#fetch', "I can't draw");
  await page.press('#fetch', 'Download the GIF');
  const gif = await page.until('a file', () => window.saved[0] && { name: window.saved[0].name, type: window.saved[0].type, size: window.saved[0].size }, [], 40000);
  assert.equal(gif.name, 'my-mug.gif');
  assert.equal(gif.type, 'image/gif');
  assert.ok(gif.size > 20000, `only ${gif.size} bytes`);
  // The steam on the page is white and lets the background through.
  const steam = await page.run(() => { const c = document.querySelector('.easel'); const d = c.getContext('2d').getImageData(0, 0, c.width, 60).data; const seen = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) seen.push([d[i], d[i + 3]]); return { n: seen.length, dark: seen.filter(([v]) => v < 240).length, solid: seen.filter(([, a]) => a > 240).length }; });
  assert.ok(steam.n > 50 && !steam.dark && !steam.solid, JSON.stringify(steam));
  await page.end();
  assert.ok(await page.run(() => !!document.querySelector('.gift')));
});

test('all five cats can be caught, and then they pose for a photo', async () => {
  for (const cat of CATS) {
    assert.ok(!(await page.run(() => !!document.querySelector('.family'))), 'the family came too early');
    await catchCat(cat);
  }
  await page.end();
  const worn = await page.run((all) => all.filter((c) => document.querySelector(`.pet .${c}`)), CATS.map((c) => c[3]));
  assert.deepEqual(worn, CATS.map((c) => c[3]));
  assert.equal(await page.run(() => document.querySelectorAll('.kitten').length), 5);
  await wait(1200);
  const { hidden, tall } = await page.run(() => {
    const family = document.querySelector('.family').getBoundingClientRect();
    const words = [...document.querySelectorAll('.contact .btn, .mail')].map((b) => b.getBoundingClientRect());
    return { hidden: words.some((b) => b.bottom > family.top && b.top < family.bottom && b.right > family.left && b.left < family.right), tall: document.querySelector('.contact').offsetHeight - innerHeight };
  });
  assert.ok(!hidden, 'the family stands in front of a button');
  if (!phone) assert.ok(tall <= 0, `the last slide is ${tall}px too tall`);
  await page.picture('family');
  const longest = await page.run(() => { const b = document.querySelector('.bigcat .row > .btn'); b.textContent = 'Race my classifier'; const over = document.querySelector('.contact').offsetHeight - innerHeight; b.textContent = 'Say cheese'; return over; });
  if (!phone) assert.ok(longest <= 0, `with the longest button the last slide is ${longest}px too tall`);
  await page.press('.bigcat', 'Say cheese');
  const photo = await page.until('the photo', () => window.saved[0] && { name: window.saved[0].name, size: window.saved[0].size });
  assert.equal(photo.name, 'family-photo.png');
  // The big cat is really in it: there is yellow under its left eye.
  const colour = await page.run(async () => { const b = await createImageBitmap(window.saved[0].blob); const c = new OffscreenCanvas(b.width, b.height).getContext('2d'); c.drawImage(b, 0, 0); return [...c.getImageData(405, 800, 1, 1).data]; });
  assert.ok(colour[0] > 200 && colour[1] > 150 && colour[2] < 140, `the big cat is missing, found ${colour}`);
  if (process.env.SHOTS) {
    const { writeFileSync } = await import('node:fs');
    const data = await page.run(() => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(window.saved[0].blob); }));
    writeFileSync(`${process.env.SHOTS}/${SIZE}-photo.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
});

test('the costumes start empty, and every one gives its own clue', async () => {
  await page.end();
  assert.equal(await page.run(() => [...document.querySelectorAll('.costume')].map((b) => b.textContent).join('')), '?????');
  const clues = await page.run(async () => { const all = []; for (const b of document.querySelectorAll('.costume')) { b.click(); await new Promise((r) => setTimeout(r, 60)); all.push(document.querySelector('.bigcat .bubble').textContent); } return all; });
  assert.equal(new Set(clues).size, 5, clues.join(' / '));
  const { tall, cut } = await page.run(() => ({ tall: document.querySelector('.contact').offsetHeight - innerHeight, cut: [...document.querySelectorAll('.costume')].some((b) => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth; }) }));
  assert.ok(!cut, 'a costume is off the screen');
  if (!phone) assert.ok(tall <= 0, `the last slide is ${tall}px too tall`);
  await page.picture('costumes');
});

test('a hidden cat gives two hints, then the answer, and is silent in between and after', async () => {
  await page.until('the cat hides', () => document.querySelector('.cards .ears'));
  const said = await page.run(async () => {
    const all = [];
    for (let i = 0; i < 16; i++) { document.querySelector('.cards .lurker').click(); await new Promise((r) => setTimeout(r, 40)); all.push(document.querySelector('.cards .squeak').textContent); }
    return all;
  });
  assert.deepEqual(said.map((t, i) => (t ? i + 1 : 0)).filter(Boolean), [1, 5, 11], said.join(' / '));
  assert.match(said[10], /C, A, T/);
});

test('pressing the dead button 100 times gets you nothing', async () => {
  await page.slide('dotman');
  const press = (n) => page.run((times) => { for (let i = 0; i < times; i++) document.querySelector('.boom').click(); }, n);
  for (let i = 0; i < 20 && (await page.text('.boom')) !== 'Ouch'; i++) { await press(1); await wait(80); }
  assert.equal(await page.text('.boom'), 'Ouch');
  for (let i = 0; i < 99; i++) { await press(1); await wait(15); }
  assert.equal(await page.text('#dotman .play h2'), '99.');
  await press(1);
  await page.until('it wonders why', () => /^100 presses/.test(document.querySelector('#dotman .play h2').textContent));
  await page.run(() => document.querySelector('.history .btn.main').click());
  await page.until('everything is fixed', () => !document.documentElement.dataset.wreck);
});

test('holding the big cat for a minute gets you nothing either', async () => {
  await page.end();
  await page.run(() => { const real = performance.now.bind(performance); window.skip = 0; performance.now = () => real() + window.skip; document.querySelector('.pet').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  const says = (text) => page.until(text, (t) => document.querySelector('.bigcat .bubble').textContent.includes(t), [text]);
  for (const [at, text] of [[4, 'Purr.'], [31, 'let go'], [61, 'One whole minute']]) { await page.run((s) => { window.skip = s * 1000; }, at); await says(text); }
  await page.picture('minute');
  await page.run(() => { const pet = document.querySelector('.pet'); pet.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); pet.click(); });
  await says('held me for a whole minute');
  await page.run(() => document.querySelector('.pet').click()); // a short press is a poke again
  await page.until('it says something else', () => !document.querySelector('.bigcat .bubble').textContent.includes('minute'));
});

test('the big cat gets angry when you poke it too much', async () => {
  await page.end();
  await page.run(() => { for (let i = 0; i < 9; i++) document.querySelector('.pet').click(); });
  await page.until('it is cross', () => document.querySelector('.bigcat .bubble').textContent === 'Stop it.');
  await page.run(() => { for (let i = 0; i < 6; i++) document.querySelector('.pet').click(); });
  await page.until('it turns its back', () => document.querySelector('.bigcat .tail'));
});

test('the big cat lives in Cairo', async () => {
  const says = () => page.text('.bigcat .bubble');
  await page.go(`${site.url}/`, '2027-01-13T01:10:00Z'); // 3:10 at night there
  await page.end();
  await page.until('it sleeps', () => document.querySelector('.pet .asleep'));
  assert.equal(await says(), "It's 3 AM in Cairo. Shh.");
  await page.picture('asleep');
  await page.run(() => document.querySelector('.pet').click());
  await page.until('it wakes up', () => !document.querySelector('.pet .asleep'));
  assert.match(await says(), /It's 3 AM here/);
  await page.go(`${site.url}/`, '2027-01-13T06:00:00Z');
  await page.end();
  assert.match(await says(), /^Good morning from Cairo\. I need a coffee/);
  await page.press('.bigcat', 'Draw on it');
  await page.until('the mug', () => Math.abs(document.getElementById('fetch').getBoundingClientRect().top) < 40);
  await page.go(`${site.url}/`, '2027-01-15T18:00:00Z'); // a Friday evening
  await page.end();
  assert.match(await says(), /^It's the weekend in Cairo\./);
  await page.picture('evening');
});

test('no costume covers the sleeping letters', async () => {
  await page.go(`${site.url}/`, '2027-01-13T01:10:00Z');
  for (const cat of [CATS[2], CATS[1], CATS[0], CATS[3], CATS[4]]) {
    if (cat[0] === 'bookshop') { await page.run(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(900); }
    await catchCat(cat);
  }
  await page.end();
  await page.until('it sleeps in all five', () => document.querySelector('.pet .asleep') && document.querySelectorAll('.pet :is(.hat, .mirror, .glasses, .helmet, .cap)').length === 5);
  assert.ok(await page.run(() => document.querySelector('.pet .asleep').lastElementChild.matches('.zzz')), 'something is drawn over the letters');
  await page.run(() => document.querySelectorAll('.zzz path').forEach((p) => { p.style.animation = 'none'; }));
  assert.ok(await page.run(() => [...document.querySelectorAll('.zzz path')].every((p) => { const b = p.getBoundingClientRect(); return b.left > 0 && b.right < document.documentElement.clientWidth; })), 'a letter is off the screen');
  await page.picture('asleep-dressed');
});
