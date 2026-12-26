/*
 * The guided review of a match on video ("Watch"): the turns that cost one side the most, one at a time. You choose
 * first and then see what was better (src/engine/guided.ts). The video stands at the turn, and everything that would
 * give the answer away is out of sight until the end. The questions are app.js's, as after a Showdown game.
 */
const WatchCoach = (() => {
  const SLIPS = ['miss', 'mistake', 'blunder'], KEY = 5;

  /**
   * `h`, from watch.js: `list` the game's turns, `mark(on, say)` marks the ones still open, `after(e)`, `boards(e)`,
   * `at(e)` shows a turn, `position(e, side)` keeps it as a puzzle, `won`, and `close(full)`.
   */
  function open(box, h) {
    let on = true;
    const quit = full => { on = false; box.replaceChildren(); h.close(full); };
    const page = html => { box.innerHTML = `<div class="review guided">${html}</div>`; };
    const stop = '<button type="button" class="link small" data-quit>Stop the review</button>', wire = () => { const b = $('[data-quit]', box); if (b) b.onclick = () => quit(false); };
    page(`<h3 tabindex="-1">Which side were you?</h3><p class="muted small">You play your costliest turns of this game again before seeing what was better. Until then the win chances and marks are hidden.${h.live ? ' Nothing is read from the video meanwhile.' : ''}</p>
      <div class="row wrap"><button type="button" class="primary" data-side="0">Left side</button><button type="button" class="primary" data-side="1">Right side</button>${stop}</div>`);
    wire();
    for (const b of $$('[data-side]', box)) b.onclick = () => review(Number(b.dataset.side));
    $('h3', box).focus({ preventScroll: true });

    async function review(side) {
      page(`<div class="row wrap"><b>Looking for your costliest turns</b>${stop}</div><div class="progress"><div class="bar"></div><span class="label"></span></div>`);
      wire();
      const progress = $('.progress', box), other = side ? 'left' : 'right';
      try {
        await h.mark(() => on, (n, all) => { $('.bar', progress).style.width = `${Math.round(100 * n / all)}%`; $('.label', progress).textContent = `Marking the plays: ${n} of ${all}`; });
        if (!on) return;
        const marks = h.list.map(e => e.marks?.[side]).filter(Boolean), slips = h.list.filter(e => SLIPS.includes(e.marks?.[side]?.grade)).sort((a, b) => b.marks[side].cost - a.marks[side].cost).slice(0, KEY);
        if (!marks.length) throw new Error(`The video didn’t show enough of the ${side ? 'right' : 'left'} side’s plays to review them.`);
        const did = (e, s) => h.after(e).story.did.filter(d => d.side === s), guessed = slips.some(e => e.guessed[side]);
        const turns = await Promise.all(slips.map(async e => ({ turn: e.turn, board: (await h.boards(e))[side], did: did(e, side), opening: e.turn === 1 && e.state.fromStart })));
        if (!on) return;
        const g = await runJob('/api/jobs/guided-watch', { format: h.format, ...reviewTime(), ms: Math.max(1500, reviewTime().ms), turns, marks: marks.map(({ grade, cost }) => ({ grade, cost })), guessed }, progress, null, () => !on);
        if (!on) return;
        const key = `watch:${h.key}:${side}`, answers = [];
        Coach.log({ key, accuracy: g.accuracy, won: h.won == null ? null : h.won === side, slips: g.stops.map(s => ({ turn: s.turn, cost: s.cost, themes: s.themes.map(t => t.text) })) });
        const step = i => {
          if (i >= g.stops.length) return finish();
          const s = g.stops[i], e = slips.find(x => x.turn === s.turn), theirs = did(e, 1 - side).filter(d => d.kind === 'move' || d.kind === 'switch').map(d => `${d.species}: ${d.kind === 'switch' ? `switch to ${d.to}` : `${d.mega ? 'Mega Evolve + ' : ''}${h.move(d.move)}${d.target ? ` → ${d.target.species}` : ''}`}`);
          h.at(e, side);
          page(`<div class="row wrap"><span class="muted small">Guided review · ${i + 1} of ${g.stops.length} · you’re on the ${side ? 'right' : 'left'}</span>${stop}</div><div></div>`);
          wire();
          const p = { id: key, side, stop: s, guessed: g.guessed, watched: true, did: theirs, opponent: `the ${other} side of a match you watched`, position: h.position(e, side) };
          askStop(box.firstChild.lastChild, s, { did: theirs, guessed: g.guessed, watched: { foes: e.guessed[1 - side], video: h.seek, live: h.live }, next: i + 1 < g.stops.length ? 'Next turn' : 'Finish', onAnswer: ok => { answers.push(ok); keepPuzzle(p, ok); }, onNext: () => step(i + 1) });
          box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
        const finish = () => {
          page(`${guidedEnd(g, answers, 'These turns are now in <b>Your puzzles</b> in the Coach tab, and come back in a few days.')}<div class="row"><button type="button" class="primary" data-full>Show every play</button></div>`);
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
