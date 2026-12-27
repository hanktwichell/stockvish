/** Who the bots are: whole, legal and readable. Run with npx tsx test/play-cast.ts. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { AIMED, BOTS, botOf, engineBots } from '../src/play/cast.ts';
import { importTeam, validateTeam } from '../src/data/sets.ts';
import { formatDex } from '../src/data/formats.ts';
import type { Bot, BotMood } from '../src/play/types.ts';

const F = 'gen9championsvgc2026regmd', web = new URL('../web/', import.meta.url), dex = formatDex(F);
const MOODS: BotMood[] = ['hello', 'preview', 'ko', 'hit', 'lostmon', 'crit', 'miss', 'ahead', 'behind', 'protect', 'mega', 'thinking', 'win', 'lose', 'forfeit'];
const COMMON: BotMood[] = ['hello', 'ko', 'hit', 'lostmon', 'thinking', 'lose'];
/** What the page can fill in, by mood. */
const KNOWN: Partial<Record<BotMood, string>> = { ko: '{foe}', hit: '{foe}', lostmon: '{mon}', mega: '{mon}' };

const file = new URL('engines/index.json', web);
const index = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : ['dragonite-1.9', 'tyranitar-1.10', 'salamence-1.4', 'metagross-1.0', 'ditto-1.0'].map(id => ({ id }));
const engines = engineBots(index), all = [...BOTS, ...engines];
assert.ok(engines.length && engines.every(b => b.group === 'engine' && !b.id.startsWith('ditto')));
assert.equal(botOf(engines[0].id).avatar, engines[0].avatar, 'an engine is a bot without the index');
assert.throws(() => botOf('nobody'));
assert.ok(BOTS.length >= 20 && BOTS.length <= 26);
for (const key of ['id', 'name', 'title', 'color', 'avatar'] as const) assert.equal(new Set(BOTS.map(b => b[key])).size, BOTS.length, `each has its own ${key}`);
assert.equal(new Set(all.map(b => b.id)).size, all.length);

// An even ladder, in order.
const aims = BOTS.map(b => AIMED[b.id]);
aims.forEach((a, i) => assert.ok(!i || (a > aims[i - 1] && a - aims[i - 1] <= 100), `${BOTS[i].id}: no gap below`));
assert.ok(aims[0] <= 550 && aims.at(-1)! >= 1800);
const groups = ['beginner', 'intermediate', 'advanced', 'expert'];
BOTS.forEach((b, i) => assert.ok(!i || groups.indexOf(b.group) >= groups.indexOf(BOTS[i - 1].group), `${b.id}: groups in order`));

/** Contrast with the page's two backgrounds. */
const light = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const paints = new Map<string, string>(), checked = new Set<string>();
function check(b: Bot) {
  assert.match(b.color, /^#[0-9a-f]{6}$/);
  for (const ground of ['#fdfefc', '#16251e']) assert.ok(contrast(b.color, ground) >= 3, `${b.id}: ${b.color} on ${ground} is ${contrast(b.color, ground).toFixed(2)}`);
  assert.ok(b.title.length <= 32 && b.bio.length > 80 && b.bio.length <= 330, `${b.id}: title or bio length (${b.title.length}, ${b.bio.length})`);

  const svg = readFileSync(new URL(b.avatar, web), 'utf8');
  assert.ok(statSync(new URL(b.avatar, web)).size < 6200, `${b.avatar} is small`);
  assert.match(svg, /^<svg [^>]*viewBox="0 0 256 256"/);
  assert.ok(!/<text|<script|<image|<style|<foreignObject|href|url\(\s*['"]?(?!#)|\son\w+=/i.test(svg), `${b.avatar}: a plain picture`);
  if (paints.has(svg)) assert.equal(paints.get(svg), b.avatar, 'nobody looks like somebody else'); else paints.set(svg, b.avatar);

  for (const mood of MOODS) {
    const lines = b.lines[mood] || [];
    assert.ok(lines.length >= (COMMON.includes(mood) ? 3 : 2), `${b.id} has too little to say: ${mood}`);
    assert.equal(new Set(lines).size, lines.length);
    for (const l of lines) {
      assert.ok(l.length && l.length < 90, `${b.id}: too long: ${l}`);
      assert.ok((l.match(/\{\w*\}/g) || []).every(x => x === KNOWN[mood]), `${b.id}, ${mood}: ${l}`);
    }
    // The page may not know the name.
    if (KNOWN[mood]) assert.ok(lines.some(l => !l.includes('{')), `${b.id}, ${mood}: one without a name`);
  }

  assert.ok(b.teams.length >= 1);
  for (const t of b.teams) {
    if (checked.has(t.paste)) continue;
    checked.add(t.paste);
    const sets = importTeam(t.paste);
    assert.equal(sets.length, 6);
    assert.deepEqual(validateTeam(F, sets), [], `${b.id}: ${t.name}`);
    for (const s of sets) {
      assert.ok(s.moves.length === 4 && s.item && s.ability, `${b.id}: ${s.species}`);
      const spent = Object.values(s.evs).reduce((a, c) => a + c, 0);
      assert.ok(spent <= 66 && spent >= 60 && Object.values(s.evs).every(n => n <= 32), `${b.id}: ${s.species} has ${spent} points`);
    }
  }
  // It can use what it loves.
  const sets = b.teams.flatMap(t => importTeam(t.paste)), has = new Set(sets.flatMap(s => s.moves.map(m => dex.moves.get(m).id)));
  if (b.group !== 'engine') for (const [m, n] of Object.entries(b.style.moves || {})) assert.ok(dex.moves.get(m).exists && (n < 0 || has.has(m)), `${b.id} loves ${m} but has none`);
  assert.ok((b.mind.fog || 0) >= 0 && (b.mind.fog || 0) <= 1 && (b.mind.blunder || 0) >= 0 && (b.mind.blunder || 0) < 1);
}
for (const b of all) check(b);
console.log(`play-cast: ${BOTS.length} bots, ${engines.length} engines, ${checked.size} teams`);
