// Aurelia Vale — entry program for make.fun's "Make the best open world
// game" bounty (best-open-world-game-20261224-0000).
//
// The game itself is the static site under game/: a hand-painted open
// valley (3400 x 2500 paces, twelve named landmarks across snowcap, pine
// forest, grove, fields, meadow, ash-rock and shore biomes, a river with
// two bridges and a real road graph) that a courier crosses on foot and
// by horse cart, following
// the golden route on the minimap and the full world map (M) to collect
// eight parcels and deliver them before dusk. No network, no build step,
// no library: plain ES modules on a canvas, sound synthesized in WebAudio.
//
// This program hands the entry in: it copies game/ and screenshots/ beside
// this file into /output and writes /output/dossier.json with buildDossier
// from the kit's vendor/makefun-game.ts, unchanged. It runs twice in the
// grader and must write the same bytes both times, so it reads nothing
// but the repository and writes nothing but those copies.
//
// Locally:  node serve.ts            -> play at http://localhost:8080
//           MAKEFUN_OUTPUT_DIR=out node main.ts   -> rehearse the hand-in

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The dossier caps the gate enforces: 3-4 screenshots of at most 256 KiB,
// game/ within 993 entries and 48 MiB, source text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, "game"), join(out, "game"), { recursive: true });
  mkdirSync(join(out, "screenshots"), { recursive: true });
  if (existsSync(join(here, "screenshots"))) {
    cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
  }
  try {
    writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
    console.log("Aurelia Vale handed in: game/, screenshots/ and dossier.json written to " + out);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error("dossier refused: " + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
