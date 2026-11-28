// The World Ledger — hand-in program (Node 22, standard library only).
//
// The site is app/, plain static files a browser opens at app/index.html
// (ES modules, CSS, no build step), its figures held in its own data files:
// nothing it runs, styles or shows loads over the network. This program
// hands it in: it copies app/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads
// (the screenshots, the first load's files and bytes, and the source), with
// the vendored make.fun library. Leave vendor/makefun-frontend.ts as it is:
// the scorer requires dossier.json to be byte for byte what its own copy
// writes.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Modes: the grader owns /output, so its own mount point is never forced to
// a mode — only the files and directories this program wrote inside it are
// set to 0644 / 0755. A mount point that refuses a chmod is left as it is.

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, type DossierCaps } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Set 0644 on files and 0755 on directories under dir, never touching dir itself. */
function makeReadable(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      makeReadable(path);
      try { chmodSync(path, 0o755); } catch { /* owned by someone else; leave it */ }
    } else if (entry.isFile()) {
      try { chmodSync(path, 0o644); } catch { /* owned by someone else; leave it */ }
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Best effort only: /output itself belongs to the grader.
try { chmodSync(out, 0o755); } catch { /* the mount point keeps its own mode */ }
makeReadable(join(out, 'app'));
if (existsSync(join(out, 'screenshots'))) makeReadable(join(out, 'screenshots'));

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files and directories in app/ or 16 MiB of
// app files: app/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  const dossier = buildDossier(out, caps);
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  try { chmodSync(dossierPath, 0o644); } catch { /* leave it */ }
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  // buildDossier stops at its first refusal; report every cap the entry
  // breaks so a local run shows them all before submitting.
  console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
  console.error(refusalReport(out, caps));
  process.exitCode = 1;
}

/** Every cap or rule the entry breaks, one line each. */
function refusalReport(dir: string, caps: DossierCaps): string {
  const found: string[] = [];
  const appDir = join(dir, 'app');
  const shotsDir = join(dir, 'screenshots');
  const countEntries = (d: string): number => {
    let n = 0;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      n++;
      if (e.isDirectory()) n += countEntries(join(d, e.name));
    }
    return n;
  };
  const sumBytes = (d: string): number => {
    let total = 0;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) total += sumBytes(join(d, e.name));
      else if (e.isFile()) total += lstatSync(join(d, e.name)).size;
    }
    return total;
  };
  try {
    const entries = countEntries(appDir);
    if (entries > (caps.app_max_files ?? Infinity)) {
      found.push(`dossier cap: app/ has ${entries} files and directories (max ${caps.app_max_files})`);
    }
    const bytes = sumBytes(appDir);
    if (bytes > (caps.app_max_bytes ?? Infinity)) {
      found.push(`dossier cap: app/'s files come to ${bytes} bytes (max ${caps.app_max_bytes})`);
    }
    if (!existsSync(join(appDir, 'index.html'))) found.push('dossier: app/index.html is missing');
  } catch {
    found.push('dossier: app/ cannot be read');
  }
  try {
    const shots = readdirSync(shotsDir).filter((f) => !f.startsWith('.'));
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  return found.length === 0
    ? 'main.ts: no further refusals found locally'
    : `main.ts: refusals found:\n${found.map((l) => `  ${l}`).join('\n')}`;
}
