// NestEgg — hand-in program (Node 22, standard library only).
//
// The site itself is plain static files under app/ (index.html, one
// stylesheet, four ES modules, no build step, no network at run time),
// and screenshots/ holds four real renders of it in a browser.
//
// This program copies both into the grader's output directory and writes
// dossier.json with buildDossier from the vendored make.fun library
// (vendor/makefun-frontend.ts, the kit's copy, unchanged). The grader
// rebuilds the dossier from the same library and compares byte for byte,
// so nothing here may add, drop or rewrite a file.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the competition's RULES.txt: dossier text at most 160 KiB,
// at most 4 screenshots at 256 KiB each, app/ at most 993 entries and
// 16 MiB, every path at most 1,000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
  app_path_max_bytes: 1000,
};

function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dest, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else copyFileSync(from, to);
  }
}

mkdirSync(outDir, { recursive: true });
copyTree(join(repoRoot, 'app'), join(outDir, 'app'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
}

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
