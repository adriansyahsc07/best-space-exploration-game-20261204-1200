// main.ts — hands DARKCHART in to make.fun.
// It copies the game and its screenshots into the output directory (the
// directory itself is never removed, only what is inside it) and writes
// dossier.json with the kit's own buildDossier, so the dossier the scorer
// rebuilds from the same files matches byte for byte.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, 'out');

// Replace a tree's contents without removing the tree itself: the grader's
// output directory must still be standing when we are done with it.
function copyTreeFresh(from: string, to: string) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(to)) {
    rmSync(join(to, entry), { recursive: true, force: true });
  }
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(out, { recursive: true });
copyTreeFresh(join(here, 'game'), join(out, 'game'));
copyTreeFresh(join(here, 'screenshots'), join(out, 'screenshots'));

// The gate's caps, as the competition states them: the dossier text is
// capped at 160 KiB, screenshots at 4 files of 256 KiB, the game at 993
// files and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('DARKCHART handed in — dossier.json written under ' + out);
