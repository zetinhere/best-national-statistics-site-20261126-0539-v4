// Screenshot The World Ledger with headless Chromium, then convert the
// PNGs to JPEG (quality 82, max 256 KiB) for screenshots/.
// Run: node tools/shoot.mjs  (serve.ts must be running on :8080)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const shotsDir = join(root, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;

const SHOTS = [
  { file: '1-home.jpg', url: 'http://localhost:8080/#/', w: 1280, h: 800 },
  { file: '2-country.jpg', url: 'http://localhost:8080/#/country/JPN', w: 1280, h: 800 },
  { file: '3-rankings.jpg', url: 'http://localhost:8080/#/rankings', w: 1280, h: 800 },
  { file: '4-home-phone.jpg', url: 'http://localhost:8080/#/', w: 390, h: 844 },
];

for (const shot of SHOTS) {
  const tmp = join('/tmp', `ledger-${shot.file}.png`);
  console.log(`shooting ${shot.file} (${shot.w}x${shot.h}) ${shot.url}`);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${shot.w},${shot.h}`,
    '--virtual-time-budget=12000',
    `--screenshot=${tmp}`,
    shot.url,
  ], { stdio: 'inherit' });
  // Convert to JPEG q82 with PIL; drop quality until under 256 KiB.
  const out = join(shotsDir, shot.file);
  let q = 82;
  for (;;) {
    execFileSync('python3', ['-c',
      `from PIL import Image; im = Image.open(${JSON.stringify(tmp)}).convert('RGB'); im.save(${JSON.stringify(out)}, 'JPEG', quality=${q})`],
      { stdio: 'inherit' });
    const { size } = await import('node:fs').then((fs) => fs.statSync(out));
    console.log(`  ${shot.file}: ${size} bytes at q${q}`);
    if (size <= 262144 || q <= 50) break;
    q -= 8;
  }
}
console.log('done');
