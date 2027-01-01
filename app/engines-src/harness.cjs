'use strict';
// A version's own harness (engine/harness/engine_player.js at its commit) for the browser: it follows the battle, guesses what closed sheets
// hide and talks to its engine as on the ladder. scripts/build-versions.ts bundles this once a harness; engines-src/worker.js uses it.
const {fromSpec} = require('play:harness/engine_player.js');
const {Teams} = require('play:harness/lib/sd.js');
self.PlayHarness = {fromSpec, Teams};
