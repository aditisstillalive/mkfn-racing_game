// Plays the real game with the keyboard in headless Chromium: title → quick race → select → grid, waits
// for lights out, drives with throttle and steering for a while, pauses, and saves screenshots on the way.
// Fails on any page error. Usage: MKFN_CHROME=<chrome> node tools/play-test.mjs <out-dir>
import http from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(here, 'game');
const out = resolve(process.argv[2] ?? join(here, 'out/play'));
const require = createRequire(join(homedir(), '.makefun/tools/package.json'));
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html';
  const file = resolve(root, path);
  try {
    if (!file.startsWith(root) || !(await stat(file)).isFile()) throw new Error('no');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
await mkdir(out, { recursive: true });
const browser = await chromium.launch(process.env.MKFN_CHROME ? { executablePath: process.env.MKFN_CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const wait = (ms) => page.waitForTimeout(ms);
await wait(1500);
await page.screenshot({ path: join(out, '1-title.png') });
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await wait(500);
await page.screenshot({ path: join(out, '2-select.png') });
await page.keyboard.press('Enter');
await wait(2500);
await page.screenshot({ path: join(out, '3-lights.png') });
await wait(3500);
await page.keyboard.down('ArrowUp');
await wait(3000);
await page.screenshot({ path: join(out, '4-launch.png') });
for (let k = 0; k < 6; k++) {
  await page.keyboard.down(k % 2 ? 'ArrowLeft' : 'ArrowRight');
  await wait(700);
  await page.keyboard.up(k % 2 ? 'ArrowLeft' : 'ArrowRight');
  await wait(500);
}
await page.screenshot({ path: join(out, '5-driving.png') });
await page.keyboard.up('ArrowUp');
await page.keyboard.press('Escape');
await wait(300);
await page.screenshot({ path: join(out, '6-paused.png') });
await browser.close();
server.close();
console.log(errors.length ? `page errors:\n${errors.join('\n')}` : `OK: played without page errors; shots in ${out}`);
process.exitCode = errors.length ? 1 : 0;
