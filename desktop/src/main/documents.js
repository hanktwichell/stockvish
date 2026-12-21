// What a file or a piece of text is, and the file formats the desktop app writes. No Electron here: see test/unit.test.js.

/** Showdown's Teambuilder backup header. A file may hold several teams. */
const HEADER = /^=== (?:\[([^\]\n]*)\] ?)?(.*?) ===[ \t]*$/gm;

/** Teams in a Showdown export or backup: [{name, format, paste}]; name and format are '' without a header. */
export function parseTeams(text) {
  const t = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const heads = [...t.matchAll(HEADER)];
  if (!heads.length) return t.trim() ? [{ name: '', format: '', paste: t.trim() }] : [];
  return heads.map((m, i) => ({
    format: m[1] || '',
    name: m[2].trim(),
    paste: t.slice(m.index + m[0].length, heads[i + 1]?.index ?? t.length).trim(),
  })).filter(x => x.paste);
}

export const formatTeam = t => `=== [${t.format}] ${t.name.replace(/\s+/g, ' ').trim()} ===\n\n${t.paste.trim()}\n`;

const NOTE_TAG = /^<!-- stockvish-notes (\{.*\}) -->$/m;
const GAMES = /\n## Logged games\n[\s\S]*?```json\n([\s\S]*?)\n```\s*$/;

/** Notes on one opponent's team as Markdown: free text to edit anywhere, then the logged games as JSON. */
export function formatNote(key, note) {
  const [format, species] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  const games = note.games?.length ? `\n\n## Logged games\n\nWritten by Stockvish. Edit the notes above, not this part.\n\n\`\`\`json\n${JSON.stringify(note.games, null, 1)}\n\`\`\`\n` : '\n';
  return `# ${species.split(',').join(', ')}\n\n<!-- stockvish-notes ${JSON.stringify({ key, format })} -->\n\n${(note.text || '').trimEnd()}${games}`;
}

/** {key, note: {text, games}} from a notes file, or null when it isn't one. */
export function parseNote(text) {
  const t = text.replace(/\r\n?/g, '\n');
  const tag = NOTE_TAG.exec(t);
  if (!tag) return null;
  try {
    const { key } = JSON.parse(tag[1]);
    if (typeof key !== 'string' || !key.includes(':')) return null;
    let body = t.slice(tag.index + tag[0].length);
    const g = GAMES.exec(body);
    const games = g ? JSON.parse(g[1]) : [];
    if (g) body = body.slice(0, g.index);
    return { key, note: { text: body.trim(), games: Array.isArray(games) ? games : [] } };
  } catch { return null; }
}

/** A name that is safe as a file name on every system. */
export function fileName(name) {
  const s = name.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 120);
  return !s || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s) ? `_${s}` : s;
}

const LINK = /#(pos=[\w-]+|game=[\w-]+\/[01]\/\d+)$/;
const REPLAY_URL = /^(?:https?:\/\/)?replay\.pokemonshowdown\.com\/([a-z0-9]+-\d+(?:-[a-z0-9]+)?)(?:\.json|\.log|\.html)?\/?(?:[?#].*)?$/i;
const isLog = t => /^\|(player|start|gametype|tier|j|t:|inactive|init|title)\|/m.test(t) && /^\|turn\|1\s*$/m.test(t);

/** The battle log in a Showdown replay page ("Download replay"). */
function logFromHtml(html) {
  const m = /<script[^>]*class=["'][^"']*battle-log-data[^"']*["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  return m ? m[1].replace(/<\\\//g, '</').trim() : '';
}

/**
 * What some text is: {kind: 'position', hash} | {kind: 'replay', source} | {kind: 'teams', teams} | null.
 * `source` is what the app's import box takes: a replay link or a battle log.
 */
export function classify(text) {
  const t = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!t) return null;
  if (!t.includes('\n')) {
    const link = LINK.exec(t);
    if (link) return { kind: 'position', hash: `#${link[1]}` };
    const url = REPLAY_URL.exec(t);
    if (url) return { kind: 'replay', source: `https://replay.pokemonshowdown.com/${url[1]}` };
  }
  if (t.startsWith('{')) {
    try {
      const d = JSON.parse(t);
      if (d.app === 'stockvish' && LINK.test(d.link)) return { kind: 'position', hash: d.link.slice(d.link.indexOf('#')) };
      if (typeof d.log === 'string' && isLog(d.log)) return { kind: 'replay', source: d.log };
      if (Array.isArray(d.log) && isLog(d.log.join('\n'))) return { kind: 'replay', source: d.log.join('\n') };
    } catch { /* not JSON */ }
    return null;
  }
  if (/<(!doctype|html|script|meta)/i.test(t.slice(0, 2000))) {
    const log = logFromHtml(t);
    return isLog(log) ? { kind: 'replay', source: log } : null;
  }
  if (isLog(t)) return { kind: 'replay', source: t };
  if (/^\s*- ?\S/m.test(t) && /^(Ability:|EVs:|.+ @ .+)/m.test(t)) return { kind: 'teams', teams: parseTeams(t) };
  return null;
}

export const formatPosition = (hash, title) => JSON.stringify({ app: 'stockvish', kind: 'position', title, link: hash }, null, 2) + '\n';

/** Players, format and a file name for a battle log. */
export function describeLog(log) {
  const player = p => new RegExp(`^\\|player\\|${p}\\|([^|\\n]+)`, 'm').exec(log)?.[1].trim() || p;
  const at = Number(/^\|t:\|(\d+)/m.exec(log)?.[1]) * 1000;
  const date = new Date(at || Date.now()).toISOString().slice(0, 10);
  const tier = /^\|tier\|(.+)$/m.exec(log)?.[1].trim() || '';
  const title = `${player('p1')} vs ${player('p2')}`;
  return { title, tier, baseName: fileName(`${date} ${title}`) };
}
