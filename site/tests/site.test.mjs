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
// It gets away twice, and the third time you have it.
async function catchCat([slide, area, tip]) {
  if (slide !== 'bookshop') await page.slide(slide);
  for (const says of ['Too slow.', 'Nope.', '']) {
    await page.until(`the ${slide} cat shows itself`, (a, t) => {
      const cat = document.querySelector(`${a} ${t}`);
      if (!cat || !/\b(ears|peek)\b/.test(cat.parentElement.className)) return false;
      cat.click();
      return true;
    }, [area, tip]);
    if (says) await page.until(`it says "${says}"`, (a, s) => document.querySelector(`${a} .squeak`)?.textContent === s, [area, says], 1500);
    else await page.until('it comes out', (a) => document.querySelector(`${a} .out`), [area], 1500);
  }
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
  const cut = await page.run(() => [...document.querySelectorAll('.history button')].filter((b) => { const r = b.getBoundingClientRect(); const row = b.closest('ol')?.getBoundingClientRect(); return r.left < (row?.left ?? 0) - 1 || r.right > (row?.right ?? innerWidth) + 1 || r.bottom > innerHeight; }).map((b) => b.textContent));
  await page.picture('saves');
  assert.deepEqual(cut, [], 'these saves are cut off');
  await wait(1500);
  await page.press('.history', 'Fix everything');
  await page.until('the site is whole again', () => !document.documentElement.dataset.wreck && document.querySelector('.dont .command'));
  await page.until('the bar closes by itself', () => !document.querySelector('.history'));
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
  for (const word of ['Turn it over', 'Mirror it']) {
    await page.until(word, (w) => { const b = [...document.querySelectorAll('#quantum button')].find((x) => x.textContent === w); b?.click(); return b; }, [word]);
  }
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
