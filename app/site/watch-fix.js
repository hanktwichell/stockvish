/*
 * The form to correct a turn of a watched match (watch.js): what the screen showed when the turn started, and what
 * both sides did in it. It gives back only what was changed (Fix in src/engine/watch-fix.ts).
 */
const WatchFix = (() => {
  const STATS = [['atk', 'Atk'], ['def', 'Def'], ['spa', 'SpA'], ['spd', 'SpD'], ['spe', 'Spe'], ['accuracy', 'Acc.'], ['evasion', 'Eva.']];
  const EFFECTS = [['protect', 'Protected itself last turn'], ['taunt', 'Taunted'], ['encore', 'Encored'], ['substitute', 'Behind a Substitute'], ['confused', 'Confused'], ['drowsy', 'Drowsy'], ['seeded', 'Seeded'], ['salted', 'Salt cured']];
  // app.js, which has these lists, comes after this file. The screen has one sign for both kinds of poison.
  const statuses = () => STATUSES.filter(([k]) => k !== 'tox'), weathers = () => WEATHERS.slice(0, 5);
  const SCREENS = [['reflect', 'Reflect'], ['lightScreen', 'Light Screen'], ['auroraVeil', 'Aurora Veil']];
  const SIDES = ['Left', 'Right'];
  const options = (list, on) => list.map(([v, l]) => `<option value="${esc(String(v))}"${String(v) === String(on ?? '') ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const num = (name, v, max, label, min = 0) => `<input type="number" class="mini" name="${name}" min="${min}" max="${max}" value="${v}" aria-label="${esc(label)}">`;
  const tick = (name, on, label) => `<label class="checkbox"><input type="checkbox" name="${name}"${on ? ' checked' : ''}>${label}</label>`;
  const dot = side => `<span class="watch-dot ${side ? 'right' : 'left'}">${SIDES[side]}</span>`;

  // ---- how things stood ----

  /** One Pokémon as the form shows it, and as it's compared with afterwards. */
  function monOf(e, side, i) {
    const m = e.state.sides[side].mons[i], f = m.fx;
    return { side, i, species: e.shown[side][i].species, slot: m.slot, hp: m.hp, status: m.status === 'tox' ? 'psn' : m.status, fainted: m.fainted, mega: m.mega, gone: m.gone, boosts: Object.fromEntries(STATS.map(([k]) => [k, f.boosts[k] || 0])), effects: Object.fromEntries(EFFECTS.map(([k]) => [k, !!f[k]])), last: f.last };
  }
  const timerAt = (e, key, side) => e.state.timers.find(t => t.key === key && t.side === side);

  function monHtml(m, menu, first) {
    const n = `m${m.side}${m.i}`, on = m.slot !== null, own = menu.mons[m.i] || { stone: false };
    const who = !on ? `<b class="fix-name">${esc(m.species)}</b>`
      : menu.open ? `<input class="fix-name" name="${n}-who" list="species-list" autocomplete="off" value="${esc(m.species)}" aria-label="${SIDES[m.side]} side, who is out">`
      : `<select class="fix-name" name="${n}-who" aria-label="${SIDES[m.side]} side, who is out">${options(menu.mons.map(x => [x.species, x.species]), m.species)}</select>`;
    const more = on && !first;
    return `<div class="fix-mon${on ? '' : ' bench'}">${showdownSprite(m.species)}<div>
      <div class="fix-line">${who} ${num(`${n}-hp`, m.hp, 100, `${m.species}: HP in percent`)}% <select name="${n}-status" aria-label="${esc(m.species)}: status">${options(statuses(), m.status)}</select></div>
      <div class="fix-line small">${on ? '' : tick(`${n}-fainted`, m.fainted, 'Fainted')}${own.stone ? tick(`${n}-mega`, m.mega, 'Mega Evolved') : ''}${tick(`${n}-gone`, m.gone, 'Item used up')}</div>
      ${more ? `<details class="small"${Object.values(m.boosts).some(Boolean) || Object.values(m.effects).some(Boolean) ? ' open' : ''}><summary>Stat changes and effects</summary>
        <div class="fix-stats">${STATS.map(([k, l]) => `<label>${l}${num(`${n}-b-${k}`, m.boosts[k], 6, `${m.species}: ${l}`, -6)}</label>`).join('')}</div>
        <div class="fix-line">${EFFECTS.filter(([k]) => k !== 'encore' || m.last).map(([k, l]) => tick(`${n}-e-${k}`, m.effects[k], l)).join('')}</div></details>` : ''}
    </div></div>`;
  }
  function fieldHtml(e) {
    const sky = timerAt(e, 'weather', null), ground = timerAt(e, 'terrain', null), left = (key, side) => timerAt(e, key, side)?.left || 0;
    const both = (key, label) => `<div class="fix-line"><span class="fix-what">${label}</span> ${[0, 1].map(s => `<label>${SIDES[s]} ${num(`t-${key}-${s}`, left(key, s), 8, `${label}, ${SIDES[s].toLowerCase()} side: turns left`)}</label>`).join('')}</div>`;
    const screens = SCREENS.some(([k]) => left(k, 0) || left(k, 1));
    return `<fieldset class="fix-field"><legend>Field, with turns left</legend>
      <div class="fix-line"><span class="fix-what">Weather</span> <select name="t-weather" aria-label="Weather">${options(weathers(), sky?.what)}</select> ${num('t-weather-left', sky?.left || 5, 8, 'Weather: turns left', 1)}</div>
      <div class="fix-line"><span class="fix-what">Terrain</span> <select name="t-terrain" aria-label="Terrain">${options(TERRAINS, ground?.what)}</select> ${num('t-terrain-left', ground?.left || 5, 8, 'Terrain: turns left', 1)}</div>
      <div class="fix-line"><span class="fix-what">Trick Room</span> ${num('t-trickRoom', left('trickRoom', null), 8, 'Trick Room: turns left')}</div>
      ${both('tailwind', 'Tailwind')}
      <details class="small"${screens ? ' open' : ''}><summary>Screens</summary>${SCREENS.map(([k, l]) => both(k, l)).join('')}</details></fieldset>`;
  }

  // ---- what they did ----

  const doneOf = d => (!d || d.kind === 'unknown' ? '' : d.kind === 'cant' ? 'cant' : d.kind === 'switch' ? `switch:${d.to}` : `move:${d.move}`);
  function playHtml(m, e, menu, d) {
    const n = `p${m.side}${m.i}`, mon = menu[m.side].mons[m.i] || { moves: [] }, moves = mon.moves.map(x => [`move:${x.id}`, x.name]);
    // A move that isn't on the sheet, or that nobody uses, was read all the same.
    if (d?.kind === 'move' && !moves.some(([v]) => v === doneOf(d))) moves.push([doneOf(d), d.move]);
    const bench = e.shown[m.side].filter(x => x.slot === null && !x.fainted).map(x => [`switch:${x.species}`, `Switch to ${x.species}`]);
    if (d?.kind === 'switch' && !bench.some(([v]) => v === doneOf(d))) bench.push([doneOf(d), `Switch to ${d.to}`]);
    const aims = [...e.shown[1 - m.side].map(x => [x, 1 - m.side]), ...e.shown[m.side].map(x => [x, m.side])].filter(([x, s]) => x.slot !== null && !(s === m.side && x.species === m.species));
    return `<div class="fix-play" data-play="${n}"><b>${esc(m.species)}</b><div class="fix-line">
      <select name="${n}" aria-label="What ${esc(m.species)} did"><option value="">Not known</option><optgroup label="Moves">${options(moves, doneOf(d))}</optgroup>${bench.length ? `<optgroup label="Switches">${options(bench, doneOf(d))}</optgroup>` : ''}<option value="cant"${d?.kind === 'cant' ? ' selected' : ''}>Couldn’t move</option></select>
      <label class="fix-aim">at <select name="${n}-at" aria-label="${esc(m.species)}: aimed at"><option value="">Not known</option>${options(aims.map(([x, s]) => [`${s}:${x.species}`, s === m.side ? `${x.species} (partner)` : x.species]), d?.target ? `${d.target.side}:${d.target.species}` : '')}</select></label>
      ${mon.stone && !m.mega ? `<span class="fix-mega">${tick(`${n}-mega`, d?.mega, 'Mega Evolved')}</span>` : ''}</div></div>`;
  }

  /**
   * Opens the form in `box`. `e`: the turn; `did`: what is known of its plays, or null when nothing can be said about
   * them yet; `first`: the start of a game seen from its first turn. `save` gets the correction and who was really
   * out, by place on the screen.
   */
  function open(box, { e, menu, did, gap, first, fixed, canJoin, plays, save, join, back, close }) {
    const mons = [0, 1].map(side => e.shown[side].flatMap((m, i) => (m.seen ? [monOf(e, side, i)] : [])).sort((a, b) => (a.slot ?? 9) - (b.slot ?? 9)));
    const acting = did && e.boards ? [0, 1].map(side => mons[side].filter(m => m.slot !== null && !m.fainted)) : null;
    const didOf = m => did.find(d => d.side === m.side && d.species === m.species);
    box.innerHTML = `<form class="fix"><h3 tabindex="-1">Correct turn ${e.turn}</h3>
      <h4>When the turn started</h4>
      <div class="two-col">${mons.map((list, side) => `<div>${dot(side)}${list.map(m => monHtml(m, menu[side], first)).join('')}</div>`).join('')}</div>
      ${fieldHtml(e)}
      <h4>What they did in turn ${e.turn}</h4>
      ${acting ? `<div class="two-col fix-plays">${acting.map((list, side) => `<div>${dot(side)}${list.map(m => playHtml(m, e, menu, didOf(m))).join('')}</div>`).join('')}</div>`
        : `<p class="muted small">${did ? 'The game was over.' : gap ? 'Part of this turn wasn’t watched. Wind the video back to its start and watch it through.' : 'You can fill this in once the next turn has been read.'}</p>`}
      <p class="fix-says error small" role="alert"></p>
      <div class="row wrap"><button class="primary">Save</button><button type="button" data-do="close">Cancel</button>
        ${fixed ? '<button type="button" class="small" data-do="back">Take my corrections back</button>' : ''}
        ${canJoin ? '<button type="button" class="small" data-do="join" title="The screen was caught in the middle of the turn before">This wasn’t a new turn</button>' : ''}</div></form>`;
    const form = $('form', box), at = name => form.elements.namedItem(name);
    const aims = () => {
      for (const p of $$('[data-play]', form)) {
        const n = p.dataset.play, v = at(n).value, move = v.startsWith('move:') && menu[n[1]].mons[n.slice(2)]?.moves.find(x => x.id === v.slice(5));
        $('.fix-aim', p).classList.toggle('hidden', !move?.aim);
        $('.fix-mega', p)?.classList.toggle('hidden', !v.startsWith('move:'));
      }
    };
    aims();
    form.addEventListener('change', aims);
    for (const b of $$('[data-do]', form)) b.onclick = () => ({ close, back, join })[b.dataset.do]();
    form.onsubmit = async ev => {
      ev.preventDefault();
      const says = $('.fix-says', form), r = read();
      if (r.error) { says.textContent = r.error; return; }
      if (!r.fix && !r.who.length) { close(); return; }
      $('.primary', form).disabled = true;
      const why = await save(r);
      if (why) { says.textContent = why; $('.primary', form).disabled = false; }
    };
    const heading = $('h3', form);
    const start = plays && $('.fix-plays select', form);
    (start || heading).focus({ preventScroll: true });
    (start || heading).scrollIntoView({ block: 'center' });

    function read() {
      const fix = {}, who = [], out = [];
      for (const m of mons.flat()) {
        const n = `m${m.side}${m.i}`, f = {}, check = k => at(`${n}-${k}`), name = check('who')?.value.trim();
        if (check('who') && toID(name) !== toID(m.species)) {
          const species = menu[m.side].open ? S.speciesNames?.get(toID(name)) : name;
          if (!species) return { error: `No Pokémon is called “${name}”.` };
          if (mons[m.side].some(x => x.slot !== null && x !== m && at(`m${x.side}${x.i}-who`).value.trim() === species)) return { error: `${species} can’t be out twice.` };
          who.push({ side: m.side, slot: m.slot, species });
          f.species = species;
        }
        const hp = Math.round(Number(check('hp').value));
        if (!(hp >= 0 && hp <= 100)) return { error: `${m.species}: HP goes from 1 to 100%.` };
        if (check('fainted') && check('fainted').checked !== m.fainted) f.fainted = check('fainted').checked;
        const down = f.fainted ?? m.fainted;
        if (!down && (hp !== m.hp || f.fainted === false)) { if (!hp) return { error: m.slot === null ? `${m.species} has 0%: tick “Fainted”, or give its HP.` : `${m.species} is out, so it has at least 1% left.` }; f.hp = hp; }
        if (!down && check('status').value !== m.status) f.status = check('status').value;
        for (const k of ['mega', 'gone']) if (check(k) && check(k).checked !== m[k]) f[k] = check(k).checked;
        if (check('b-atk')) {
          const boosts = Object.fromEntries(STATS.map(([k]) => [k, Number(check(`b-${k}`).value) || 0]));
          if (STATS.some(([k]) => boosts[k] !== m.boosts[k])) f.boosts = boosts;
          const effects = Object.fromEntries(EFFECTS.filter(([k]) => check(`e-${k}`) && check(`e-${k}`).checked !== m.effects[k]).map(([k]) => [k, check(`e-${k}`).checked]));
          if (Object.keys(effects).length) f.effects = effects;
        }
        if (Object.keys(f).some(k => k !== 'species')) out.push({ side: m.side, species: m.species, ...f });
      }
      if (out.length) fix.mons = out;
      const turns = name => Math.max(0, Math.min(8, Math.round(Number(at(name).value)) || 0)), timers = e.state.timers.filter(t => t.key === 'gravity');
      for (const key of ['weather', 'terrain']) if (at(`t-${key}`).value) timers.push({ key, side: null, what: at(`t-${key}`).value, left: turns(`t-${key}-left`) });
      timers.push({ key: 'trickRoom', side: null, what: '', left: turns('t-trickRoom') });
      for (const [key] of [['tailwind'], ...SCREENS]) for (const side of [0, 1]) timers.push({ key, side, what: '', left: turns(`t-${key}-${side}`) });
      const now = timers.filter(t => t.left), text = l => l.map(t => [t.key, t.side, t.what, t.left].join()).sort().join(';');
      if (text(now) !== text(e.state.timers)) fix.timers = now;
      if (acting) {
        const list = acting.flat().map(m => {
          const n = `p${m.side}${m.i}`, v = at(n).value, [kind, id] = v.split(/:(.*)/), was = didOf(m), d = { side: m.side, species: who.find(w => w.side === m.side && w.slot === m.slot)?.species || m.species, kind: kind || 'unknown' };
          if (kind === 'switch') d.to = id;
          if (kind === 'move') {
            d.move = id;
            if (at(`${n}-mega`)?.checked) d.mega = true;
            const aim = !$(`[data-play="${n}"] .fix-aim`, form).classList.contains('hidden') && at(`${n}-at`).value;
            if (aim) d.target = { side: Number(aim[0]), species: aim.slice(2) };
          }
          const same = d.species === m.species && doneOf(was) === v && !!was?.mega === !!d.mega && (was?.target?.species || '') === (d.target?.species || '') && (was?.target?.side ?? '') === (d.target?.side ?? '');
          return same ? null : d;
        }).filter(Boolean);
        if (list.length) fix.plays = list;
      }
      return { fix: Object.keys(fix).length ? fix : null, who };
    }
  }
  return { open };
})();
