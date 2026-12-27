/*
 * The guided review of a match on video ("Watch"): the turns that cost one side the most, one at a time. You choose
 * first and then see what was better (src/engine/guided.ts). The video stands at the turn, and everything that would
 * give the answer away is out of sight until the end. The questions are app.js's, as after a Showdown game.
 */
const WatchCoach = (() => {
  const SLIPS = ['miss', 'mistake', 'blunder'], KEY = 5, MATCH_KEY = 8;

  /**
   * `h`, from watch.js: `games` of the match, {no, turns, flipped, won, key, now}, where `flipped` means that the players
   * sit the other way round than in the one that's shown (`now`); `mark(on, say, list)` marks the ones still open, `after(e)`, `boards(e)`,
   * `at(e)` shows a turn, `position(e, side)` keeps it as a puzzle, and `close(full)`.
   */
  function open(box, h) {
    let on = true;
    const quit = full => { on = false; box.replaceChildren(); h.close(full); };
    const page = html => { box.innerHTML = `<div class="review guided">${html}</div>`; };
    const stop = '<button type="button" class="link small" data-quit>Stop the review</button>', wire = () => { const b = $('[data-quit]', box); if (b) b.onclick = () => quit(false); };
    const n = h.games.length, all = () => n > 1 && $('[name=coach-games]:checked', box)?.value !== 'one';
    page(`<h3 tabindex="-1">Which side were you${n > 1 ? ' in this game' : ''}?</h3><p class="muted small">You play your costliest turns again before seeing what was better. Until then the win chances and marks are hidden.${h.live ? ' Nothing is read from the video meanwhile.' : ''}</p>
      ${n > 1 ? `<div class="row wrap"><label class="radio"><input type="radio" name="coach-games" value="all" checked> All ${n} games of the match</label><label class="radio"><input type="radio" name="coach-games" value="one"> Only this game</label></div>` : ''}
      <div class="row wrap"><button type="button" class="primary" data-side="0">Left side</button><button type="button" class="primary" data-side="1">Right side</button>${stop}</div>`);
    wire();
    for (const b of $$('[data-side]', box)) b.onclick = () => review(Number(b.dataset.side), all() ? h.games : h.games.filter(g => g.now));
    $('h3', box).focus({ preventScroll: true });

    async function review(mine, games) {
      const many = games.length > 1;
      page(`<div class="row wrap"><b>Looking for your costliest turns</b>${stop}</div><div class="progress"><div class="bar"></div><span class="label"></span></div>`);
      wire();
      const progress = $('.progress', box);
      try {
        await h.mark(() => on, (n, all) => { $('.bar', progress).style.width = `${Math.round(100 * n / all)}%`; $('.label', progress).textContent = `Marking the plays: ${n} of ${all}`; }, games.flatMap(g => g.turns));
        if (!on) return;
        // Every turn with the side you were on in its game.
        const own = games.flatMap(game => game.turns.map(e => ({ e, game, side: game.flipped ? 1 - mine : mine }))).flatMap(x => (x.e.marks?.[x.side] ? [{ ...x, mark: x.e.marks[x.side] }] : []));
        const slips = own.filter(x => SLIPS.includes(x.mark.grade)).sort((a, b) => b.mark.cost - a.mark.cost).slice(0, many ? MATCH_KEY : KEY);
        if (!own.length) throw new Error(`The video didn’t show enough of the ${mine ? 'right' : 'left'} side’s plays to review them.`);
        const did = (e, s) => h.after(e).story.did.filter(d => d.side === s), no = x => (many ? { game: x.game.no } : {});
        const turns = await Promise.all(slips.map(async x => ({ turn: x.e.turn, ...no(x), board: (await h.boards(x.e))[x.side], did: did(x.e, x.side), opening: x.e.turn === 1 && x.e.state.fromStart })));
        if (!on) return;
        const g = await runJob('/api/jobs/guided-watch', { format: h.format, ...reviewTime(), ms: Math.max(1500, reviewTime().ms), turns, marks: own.map(x => ({ grade: x.mark.grade, cost: x.mark.cost, ...no(x) })), guessed: slips.some(x => x.e.guessed[x.side]) }, progress, null, () => !on);
        if (!on) return;
        const answers = [], sideOf = game => (game.flipped ? 1 - mine : mine), key = game => `watch:${game.key}:${sideOf(game)}`;
        for (const game of games.filter(game => own.some(x => x.game === game))) Coach.log({
          key: key(game), accuracy: many ? g.accuracies[game.no] : g.accuracy, won: game.won == null ? null : game.won === sideOf(game),
          slips: g.stops.filter(s => !many || s.game === game.no).map(s => ({ turn: s.turn, cost: s.cost, themes: s.themes.map(t => t.text) })),
        });
        const step = i => {
          if (i >= g.stops.length) return finish();
          const s = g.stops[i], { e, side, game } = slips.find(x => x.e.turn === s.turn && (!many || x.game.no === s.game)), theirs = did(e, 1 - side).filter(d => d.kind === 'move' || d.kind === 'switch').map(d => `${d.species}: ${d.kind === 'switch' ? `switch to ${d.to}` : `${d.mega ? 'Mega Evolve + ' : ''}${h.move(d.move)}${d.target ? ` → ${d.target.species}` : ''}`}`);
          h.at(e, side);
          page(`<div class="row wrap"><span class="muted small">Guided review${many ? ' of the match' : ''} · ${i + 1} of ${g.stops.length} · you’re on the ${side ? 'right' : 'left'}</span>${stop}</div><div></div>`);
          wire();
          const p = { id: key(game), side, stop: s, guessed: g.guessed, watched: true, did: theirs, opponent: `the ${side ? 'left' : 'right'} side of a match you watched`, position: h.position(e, side) };
          askStop(box.firstChild.lastChild, s, { game: s.game, did: theirs, guessed: g.guessed, watched: { foes: e.guessed[1 - side], video: h.seek, live: h.live }, next: i + 1 < g.stops.length ? 'Next turn' : 'Finish', onAnswer: ok => { answers.push(ok); keepPuzzle(p, ok); }, onNext: () => step(i + 1) });
          box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
        const finish = () => {
          page(`${guidedEnd(g, answers, 'These turns are now in <b>Your puzzles</b> in the Coach tab, and come back in a few days.', many)}<div class="row"><button type="button" class="primary" data-full>Show every play</button></div>`);
          $('[data-full]', box).onclick = () => quit(true);
          renderMineLabel();
        };
        step(0);
      } catch (err) {
        if (!on) return;
        page(`<p class="error" role="alert">${esc(err.message)}</p>${stop}`);
        wire();
      }
    }
    return { stop: () => { on = false; box.replaceChildren(); } };
  }
  return { open };
})();
