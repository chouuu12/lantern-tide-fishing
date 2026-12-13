// Lantern Tide hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with the kit's buildDossier so the judge reads exactly what
// was handed in. Both grader runs write identical bytes: the copy is a plain
// file copy and the dossier is derived only from those files.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Make every copied file world-readable; the output folder itself is left alone. */
function makeWorldReadable(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) makeWorldReadable(path);
    else chmodSync(path, 0o644);
  }
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
} else {
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
}

// Mirror pass is best-effort: permissions must never fail the hand-in.
try {
  makeWorldReadable(join(outputDir, 'game'));
  makeWorldReadable(join(outputDir, 'screenshots'));
} catch {
  // The grader reads as the same user; a chmod refusal is not fatal.
}

writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
try {
  chmodSync(join(outputDir, 'dossier.json'), 0o644);
} catch {
  // Same reasoning as above.
}
console.log('Lantern Tide handed in: game/, screenshots/ and dossier.json written.');
