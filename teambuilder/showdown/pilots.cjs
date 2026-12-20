'use strict';
// Showdown players for this simulator's six pilots (src/ai.mjs PILOTS), for the ladder client and
// engine/harness/battle.js:
//
//   const {makePilot, STYLES} = require('teambuilder/showdown/pilots.cjs');
//   const p = makePilot('lookahead');      // greedy | lookahead | aggressive | cautious | minimax | erratic
//   await p.choose(request, ctx)           // -> 'move 1 2 mega, switch 3' | 'team 1234' | null (wait)
//
// ctx (the engine/harness player context): ctx.team (our sets, Showdown PokemonSets or a paste),
// ctx.log() (this side's protocol lines so far; ctx.battle as an array or string also works),
// ctx.memo (a per-game object; else ctx.roomid keys the game). Closed team sheets: opponents' sets are
// guessed from ladder usage and what the battle reveals (showdown/bridge.mjs).
//
// Every choice is checked against the request's legal options (engine/harness/lib/choices.js). On any
// error the pilot logs it and returns a random legal choice; p.stats counts choices and fallbacks.
const path = require('path');
const {pathToFileURL} = require('url');
const C = require(path.join(__dirname, '..', '..', 'engine', 'harness', 'lib', 'choices.js'));

const STYLES = ['greedy', 'lookahead', 'aggressive', 'cautious', 'minimax', 'erratic'];
let bridgeP = null;
const bridge = () => (bridgeP = bridgeP || import(pathToFileURL(path.join(__dirname, 'bridge.mjs')).href));
const rand = {
	int: n => Math.floor(Math.random() * n),
	shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
};

function makePilot(style, opts = {}) {
	if (!STYLES.includes(style)) throw new Error(`unknown pilot style "${style}" (one of ${STYLES.join(', ')})`);
	const byMemo = new WeakMap();
	const byRoom = new Map();
	const memoFor = ctx => {
		if (ctx && ctx.memo && typeof ctx.memo === 'object') {
			if (!byMemo.has(ctx.memo)) byMemo.set(ctx.memo, {});
			return byMemo.get(ctx.memo);
		}
		const k = (ctx && (ctx.roomid || ctx.room || ctx.battleId)) || 'default';
		if (!byRoom.has(k)) byRoom.set(k, {});
		return byRoom.get(k);
	};
	const log = opts.log || (msg => console.error(msg));
	const stats = {choices: 0, fallbacks: 0, errors: []};
	return {
		name: 'pilot:' + style,
		style,
		stats,
		async choose(request, ctx) {
			ctx = ctx || {};
			if (!request || request.wait) return null;
			stats.choices++;
			try {
				const b = await bridge();
				const choice = b.choose(style, request, ctx, memoFor(ctx));
				if (!choice) throw new Error('no choice');
				return choice;
			} catch (e) {
				stats.fallbacks++;
				if (stats.errors.length < 100) stats.errors.push(String((e && e.stack) || e));
				log(`[pilot:${style}] random legal choice after an error: ${(e && e.message) || e}`);
				return C.randomChoice(request, rand);
			}
		},
		endGame(ctx) {
			if (ctx && ctx.memo && typeof ctx.memo === 'object') byMemo.delete(ctx.memo);
			const k = ctx && (ctx.roomid || ctx.room || ctx.battleId);
			if (k) byRoom.delete(k);
		},
		close() { byRoom.clear(); },
	};
}

module.exports = {makePilot, STYLES};
