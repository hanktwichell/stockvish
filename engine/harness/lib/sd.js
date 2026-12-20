'use strict';
// Loads the built Pokémon Showdown simulator (smogon/pokemon-showdown, after `node build`).
// SHOWDOWN_DIR overrides the default, a checkout next to the repository (../smogon/pokemon-showdown from the
// repository's root, which is one level above engine/ since the monorepo; next to engine/ also works).
const path = require('path');
const fs = require('fs');

const REPO = path.join(__dirname, '..', '..');
const SD_DIR = process.env.SHOWDOWN_DIR || [path.join(REPO, '..', '..', 'smogon', 'pokemon-showdown'),
  path.join(REPO, '..', 'smogon', 'pokemon-showdown')].find(d => fs.existsSync(path.join(d, 'dist', 'sim', 'index.js')))
  || path.join(REPO, '..', '..', 'smogon', 'pokemon-showdown');
if (!fs.existsSync(path.join(SD_DIR, 'dist', 'sim', 'index.js'))) {
  throw new Error(`Pokémon Showdown not built at ${SD_DIR} (set SHOWDOWN_DIR; run npm install && node build there)`);
}
const sim = require(path.join(SD_DIR, 'dist', 'sim'));
const {extractChannelMessages} = require(path.join(SD_DIR, 'dist', 'sim', 'battle'));

const FORMAT = process.env.VGC_FORMAT || 'gen9championsvgc2026regmd';
const dex = sim.Dex.forFormat(sim.Dex.formats.get(FORMAT));

module.exports = {
  SD_DIR, REPO, FORMAT, dex,
  Dex: sim.Dex, Battle: sim.Battle, Teams: sim.Teams, TeamValidator: sim.TeamValidator, PRNG: sim.PRNG,
  toID: sim.toID, extractChannelMessages,
};
