// Regenerates screenshots/ from the shot scenes in tools/shots (real simulation frames) in headless Chromium at 1280x800, saved as
// JPEG under the gate's 256 KiB cap. Serves game/ locally; fails on any page error.
// Usage: node tools/capture-shots.mjs   (needs playwright; uses ~/.makefun/tools/node_modules if present)
import http from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(here, 'game');
const shotRoot = resolve(here, 'tools/shots');
// MKFN_SHOTS / MKFN_SHOTS_OUT swap in another shot list and output folder (for comparing candidate covers)
const outDir = resolve(process.env.MKFN_SHOTS_OUT ?? join(here, 'screenshots'));
const require = createRequire(join(homedir(), '.makefun/tools/package.json'));
const { chromium } = require('playwright');

const SHOTS = JSON.parse(await readFile(process.env.MKFN_SHOTS ?? join(here, 'shots.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html';
  // /shots/ is the staging page in tools/shots; everything else is the shipped game
  const base = path.startsWith('shots/') ? shotRoot : root;
  const file = resolve(base, path.startsWith('shots/') ? path.slice(6) || 'index.html' : path);
  try {
    if (!file.startsWith(base) || !(await stat(file)).isFile()) throw new Error('no');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
// MKFN_CHROME points at a Chromium build when playwright's bundled one is not installed.
const browser = await chromium.launch(process.env.MKFN_CHROME ? { executablePath: process.env.MKFN_CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await mkdir(outDir, { recursive: true });
for (const shot of SHOTS) {
  await page.goto(`http://127.0.0.1:${port}/${shot.query}`);
  await page.waitForFunction(() => document.body.dataset.shot === 'ready', null, { timeout: 120000 });
  let quality = 90, buf;
  do {
    buf = await page.screenshot({ type: 'jpeg', quality });
    quality -= 5;
  } while (buf.length > 250 * 1024 && quality > 40);
  await writeFile(join(outDir, shot.name), buf);
  console.log(`${shot.name}  ${(buf.length / 1024).toFixed(0)} KiB  q${quality + 5}`);
}
await browser.close();
server.close();
if (errors.length) {
  console.error('page errors:\n' + errors.join('\n'));
  process.exitCode = 1;
}
