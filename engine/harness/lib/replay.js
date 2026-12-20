'use strict';
// Replays a Showdown input log (battle.inputLog: ">start", ">player", ">p1 ...", ">p2 ...") and calls back at every
// decision with the battle, the deciding side and its request, before the recorded choice is applied.
const {Battle, extractChannelMessages} = require('./sd');

/** Incremental per-side views of battle.log (channel 1 = p1, 2 = p2, 0 = spectator). */
class SideLogs {
  constructor(battle) {
    this.battle = battle;
    this.pos = 0;
    this.lines = {p1: [], p2: [], spectator: []};
  }
  sync() {
    const b = this.battle;
    if (this.pos >= b.log.length) return this;
    const chunk = b.log.slice(this.pos).join('\n');
    this.pos = b.log.length;
    const ch = extractChannelMessages(chunk, [0, 1, 2]);
    this.lines.p1.push(...ch[1]);
    this.lines.p2.push(...ch[2]);
    this.lines.spectator.push(...ch[0]);
    return this;
  }
  get(side) { this.sync(); return this.lines[side]; }
}

function parseInputLog(inputLog) {
  let start = null;
  const players = {};
  const choices = [];
  for (const line of inputLog) {
    if (line.startsWith('>start ')) start = JSON.parse(line.slice(7));
    else if (line.startsWith('>player ')) {
      const rest = line.slice(8);
      const sp = rest.indexOf(' ');
      players[rest.slice(0, sp)] = JSON.parse(rest.slice(sp + 1));
    } else if (/^>p[12] /.test(line)) choices.push({side: line.slice(1, 3), choice: line.slice(4)});
    else if (line.startsWith('>tiebreak')) choices.push({side: null, choice: 'tiebreak'});
  }
  return {start, players, choices};
}

function byIndex(choice, request) {
  if (!request || !request.active) return null;
  let slot = 0;
  return choice.split(', ').map(part => {
    const i = slot++;
    const m = /^move ([a-z0-9]+)(.*)$/.exec(part);
    if (!m || /^\d+$/.test(m[1]) || !request.active[i]) return part;
    const k = request.active[i].moves.findIndex(x => x.id === m[1]);
    if (k < 0) return part;
    const rest = request.active[i].moves[k].target ? m[2] : m[2].replace(/^ [-+]?\d+/, '');
    return `move ${k + 1}${rest}`;
  }).join(', ');
}

/** onDecision(battle, sideId, request, sideLogs, choice) may return false to stop. Returns the battle. */
function replay(inputLog, onDecision, opts = {}) {
  const {start, players, choices} = parseInputLog(inputLog);
  const battle = new Battle({formatid: start.formatid, seed: start.seed, ...(opts.battleOpts || {}),
    p1: players.p1, p2: players.p2});
  const logs = new SideLogs(battle);
  for (const {side, choice} of choices) {
    if (battle.ended) break;
    if (side === null) { battle.tiebreak(); continue; }
    const s = battle.getSide(side);
    if (onDecision && onDecision(battle, side, s.activeRequest, logs, choice) === false) break;
    if (!battle.choose(side, choice)) {
      // Showdown logs locked moves by name ("move electroshot"), but a locked move chosen by name in doubles asks
      // for a target; by index it does not. Retry with move names mapped to request indices.
      s.clearChoice();
      const alt = byIndex(choice, s.activeRequest);
      if (!alt || !battle.choose(side, alt)) {
        throw new Error(`replay: choice rejected ${side} "${choice}": ${s.choice.error}`);
      }
    }
  }
  logs.sync();
  return {battle, logs};
}

module.exports = {SideLogs, parseInputLog, replay};
