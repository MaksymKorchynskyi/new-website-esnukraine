/**
 * Renders the social sharing cards (Open Graph / X) into public/og/.
 *
 *   npm run og                 every card in cards.mjs
 *   npm run og -- contact news only the named cards
 *
 * Each card is template.html rendered by headless Chrome at 2× and scaled down to 1200 × 630,
 * which gives smoother edges than a 1× screenshot. Output: baseline sRGB JPEG, well under the
 * ~300 KB that WhatsApp accepts. Needs Google Chrome or Chromium; set CHROME_PATH if it is not
 * installed in the usual place.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { OG_CARDS } from './cards.mjs';

const WIDTH = 1200;
const HEIGHT = 630;
const SCALE = 2;
const MAX_BYTES = 250 * 1024;
const PARALLEL = 4;

const here = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(here, '../..');
const outDir = path.join(projectDir, 'public/og');
const templateUrl = pathToFileURL(path.join(here, 'template.html')).href;

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error('Chrome not found. Set CHROME_PATH to a Chrome or Chromium binary.');
  return found;
}

const CHROME_TIMEOUT_MS = 30_000;
const ATTEMPTS = 3;

/** Runs Chrome once; a headless Chrome now and then never exits, so it is killed after a timeout. */
function runOnce(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`Chrome did not finish in ${CHROME_TIMEOUT_MS / 1000} s`));
    }, CHROME_TIMEOUT_MS);
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`Chrome exited with code ${code}\n${stderr}`));
    });
  });
}

/** Screenshots one card, retrying with a fresh browser profile if Chrome fails or hangs. */
async function screenshot(chrome, url, png, profileBase) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await runOnce(chrome, [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-color-profile=srgb',
        `--force-device-scale-factor=${SCALE}`,
        `--window-size=${WIDTH},${HEIGHT}`,
        '--allow-file-access-from-files',
        '--virtual-time-budget=5000',
        `--user-data-dir=${profileBase}-${attempt}`,
        `--screenshot=${png}`,
        url,
      ]);
    } catch (error) {
      if (attempt >= ATTEMPTS) throw error;
    }
  }
}

/** Every `ogImage('…')` the pages ask for must have a card. */
async function checkPageReferences() {
  const files = (await readdir(path.join(projectDir, 'app'), { recursive: true }))
    .filter((file) => /\.(tsx?|mjs)$/.test(file));
  const used = new Set();
  for (const file of files) {
    const source = await readFile(path.join(projectDir, 'app', file), 'utf8');
    for (const match of source.matchAll(/ogImage\(\s*['"]([\w-]+)['"]/g)) used.add(match[1]);
  }
  const known = new Set(OG_CARDS.map((card) => card.file));
  const missing = [...used].filter((name) => !known.has(name));
  if (missing.length) throw new Error(`No card in cards.mjs for: ${missing.join(', ')}`);
}

async function renderCard(chrome, card, tmpDir) {
  const png = path.join(tmpDir, `${card.file}.png`);
  const url = `${templateUrl}?d=${encodeURIComponent(JSON.stringify(card))}`;
  await screenshot(chrome, url, png, path.join(tmpDir, `profile-${card.file}`));

  const { width, height } = await sharp(png).metadata();
  if (width !== WIDTH * SCALE || height !== HEIGHT * SCALE) {
    throw new Error(`${card.file}: screenshot is ${width}×${height}, expected ${WIDTH * SCALE}×${HEIGHT * SCALE}`);
  }
  // template.html covers the card in red (#d00) when the font or the text fit fails. The top-left
  // corner is plain white on a good card (the centre would hit the white error message itself).
  const { data } = await sharp(png).extract({ left: 4, top: 4, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  if (data[0] > 200 && data[1] < 20 && data[2] < 20) {
    throw new Error(`${card.file}: the template reported an error (font not loaded or text too long)`);
  }

  const out = path.join(outDir, `${card.file}.jpg`);
  await sharp(png)
    .resize(WIDTH, HEIGHT, { kernel: 'lanczos3' })
    .toColourspace('srgb')
    // Baseline (not progressive) JPEG with full chroma: thin coloured outlines stay crisp
    .jpeg({ quality: 88, chromaSubsampling: '4:4:4', progressive: false, trellisQuantisation: true, overshootDeringing: true })
    .toFile(out);

  const { size } = await stat(out);
  if (size > MAX_BYTES) throw new Error(`${card.file}: ${Math.round(size / 1024)} KB is over ${MAX_BYTES / 1024} KB`);
  return size;
}

async function main() {
  const only = process.argv.slice(2);
  const unknown = only.filter((name) => !OG_CARDS.some((card) => card.file === name));
  if (unknown.length) throw new Error(`Unknown card: ${unknown.join(', ')}`);
  const cards = only.length ? OG_CARDS.filter((card) => only.includes(card.file)) : OG_CARDS;

  await checkPageReferences();
  const chrome = findChrome();
  await mkdir(outDir, { recursive: true });
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'og-cards-'));

  try {
    const queue = [...cards];
    const worker = async () => {
      for (let card = queue.shift(); card; card = queue.shift()) {
        const size = await renderCard(chrome, card, tmpDir);
        console.log(`  public/og/${card.file}.jpg  ${Math.round(size / 1024)} KB`);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    console.log(`${cards.length} card(s) written to public/og/`);
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
