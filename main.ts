// Embermere's hand-in program (Node 22, standard library only).
//
// It writes what the bounty reads: game/ (index.html and the ES modules it loads, no network call
// in any of them), screenshots/ (four renders of the game's own frames), and dossier.json, the
// summary the judge sees, written by the vendored make.fun library from exactly those files.
// Both grader runs write the same bytes because nothing here depends on the clock or the order a
// directory happens to be listed in: the sources are copied as they are and the dossier is built
// by the library's canonical writer. MAKEFUN_OUTPUT_DIR stands in for /output locally.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The bounty's caps, as the scorer states them: a dossier of 160 KiB of source, 4 shots of 256 KiB. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
// A run starts from an empty game/, screenshots/ and dossier.json, so a file a past run wrote can
// never survive into this one: two runs of the same commit write the same bytes, and a refused
// build leaves no dossier behind to be handed in by mistake.
rmSync(join(outputDir, 'game'), { recursive: true, force: true });
rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
rmSync(join(outputDir, 'dossier.json'), { force: true });
copyTree(join(entryDir, 'game'), join(outputDir, 'game'));
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
copyTree(join(entryDir, 'screenshots'), join(outputDir, 'screenshots'));

let dossier: Uint8Array;
try {
  dossier = buildDossier(outputDir, caps);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main.ts: the entry was refused: ${error.message}`);
    process.exitCode = 1;
    dossier = new Uint8Array();
  } else {
    throw error;
  }
}

if (dossier.length > 0) {
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(outputDir, 'game')}, screenshots/ and dossier.json (${dossier.length} bytes)`);
}

/** Copy a directory of plain files, making each directory on the way; nothing is transformed. */
function copyTree(from: string, to: string): void {
  if (!existsSync(from)) return;
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const source = join(from, name);
    const target = join(to, name);
    const info = statSync(source);
    if (info.isDirectory()) copyTree(source, target);
    else if (info.isFile()) cpSync(source, target);
  }
}
