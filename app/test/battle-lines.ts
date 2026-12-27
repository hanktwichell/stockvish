/** What the game would write on the screen for a stretch of a battle's log, in any language, for testing the reader. */
import { toID } from '../src/ps.ts';
import { LANGS, type Lang } from '../src/data/team-image.ts';
import type { Rule, Said, TextFile } from '../src/engine/battle-text.ts';
import TEXT from '../src/data/battle-text.json' with { type: 'json' };
import NAMES from '../src/data/names.json' with { type: 'json' };

const text = TEXT as unknown as TextFile, names = NAMES as unknown as Record<string, Record<string, string[]>>;

export function linesOf(log: string[], dex: any, lang: Lang, flipped: boolean, /** Who is out, by position: pass the same one for each stretch of a battle, or the first to leave isn't named. */ out2 = new Map<string, string>()): Said[] {
  const L = lang === 'es-419' ? 'es' : lang, at = LANGS.indexOf(lang), out: Said[] = [];
  const word = (kind: string, id: string) => names[kind]?.[id]?.[at] || names[kind]?.[id]?.[0] || (kind === 'items' ? dex.items.get(id).name : kind === 'moves' ? dex.moves.get(id).name : id);
  const onRight = (id: string) => (id[1] === '2') !== flipped;
  const mon = (id: string) => { const n = word('species', String(dex.species.get(id.split(': ')[1]).num)); return onRight(id) ? text.langs[L]!.theirs[0].replace('{P}', n) : n; };
  const plainMon = (id: string) => word('species', String(dex.species.get(id.split(': ')[1]).num));
  const player = (id: string) => (onRight(id) ? 'Gary' : 'Ash');
  const stat = (id: string) => text.langs[L]!.stats[id][0];
  const say = (find: (r: Rule) => boolean, slots: Record<string, string> = {}, otherwise = '') => {
    const t = text.rules.find(r => find(r) && r.text[L])?.text[L]?.[0];
    if (t) { const s = t.replace(/\{(\w)\}/g, (_, k) => slots[k] ?? 'Ash'); out.push({ text: s[0].toUpperCase() + s.slice(1), gap: true }); } else if (otherwise) out.push({ text: otherwise, gap: true });
  };
  const uses = (item: string) => (r: Rule) => r.kind === 'item' && !!r.uses && r.item === item;
  for (const line of log) {
    const [, kind, a = '', b = '', c = '', ...more] = line.split('|'), all = [a, b, c, ...more], from = all.find(x => x.startsWith('[from] '))?.slice(7) || '', of = all.find(x => x.startsWith('[of] '))?.slice(5) || '';
    const effect = toID(b.replace(/^(move|ability|item): /, ''));
    if (from.startsWith('ability: ') && kind !== 'move' && (of || a)) out.push({ at: onRight(of || a) ? 'right' : 'left', text: `${word('species', String(dex.species.get((of || a).split(': ')[1]).num))} ${word('abilities', toID(from.slice(9)))}` });
    if (kind === 'move') say(r => r.kind === 'move', { P: mon(a), M: word('moves', toID(b)) });
    else if (kind === 'switch' || kind === 'drag') {
      const slot = a.slice(0, 3), had = out2.get(slot);
      if (had && kind === 'switch') say(r => r.kind === 'out', { P: plainMon(had), T: player(a) });
      say(r => r.kind === 'in', { P: plainMon(a), T: player(a) }); out2.set(slot, a);
    } else if (kind === 'faint') { say(r => r.kind === 'faint', { P: mon(a) }); out2.delete(a.slice(0, 3)); }
    else if (kind === '-boost' || kind === '-unboost') say(r => r.kind === 'boost' && !r.uses && r.n === Math.max(-3, Math.min(3, Number(c) * (kind === '-boost' ? 1 : -1))), { P: mon(a), S: stat(b) });
    else if (kind === '-setboost' && b === 'atk') say(r => r.kind === 'maxatk', { P: mon(a) });
    else if (kind === '-clearallboost') say(r => r.kind === 'clearall');
    else if (kind === '-clearboost') say(r => r.kind === 'clear', { P: mon(a) });
    else if (kind === '-copyboost') say(r => r.kind === 'copy', { P: mon(a), Q: mon(b) });
    else if (kind === '-invertboost') say(r => r.kind === 'invert', { P: mon(a) });
    else if (kind === '-ability') out.push({ at: onRight(a) ? 'right' : 'left', text: `${plainMon(a)} ${word('abilities', toID(b))}` });
    else if (kind === '-enditem') {
      const it = toID(b);
      if (toID(from) === 'moveknockoff') say(r => r.kind === 'item' && /knock|はたき|쳐서/.test(r.text.en?.[0] + (r.text.ja?.[0] || '')), { P: mon(a), Q: mon(of), I: word('items', it) });
      else if (text.rules.some(uses(it))) say(uses(it), { P: mon(a) });
      else say(r => r.kind === 'item' && !!r.uses && !!r.text.en?.[0].startsWith(line.includes('[weaken]') ? "{P}'s {I} lessened" : '{P} restored HP'), { P: mon(a), I: word('items', it) }, `${mon(a)} ${word('items', it)} ＨＰ`);
    } else if (kind === '-item' && from === 'ability: Frisk') say(r => r.kind === 'itemof' && !!r.text.en?.[0].includes('frisked'), { P: mon(of), Q: mon(a), I: word('items', toID(b)) });
    else if ((kind === '-heal' || kind === '-damage') && from.startsWith('item: ')) { const it = toID(from.slice(6)); say(r => (r.kind === 'item' || r.kind === 'itemof') && !r.uses && r.item === it, of && it === 'rockyhelmet' ? { P: mon(a), Q: mon(of) } : { P: mon(a) }); }
    else if (kind === '-mega') say(r => r.kind === 'mega', { P: mon(a), X: word('species', String(dex.species.get(b).num)) });
    else if (kind === '-start' && /^perish\d$/.test(b)) { if (b !== 'perish3' || !line.includes('[silent]')) say(r => r.kind === 'perish', { P: mon(a), N: b.at(-1)! }); }
    else if (kind === '-start' || kind === '-end') { if (!line.includes('[silent]')) say(r => r.kind === (kind === '-start' ? 'on' : 'off') && r.effect === effect, { P: mon(a), M: word('moves', toID(c)) }); }
    else if (kind === '-fieldactivate' && effect === 'perishsong') say(r => r.kind === 'perishall');
    else if (kind === '-singleturn' || (kind === '-activate' && effect === 'protect')) { if (effect === 'protect') say(r => r.kind === 'protect', { P: mon(a) }); }
    else if (kind === '-fail') say(r => r.kind === 'fail');
    else if (kind === '-supereffective' || kind === '-resisted' || kind === '-immune') { const en = { '-supereffective': 'super effective on', '-resisted': 'very effective on', '-immune': "doesn't affect {P}" }[kind]; say(r => r.kind === 'hit' && !!r.text.en?.[0].includes(en), { P: mon(a) }); }
    else if (kind === '-crit') say(r => r.kind === 'crit' && !!r.text.en?.[0].includes('{P}'), { P: mon(a) });
    else if (kind === '-miss') say(r => r.kind === 'miss' && !!r.text.en?.[0].includes(b ? '{P}' : '{Q}'), { P: mon(b || a), Q: mon(a) });
    else if (kind === 'cant') say(r => r.kind === 'cant' && r.why === toID(b), { P: mon(a) });
    else if (kind === '-damage' && /^(brn|psn|tox|Recoil|Sandstorm|confusion)$/i.test(from)) { const en = ({ brn: 'its burn', psn: 'by poison', tox: 'by poison', recoil: 'recoil', sandstorm: 'sandstorm', confusion: 'in its confusion' } as Record<string, string>)[from.toLowerCase()]; say(r => r.kind === 'hurt' && !!r.text.en?.[0].includes(en), { P: mon(a) }); }
    else if (kind === '-status') say(r => r.kind === 'none' && ({ brn: '{P} was burned!', par: '{P} is paralyzed, so', psn: '{P} was poisoned!', slp: '{P} fell asleep!', tox: '{P} was badly' } as Record<string, string>)[b] !== undefined && !!r.text.en?.[0].startsWith(({ brn: '{P} was burned!', par: '{P} is paralyzed, so', psn: '{P} was poisoned!', slp: '{P} fell asleep!', tox: '{P} was badly' } as Record<string, string>)[b]), { P: mon(a) });
  }
  return out;
}

/** The slips a text reader makes: letters taken for ones they look like, dropped spaces, and bits of the scene at the end. */
export function smudge(said: Said[], rng: () => number, rate: number): Said[] {
  const LIKE: Record<string, string> = { l: 'I', i: 'l', o: '0', O: '0', S: '5', e: 'c', t: 'f', g: 'q', B: '8', '!': 'l', "'": '’', が: 'か', ば: 'は', ぐ: 'く', 의: '익', 가: '기' };
  return said.map(s => ({ ...s, text: [...s.text].flatMap(c => (rng() > rate ? [c] : rng() < 0.7 && LIKE[c] ? [LIKE[c]] : c === ' ' ? [] : rng() < 0.5 ? [c, '.'] : [])).join('') + (rng() < 0.25 ? [' |', ' - _ Use', ' a J', ' wry //'][Math.floor(rng() * 4)] : '') }));
}
