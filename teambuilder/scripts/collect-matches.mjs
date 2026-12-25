#!/usr/bin/env node
// Collects every published match of Reg M-D online tournaments (Limitless) with both teams' full sets, into
// meta/matches/<event id>.json: real games between people, for checking and replacing simulator results.
//   node scripts/collect-matches.mjs [--min 16] [--since 2026-12-02] [--part 0/4]     (--part: run several at once)
// Files: { id, date, name, players, bo, teams: [[player, set, ...]], matches: [[a, b, games won by a, by b, round]] }.
// `player` is a number made from the site's player name (the same person has the same number in every event); no
// names are kept. A set is "species;item;ability;nature;move,move,move,move". Byes and unfinished matches are left out.
// Events already collected are skipped, and so are events with extra rules or another regulation (by their name, and by
// their teams: fewer than 1 in 4 with a Pokemon that Reg M-D added).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { Dex } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'meta/matches'), LL = 'https://play.limitlesstcg.com/api/tournaments';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const [K, M] = (args.part ?? '0/1').split('/').map(Number);
const get = url => { execFileSync('sleep', ['0.4']); return JSON.parse(execFileSync('curl', ['-sSf', '-m', '60', '--retry', '3', url], { encoding: 'utf8', maxBuffer: 1 << 28 })); };
const clean = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 80);
const pid = s => parseInt(crypto.createHash('sha256').update(`md:${s}`).digest('hex').slice(0, 10), 16);
const OTHER = /mono ?(type|colou?r)|off meta|rookidee|underdog|beaniest|ban ?list|draft|theory|no mega|little cup|single|\bM-?[ABC]\b/i;
const NEW = new Set(['Heatran', 'Regidrago', 'Regieleki', 'Rillaboom', 'Regice', 'Registeel', 'Regirock', 'Latias', 'Latios']);

fs.mkdirSync(OUT, { recursive: true });
const events = get(`${LL}?game=VGC&limit=1000`).filter(t => t.players >= +(args.min ?? 16) && t.date >= (args.since ?? '2026-12-02') && !OTHER.test(t.name) && /^[0-9a-f]{24}$/.test(t.id));
let n = 0;
for (const [i, t] of events.entries()) {
	const file = path.join(OUT, `${t.id}.json`);
	if (i % M !== K || fs.existsSync(file)) continue;
	try {
		const st = get(`${LL}/${t.id}/standings`), index = new Map(), teams = [];
		for (const p of st) {
			const sets = (p.decklist ?? []).map(m => {
				let sp = Dex.species(m.id) ?? Dex.species(m.name);
				if (sp?.isMega) sp = Dex.species(sp.baseSpecies);
				const mv = (m.attacks ?? []).map(x => Dex.move(x)?.name).filter(Boolean);
				return sp ? [sp.name, Dex.item(m.item)?.name ?? '', Dex.ability(m.ability)?.name ?? '', clean(m.nature).replace(/[^A-Za-z]/g, ''), mv.join(',')].join(';') : null;
			});
			if (sets.length !== 6 || sets.includes(null)) continue;
			index.set(p.player, teams.length);
			teams.push([pid(p.player), ...sets]);
		}
		const fresh = teams.filter(x => x.slice(1).some(s => NEW.has(s.split(';')[0]))).length / (teams.length || 1);
		if (teams.length < 12 || fresh < 0.25) { console.log('skipped', t.id, `${teams.length} teams, ${(100 * fresh).toFixed(0)}% with M-D Pokemon`, clean(t.name)); continue; }
		const matches = [];
		for (const m of get(`${LL}/${t.id}/pairings`)) {
			const a = index.get(m.player1), b = index.get(m.player2);
			if (a == null || b == null || (m.winner !== m.player1 && m.winner !== m.player2)) continue;
			const g = Object.values(m.games ?? {}).map(x => x.winner);
			let x = g.filter(w => w === m.player1).length, y = g.filter(w => w === m.player2).length;
			if ((x > y) !== (m.winner === m.player1) || x === y) [x, y] = m.winner === m.player1 ? [1, 0] : [0, 1];
			matches.push([a, b, x, y, m.round]);
		}
		if (!matches.length) { console.log('skipped', t.id, 'no finished matches', clean(t.name)); continue; }
		fs.writeFileSync(file, `{"id":"${t.id}","date":"${t.date.slice(0, 10)}","name":${JSON.stringify(clean(t.name))},"players":${t.players},\n"teams":[\n${teams.map(x => JSON.stringify(x)).join(',\n')}\n],\n"matches":${JSON.stringify(matches)}}\n`);
		n += matches.length;
	} catch (e) { console.log('failed', t.id, String(e.message).split('\n')[0].slice(0, 120)); }
}
console.log(`part ${K}: ${n} matches`);
