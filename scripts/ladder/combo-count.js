// node combo-count.js GAMES_DIR  → prints "version|arm|team<TAB>count<TAB>losses" for every combo with games (campaign games only)
const fs = require('fs'), path = require('path');
const V12 = '2026-12-20T21:31:32Z', dir = process.argv[2];
let V13 = null; try { const x = require('/home/user/vgc-engine/ladder/versions.json').versions.find(v => v.version === '1.3'); V13 = x && x.start; } catch {}
const _u = 0, n = new Map(), lo = new Map();
// the team each game was really played with, and Tyranitar's games by the version folder of its program
const L = require('/home/user/vgc-engine/ladder/labels.js').labels(), full = new Map(), all = [];
for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.json')) continue; try { const g = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (require('/home/user/vgc-engine/ladder/labels.js').own(g.opponent)) continue; const i = L.info(g); L.add(i); if (i.name) full.set(i.name, g.teamName); all.push([f, {arm: g.arm, teamName: g.teamName, result: g.result, player: g.player, end: g.end, start: g.start}, i]); } catch {} }
for (const [f, g, i] of all) {
  if (!g.arm || !g.teamName || (g.result !== 'win' && g.result !== 'loss' && g.result !== 'tie')) continue;
  const pil = String(g.player || '').startsWith('pilot:');
  const t = new Date(g.end || g.start || fs.statSync(path.join(dir, f)).mtime).toISOString();
  const ty = /tyranitar-v([\d.]+)\//.exec(String(g.player || ''));
  const sal = /\/((?:salamence|metagross)-)v([\d.]+)\//.exec(String(g.player || ''));
  const v = sal ? sal[1] + sal[2] : ty ? 'tyranitar-' + (ty[1] === '0.1' ? '1.2' : ty[1]) : /\/v1\.9\/engine\//.test(String(g.player || '')) ? '1.9' : /\/v1\.8\/engine\//.test(String(g.player || '')) ? '1.8' : pil ? 'pilots' : /reply_v17\b/.test(String(g.player || '')) ? '1.7' : /vnet_v16\b/.test(String(g.player || '')) ? '1.6' : /vnet_v(131|14)\b.*:tp(:|=|$)/.test(String(g.player || '')) ? '1.5' : /vnet_v(131|14)\b/.test(String(g.player || '')) ? '1.4' : /vnet_v13/.test(String(g.player || '')) ? '1.3' : (V13 && t >= V13 ? '1.3' : t >= V12 ? '1.2' : null);
  if (!v) continue;
  const r = L.of(i); if (!r.sure && /^1\.[45]$/.test(v)) continue;
  const k = `${v}|${g.arm}|${full.get(r.team) || g.teamName}`; n.set(k, (n.get(k) || 0) + 1); if (g.result === 'loss') lo.set(k, (lo.get(k) || 0) + 1);
}
for (const [k, c] of n) console.log(k + '\t' + c + '\t' + (lo.get(k) || 0));
