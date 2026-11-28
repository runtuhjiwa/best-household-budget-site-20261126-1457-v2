// NestEgg — screenshot runner. Takes 4 real renders of the running site
// with Playwright + the installed Chromium, waiting for the app to signal
// window.__shotReady before each capture. Run while `node serve.ts` is
// up on port 8080:
//   node shots.mjs
// Output: screenshots/1-dashboard.jpg … 4-phone.jpg, each a JPEG <= 256 KiB.

import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright-core'));
} catch {
  ({ chromium } = require(join(here, '..', '.playwright-tools', 'node_modules', 'playwright-core')));
}

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const BASE = process.env.NESTEGG_URL || 'http://localhost:8080';
const OUT = join(here, 'screenshots');

const SHOTS = [
  { file: '1-dashboard.jpg', path: '#/', width: 1280, height: 800 },
  { file: '2-planner.jpg', path: '#/planner', width: 1280, height: 800 },
  { file: '3-transactions.jpg', path: '#/transactions', width: 1280, height: 800 },
  { file: '4-phone.jpg', path: '#/', width: 390, height: 844 },
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
for (const shot of SHOTS) {
  const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE + '/' + shot.path, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
  await page.waitForTimeout(500);
  const buf = await page.screenshot({ type: 'jpeg', quality: 78 });
  writeFileSync(join(OUT, shot.file), buf);
  console.log(shot.file, buf.length, 'bytes', errors.length ? 'ERRORS: ' + errors.join(' | ') : 'ok');
  await page.close();
}
await browser.close();
console.log('done');
