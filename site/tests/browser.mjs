// Opens the built site in a real Chrome and drives it, with nothing to install.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = process.env.DIST || fileURLToPath(new URL('../dist', import.meta.url));
const SHOTS = process.env.SHOTS || join(tmpdir(), 'portfolio-shots');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };
export const SIZES = {
  desk: [1440, 900], laptop: [1280, 680], small: [1366, 625], big: [1920, 1080], phone: [390, 800],
  calm: [1100, 800], // somebody who asked for less motion
};
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The same as GitHub Pages: files, and 404.html for everything else.
export async function serve() {
  const server = createServer((req, res) => {
    let file = normalize(join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (file.startsWith(DIST) && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    const found = file.startsWith(DIST) && existsSync(file);
    if (!found) file = join(DIST, '404.html');
    res.writeHead(found ? 200 : 404, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } };
}

export async function open(size) {
  const [width, height] = SIZES[size];
  const home = mkdtempSync(join(tmpdir(), 'portfolio-chrome-'));
  const chrome = spawn(CHROME, ['--headless', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${home}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((done, fail) => {
    let said = '';
    chrome.stderr.on('data', (d) => { said += d; const m = said.match(/ws:\/\/[^:]+:(\d+)/); if (m) done(m[1]); });
    chrome.on('exit', () => fail(new Error(`Chrome did not start: ${said}`)));
  });
  let tab;
  while (!tab) { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); if (!tab) await wait(100); }
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => { socket.onopen = r; });
  const waiting = new Map();
  const errors = []; // everything that went wrong on the page
  let id = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { waiting.get(m.id)(m.result ?? m.error); waiting.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push(`${m.params.response.status} ${m.params.response.url}`);
  };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
  // Runs a function on the page. Its arguments travel as JSON.
  const run = async (f, ...args) => {
    const r = await send('Runtime.evaluate', { expression: `Promise.resolve((${f})(...${JSON.stringify(args)})).then((v) => (v instanceof Node ? true : v))`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  // Waits until something is true on the page, instead of guessing how long it takes.
  const until = async (what, f, args = [], ms = 10000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { const v = await run(f, ...args); if (v) return v; await wait(50); }
    throw new Error(`Waited ${ms / 1000}s, but it never happened: ${what}`);
  };
  await Promise.all(['Runtime', 'Page', 'Network'].map((d) => send(`${d}.enable`)));
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: size === 'phone' });
  if (size === 'phone') await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (size === 'calm') await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

  let clock;
  return {
    size, errors, run, until, send,
    // Runs before the page does. It catches downloads instead of saving them.
    // The clock starts at a quiet Wednesday noon in Cairo, so the cat is awake whenever this runs.
    async go(url, at = '2027-01-13T10:00:00Z') {
      if (clock) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: clock });
      clock = (await send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const real = Date.now; const off = ${Date.parse(at)} - real(); Date.now = () => real() + off; }` })).identifier;
      await send('Page.navigate', { url: 'about:blank' });
      errors.length = 0;
      await send('Page.navigate', { url });
      await until('the page is ready', () => document.readyState === 'complete' && ('ready' in document.documentElement.dataset || document.body.className === 'lost') && !document.querySelector('astro-island[ssr]'));
      await run(() => {
        window.saved = [];
        const make = URL.createObjectURL;
        const click = HTMLAnchorElement.prototype.click;
        const files = new Map();
        URL.createObjectURL = (blob) => { const u = make(blob); files.set(u, blob); return u; };
        HTMLAnchorElement.prototype.click = function save() { if (this.download) window.saved.push({ name: this.download, type: files.get(this.href).type, size: files.get(this.href).size, blob: files.get(this.href) }); else click.call(this); };
      });
    },
    async slide(name) {
      await run((n) => document.querySelector(`.dock .${n}`).click(), name);
      await until(`the ${name} slide is here`, (n) => Math.abs(document.getElementById(n).getBoundingClientRect().top) < 40 && document.querySelector('.dock [aria-current]')?.classList.contains(n), [name]);
      await wait(250);
    },
    async end() { await run(() => scrollTo({ top: 1e6, behavior: 'instant' })); await wait(900); },
    press: (area, words) => run((a, w) => {
      const b = [...document.querySelectorAll(`${a} :is(button, a)`)].find((x) => x.textContent === w);
      if (!b) throw new Error(`There is no "${w}" in ${a}`);
      b.click();
    }, area, words),
    text: (q) => run((x) => document.querySelector(x)?.textContent ?? null, q),
    async wheel(dy, times = 1, x = width / 2, gap = 50) {
      for (let i = 0; i < times; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y: 300, deltaX: 0, deltaY: dy }); await wait(gap); }
      await wait(1400);
    },
    async key(key) { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: { End: 35, Home: 36, Escape: 27 }[key] }); await wait(100); },
    async picture(name) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(join(SHOTS, `${size}-${name}.png`), Buffer.from((await send('Page.captureScreenshot')).data, 'base64')); },
    async close() {
      socket.close();
      const gone = new Promise((r) => { chrome.once('exit', r); });
      chrome.removeAllListeners('exit'); chrome.once('exit', () => {});
      chrome.kill();
      await Promise.race([gone, wait(1500)]);
      rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}
