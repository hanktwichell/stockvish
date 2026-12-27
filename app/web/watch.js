/*
 * "Watch": a match on video with an eval bar. The video plays here (a YouTube player, a file, or another tab or
 * window that is shared); a few times a second the page looks at its picture, and when the battle screen holds still
 * its names, HP and conditions are read (battle-image.js), followed turn by turn (/api/watch) and judged by the
 * engine from both sides. In between, the lines the game writes are read as they come and sent with the next screen.
 * Everything happens on this device.
 */
const Watch = (() => {
  /** Milliseconds between looks; how long between two readings that have to agree; how long the engine gets. */
  const TICK = 350, AGREE = 700, DEPTHS = [1500, 4000, 9000];
  /** The engine's workers for the two sides: 0 and 1 belong to the Battle Assistant. */
  const SLOTS = [2, 3];
  const SIDES = ['left', 'right'];

  let src = null, run = 0, timer = null;
  /** How the match stands: the tracker's state and what goes with it. */
  let state = null, met = [[], []], teams = null, script = 'eng', named = [];
  /**
   * Every position judged: {game, turn, t, key, state, met, teams, boards, pastes, shown, guessed, story, score, plays, depth},
   * the engine's plays for both sides (`ranked`) with how likely people are to make them (`human`), and the marks of the
   * plays made from it (`marks`). `story` is of the turn before; `gap`: some of the match before it wasn't watched.
   * `steps` are the readings it came from and `base` how things stood before them, so that a correction by the viewer
   * can be put in and everything after it worked out again; `raw` is its key as it was read.
   * How a game ended is an entry of its own after its last turn (`closing`, `end`), since no screen comes after that:
   * `resume` is how things stand for whatever is read next.
   */
  let entries = [], current = null, game = 0, match = 0;
  /** A reading waiting for a second one that agrees; names nobody fits, in a row; the last frame's looks. */
  let pending = null, misses = 0, still = 0, lastSeen = null, lastRead = 0, reads = 0, busy = false;
  let box = null, lastFind = 0, lastSheet = null, sheetAt = 0, sheetDone = '', triedScripts = -1e9;
  let lastT = null, lastAt = 0, judging = 0;
  /** Looks in a row at a player that is partly scrolled out of sight. */
  let cutOff = 0;
  /** Seconds of the video jumped over since the last turn that was read. */
  let skipped = 0;
  /** What the game has written since `state` was taken, and what is written now, by place. */
  let said = [], writing = {}, news = false;
  /** Readings that changed something since the current turn, for the next one, and how things stood before them. */
  let since = [], base = null;
  /** Corrections: the turn the form is open for, and whether turns are being worked out again. */
  let fixing = null, redoing = false;
  /** The game the viewer is asked about, who won it; and whether the video has run out. */
  let asking = null, ranOut = false;
  /** A guided review that's open (watch-coach.js): nothing is read or judged meanwhile, and no verdict is shown. */
  let coaching = null;
  /** Which team boxes were filled from the video's own sheets, and so may be replaced by it. */
  const auto = [null, null];

  const at = side => $(`#watch-${SIDES[side]}`);
  const texts = () => [at(0).value, at(1).value];
  const say = (text, bad) => { const p = $('#watch-says'); p.textContent = text; p.classList.toggle('error', !!bad); };
  const note = text => { $('#watch-note').textContent = text; };
  const clock = t => { const s = Math.max(0, Math.round(t)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };

  // ---- where the picture comes from ----

  /** The video id (and start) in a YouTube link, or a channel's current stream. */
  function youtube(text) {
    const t = text.trim();
    let id = /^[\w-]{11}$/.test(t) ? t : null, start = 0, channel = null;
    if (!id) {
      let u;
      try { u = new URL(/^https?:/i.test(t) ? t : `https://${t}`); } catch { return null; }
      const host = u.hostname.replace(/^(www|m|music)\./, ''), path = u.pathname.split('/').filter(Boolean);
      if (host === 'youtu.be') id = path[0];
      else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        id = u.searchParams.get('v') || (['live', 'embed', 'shorts', 'v'].includes(path[0]) ? path[1] : null);
        if (path[0] === 'channel') channel = /^UC[\w-]{22}$/.exec(path[1] || '')?.[0] || null;
      } else return null;
      const s = u.searchParams.get('t') || u.searchParams.get('start') || '';
      const p = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(s);
      if (p) start = Number(p[1] || 0) * 3600 + Number(p[2] || 0) * 60 + Number(p[3] || 0);
    }
    if (!/^[\w-]{11}$/.test(id || '')) return channel ? { channel } : { bad: true };
    return { id, start };
  }

  function stop() {
    run++;
    clearInterval(timer); timer = null;
    src?.close?.();
    src = null; box = null; cutOff = 0; hinted = false; lastSeen = null; writing = {}; lastSheet = null; sheetDone = ''; triedScripts = -1e9; busy = false; judging++;
    $('#watch-video').replaceChildren();
    $('#watch-ask').classList.add('hidden');
    if (auto[0] || auto[1]) for (const side of [0, 1]) if (auto[side] && at(side).value === auto[side]) fill(side, '', '');
    startOver();
  }
  /** Forget the match, not the video. */
  function startOver() {
    state = null; met = [[], []]; teams = null; named = []; said = []; entries = []; current = null; game = 0; pending = null; misses = 0; reads = 0; still = 0; lastT = null; skipped = 0; judging++; since = []; base = null; match = 0; asking = null; ranOut = false;
    closeFix(); closeCoach();
    $('#watch-who').classList.add('hidden');
    note(''); heard('');
    draw();
  }

  function begin(source) {
    src = source;
    TeamImage.hold(true);
    script = localStorage.getItem('vgc.watchScript') || 'eng';
    if (!TeamImage.SCRIPTS.includes(script)) script = 'eng';
    // The text reader takes a moment to load: have it ready for the first battle screen.
    Promise.all([TeamImage.reader(script), TeamImage.reader('eng', true)]).catch(e => say(e.message, true));
    timer = setInterval(tick, TICK);
    $('#watch-stage').scrollIntoView({ block: 'start' });
  }
  function ready() {
    if (!fmt().champions) { say('Watching works for Pokémon Champions. Choose one of its regulations at the top first.', true); return false; }
    stop(); say(''); note('');
    $('#watch-stage').classList.remove('hidden');
    return true;
  }

  function openFile(file) {
    if (!ready()) return;
    const v = document.createElement('video'), url = URL.createObjectURL(file);
    v.controls = true; v.playsInline = true; v.src = url;
    v.addEventListener('error', () => say('This browser can’t play that file. MP4 (H.264) and WebM work nearly everywhere.', true));
    $('#watch-video').append(v);
    begin({ kind: 'file', video: v, time: () => v.currentTime, seek: t => { v.currentTime = t; }, pause: () => v.pause(), playing: () => !v.paused && !v.ended, done: () => v.ended, rate: () => v.playbackRate, close: () => { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); } });
    v.play().catch(() => { /* waits for the play button */ });
  }

  function openLink(text) {
    const link = youtube(text);
    if (!link || link.bad) { say(link ? 'No video in that link. Open the video or the stream itself on YouTube and copy its link.' : 'That isn’t a YouTube link. For other sites, open the video in another tab and use “Share another tab or window”.', true); return; }
    if (!ready()) return;
    const f = document.createElement('iframe'), q = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0', origin: location.origin, ...(link.start ? { start: String(link.start) } : {}) });
    f.src = link.id ? `https://www.youtube.com/embed/${link.id}?${q}` : `https://www.youtube.com/embed/live_stream?channel=${link.channel}&${q}`;
    f.title = 'YouTube video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    $('#watch-video').append(f);
    // The player's own messages tell the time, for the history and for going back to a turn.
    const info = { time: null, at: 0, playing: false, rate: 1 };
    const tell = msg => f.contentWindow?.postMessage(JSON.stringify({ id: 'watch', channel: 'widget', ...msg }), 'https://www.youtube.com');
    const hear = e => {
      if (e.source !== f.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.event === 'onError') say('YouTube won’t play this video inside another page. Open it in another tab and use “Share another tab or window”.', true);
      const i = d.info;
      if (!i || typeof i !== 'object') return;
      if (typeof i.currentTime === 'number') { info.time = i.currentTime; info.at = performance.now(); }
      if (typeof i.playerState === 'number') { info.playing = i.playerState === 1; info.done = i.playerState === 0; }
      if (typeof i.playbackRate === 'number') info.rate = i.playbackRate;
    };
    addEventListener('message', hear);
    f.addEventListener('load', () => { tell({ event: 'listening' }); setTimeout(() => tell({ event: 'command', func: 'addEventListener', args: ['onError'] }), 500); });
    const time = () => (info.time === null ? null : info.time + (info.playing ? (performance.now() - info.at) / 1000 * info.rate : 0));
    const source = { kind: 'youtube', frame: f, video: null, time, seek: t => tell({ event: 'command', func: 'seekTo', args: [t, true] }), pause: () => tell({ event: 'command', func: 'pauseVideo', args: [] }), playing: () => info.playing, done: () => !!info.done, rate: () => info.rate, close: () => { removeEventListener('message', hear); source.track?.stop(); } };
    begin(source);
    if (!navigator.mediaDevices?.getDisplayMedia) say('This browser can’t share a tab with the page, so there is no eval bar here. Chrome or Edge on a computer can.', true);
    else $('#watch-ask').classList.remove('hidden');
  }

  /** Ask for a tab or window, and play it into a video element the page can read. */
  async function capture(own) {
    const mark = `watch-${Math.random().toString(36).slice(2)}`;
    navigator.mediaDevices.setCaptureHandleConfig?.({ handle: mark, permittedOrigins: [location.origin] });
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', frameRate: { ideal: 10 } }, audio: false, ...(own ? { preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' } : {}) });
    const track = stream.getVideoTracks()[0], v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = stream;
    const self = track.getCaptureHandle?.()?.handle === mark;
    return { track, video: v, self };
  }
  const refused = e => (e.name === 'NotAllowedError' ? 'Nothing was shared, so there is no eval bar. Press the button to try again.' : `Sharing didn’t work: ${e.message}`);

  /**
   * The eval bar for a YouTube player: this tab is shared, cut down to the player where the browser can. Neither the
   * cutting nor the first picture is waited for, because both can stall while nothing on the page moves.
   */
  let starting = false;
  async function startYoutube() {
    const mine = run, s = src;
    if (s?.kind !== 'youtube' || starting) return;
    starting = true;
    let got;
    try { got = await capture(true); } catch (e) { if (mine === run) say(refused(e), true); return; } finally { starting = false; }
    if (mine !== run) { got.track.stop(); return; }
    const { track, video: v } = got;
    s.track?.stop();
    Object.assign(s, { video: v, track, crop: null, cropped: false, loose: !got.self });
    box = null;
    v.play().catch(() => { /* it plays when there is a picture */ });
    if (got.self) {
      // By its place on the page, until the browser says the picture is only the player.
      const ratio = () => v.videoWidth / v.videoHeight, page = () => innerWidth / innerHeight;
      const byPlace = () => {
        if (Math.abs(page() - 16 / 9) > 0.1 && Math.abs(ratio() - 16 / 9) < 0.02) return null;
        const r = s.frame.getBoundingClientRect(), k = v.videoWidth / innerWidth;
        return { x: r.left * k, y: r.top * k, w: r.width * k, h: r.height * k };
      };
      s.crop = byPlace;
      if (window.CropTarget && track.cropTo) {
        let cut = true;
        CropTarget.fromElement($('#watch-video')).then(t => cut && track.cropTo(t)).then(() => { if (!cut) return; s.crop = null; s.cropped = true; box = null; }, () => { /* its place it is */ });
        // Now and then no picture follows a cut (seen on busy machines): then the whole tab after all.
        setTimeout(() => {
          if (mine !== run || s.track !== track || v.videoWidth) return;
          cut = false; s.crop = byPlace; s.cropped = false;
          track.cropTo(null).catch(() => {});
        }, 2500);
      }
    }
    track.addEventListener('ended', () => { if (mine !== run || s.track !== track) return; s.video = null; $('#watch-ask').classList.remove('hidden'); note('Sharing stopped.'); });
    $('#watch-ask').classList.add('hidden');
    say(''); draw();
    setTimeout(() => {
      if (mine !== run || s.track !== track || v.videoWidth) return;
      say('No picture has come from this tab yet. Start the video and keep all of it in sight, or press “Start the eval bar” again.', true);
      $('#watch-ask').classList.remove('hidden');
      v.addEventListener('loadeddata', () => { if (mine === run && s.track === track) { say(''); $('#watch-ask').classList.add('hidden'); } }, { once: true });
    }, 5000);
  }
  async function openWindow() {
    if (!navigator.mediaDevices?.getDisplayMedia) { say('This browser can’t share a tab or window with the page. Chrome, Edge and Firefox on a computer can.', true); return; }
    if (!fmt().champions) { ready(); return; }
    let got;
    try { got = await capture(false); } catch (e) { say(refused(e), true); return; }
    if (got.self) { got.track.stop(); say('That was this tab. Choose the tab or window the video is in.', true); return; }
    if (!ready()) { got.track.stop(); return; }
    const v = got.video, t0 = performance.now(), mine = run;
    $('#watch-video').append(v);
    got.track.addEventListener('ended', () => { if (mine === run) note('Sharing stopped.'); });
    begin({ kind: 'share', video: v, loose: true, time: () => (performance.now() - t0) / 1000, seek: null, playing: () => true, rate: () => 1, close: () => got.track.stop() });
    v.play().catch(() => {});
    say('Keep this page in sight beside the video: browsers slow down pages that are hidden.');
  }

  /** The video's picture now, as a canvas that stays as it is. */
  const spare = [];
  function grab() {
    const v = src.video, k = Math.min(1, 2560 / v.videoWidth), c = spare.pop() || document.createElement('canvas');
    const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    c.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0, w, h);
    return c;
  }
  const give = c => { if (spare.length < 2) spare.push(c); };

  // ---- looking ----

  const wholeOf = c => ({ x: 0, y: 0, w: c.width, h: c.height });
  /** The battle screen in this frame, wherever it was last, or filling the picture, or (now and then) anywhere. */
  function search(c) {
    const crop = src.crop?.(), whole = crop || wholeOf(c);
    // A player that is partly scrolled away would put everything in the wrong place.
    if ((src.cropped || crop) && (Math.abs(whole.w / whole.h - 16 / 9) > 0.04 || whole.x < -2 || whole.y < -2 || whole.x + whole.w > c.width + 2 || whole.y + whole.h > c.height + 2)) { cutOff++; return null; }
    if (cutOff) { cutOff = 0; if (hinted) { hinted = false; heard(''); draw(); } }
    const seen = (box && BattleImage.look(c, box)) || BattleImage.look(c, whole);
    if (seen) { box = seen.box; return seen; }
    if (crop || performance.now() - lastFind < 4000) return null;
    lastFind = performance.now();
    const found = BattleImage.find(c);
    if (!found) return null;
    box = found;
    return BattleImage.look(c, found);
  }
  const alike = (a, b) => !!a && !!b && a.view === b.view && a.slots.every((s, i) => !s === !b.slots[i] && (!s || (s.status === b.slots[i].status && Math.abs((s.bar ?? 0) - (b.slots[i].bar ?? 0)) < 0.02)));

  async function tick() {
    if (!src?.video || busy || redoing || coaching || src.video.readyState < 2 || !src.video.videoWidth || document.hidden && src.kind !== 'share') return;
    const now = performance.now(), t = src.time(), playing = src.playing();
    let idle = false; // paused, and all read
    if (t !== null) {
      if (lastT !== null && src.seek && Math.abs(t - lastT - (playing ? (now - lastAt) / 1000 * src.rate() : 0)) > 2.5) jumped(t);
      else if (!playing && t === lastT && still > 3 && !pending && reads > (misses || !current ? 12 : 3)) {
        // Its picture can still change: after a jump it may take a while to load.
        if (now - lastAt < 1000) return;
        idle = true;
      }
      lastT = t; lastAt = now;
    }
    if (ranOut !== !!src.done?.()) { ranOut = !ranOut; draw(); }
    const c = grab(), mine = run;
    busy = true;
    try {
      const seen = search(c);
      // Half a picture isn't read. Right after a scroll one old one may still come, so the hint waits for a second.
      if (cutOff) { still = 0; lastSeen = null; pending = null; if (cutOff > 1) hint(); return; }
      const wrote = await listen(c);
      if (mine !== run) return;
      if (news) { news = false; if (await conclude(t ?? now / 1000) && mine !== run) return; }
      if (!seen) { still = 0; lastSeen = null; pending = null; if (!wrote) await sheet(c); return; }
      still = alike(seen, lastSeen) ? still + 1 : 0;
      if (!still) { reads = 0; pending = null; }
      lastSeen = seen;
      const gap = pending || misses ? AGREE : reads < 6 ? 1500 : 5000;
      if (still < 1 || idle || (reads && now - lastRead < gap)) return;
      lastRead = now; reads++;
      if (!current) status('Reading the battle');
      const reading = await BattleImage.read(c, seen, script);
      if (mine !== run) return;
      const a = await ask(reading);
      if (mine === run) await take(a, reading, t ?? (now - 0) / 1000, c, seen);
    } catch (e) {
      if (mine === run) note(e.message);
    } finally {
      give(c);
      if (mine === run) busy = false;
    }
  }
  /** Read what the game has written, if that's new. Returns whether anything is written. */
  async function listen(c) {
    const at = box || src.crop?.() || wholeOf(c), found = BattleImage.written(c, at), mine = run, now = {};
    const fresh = found.filter(f => { now[f.at] = f.mark; return !BattleImage.sameLines(f.mark, writing[f.at]); }), before = writing;
    writing = now;
    if (!fresh.length) return found.length > 0;
    const lines = await BattleImage.words(c, at, fresh, script);
    if (mine !== run) return true;
    for (const w of lines) {
      if (!before[w.at || '']) w.gap = true;
      said.push(w);
      if (said.length > 120) said.shift();
    }
    news = lines.length > 0;
    if (current && lines.length) heard(lines.map(w => w.text).join(' · '));
    return true;
  }
  /** What the bar says stays there: the hint goes below it, unless there is nothing on the bar yet. */
  let hinted = false;
  function hint() {
    hinted = true;
    if (!current) { status('Scroll so the whole video shows'); return; }
    const p = $('#watch-heard'), text = 'Scroll so the whole video shows. Until then nothing more is read.';
    if (p.textContent !== text) p.textContent = text;
  }
  const heard = text => { $('#watch-heard').textContent = text ? `The game says: ${text}` : ''; };
  const ask = (reading, as = script) => api('/api/watch', { format: S.format, script: as, teams: texts(), met, state, named, ...(teams ? { was: teams } : {}), ...(reading ? { reading, said } : {}) });
  /** Keep a reading for the next turn. `prior`: how things stood before it. */
  const keep = (step, prior) => { if (!since.length) base = { ...prior, from: current }; since.push(step); };

  // ---- what a reading changes ----

  /** Two readings of one screen say the same when these agree: who is out, their HP and status, and who has fainted. */
  const keyOf = st => JSON.stringify([st.sides.map(s => s.mons.map(m => (m.slot === null ? (m.fainted ? 'x' : '-') : [m.slot, m.hp, m.status]))), st.timers.map(x => [x.key, x.side, x.what, x.left].join()).sort()]);

  async function take(a, reading, t, c, seen) {
    if (a.unknown.length) { await strangers(a, reading, t, c, seen); return; }
    misses = 0;
    $('#watch-who').classList.add('hidden');
    if (a.change === 'none' || !a.state) return;
    const key = keyOf(a.state), step = { reading, said, script, t, raw: key };
    // The viewer said that it's over, so whatever isn't another game is still that last screen.
    if (current?.closing && current.end.how === 'viewer' && a.change !== 'game') return;
    let prior = { state, met, teams };
    if (a.change === 'same' || (a.change === 'conditions' && current)) {
      pending = null;
      reopen();
      state = a.state; met = a.met; teams = a.teams; said = [];
      if (!current) { keep(step, prior); commit(a, key, t); return; }
      // While a replacement is chosen, this is no longer the turn that's shown.
      if (a.change === 'same' || a.state.replacing) { if (a.change !== 'same' || a.heard) keep(step, prior); return; }
      current.steps.push(...since, step); since = [];
      Object.assign(current, pick(a), { key, score: null, depth: 0 }); judge(current);
      return;
    }
    // Anything bigger has to be seen twice, a moment apart, so a screen caught mid-change doesn't count.
    if (pending?.key !== key || pending.change !== a.change) { pending = { key, change: a.change }; return; }
    pending = null;
    const back = entries.some(e => (e.key === key || e.raw === key) && Math.abs(e.t - t) < 30);
    if (a.change !== 'game') reopen();
    // The next game is on, and nothing has said how this one ended.
    else if (!back && current && !current.end) { const mine = run; await conclude(t, { force: true }); if (mine !== run) return; prior = { state, met, teams }; }
    state = a.state; met = a.met; teams = a.teams; said = [];
    keep(step, prior);
    if (a.change === 'replacing') { status('Sending in a replacement'); return; }
    // The viewer said this isn't a turn, and the video was wound back over it.
    const no = entries.flatMap(e => e.steps).find(s => s.fix?.join && s.raw === key && Math.abs(s.t - t) < 30);
    if (no && a.change === 'turn') {
      const mine = run, b = await api('/api/watch', { format: S.format, script, teams: texts(), met, state, named, was: teams, fix: no.fix });
      if (mine === run) { step.fix = no.fix; state = b.state; }
      return;
    }
    if (a.change === 'game' && !back) game = Math.max(0, ...entries.map(e => e.game)) + 1;
    commit(a, key, t);
  }
  const pick = a => ({ state: a.state, met: a.met, teams: a.teams, boards: a.boards, pastes: a.pastes, shown: a.shown, guessed: a.guessed, story: a.story, sights: a.sights, heard: a.heard, end: a.end, sig: JSON.stringify(a.boards) });

  function commit(a, key, t) {
    const turn = a.state.turn;
    // Seen before (the video was wound back): that turn again, with what was worked out for it.
    // A turn that changed nothing on the screen looks like the one before, but moves were read.
    // One the viewer has corrected is known by its place in the match, too.
    let e = entries.find(x => (x.key === key || x.raw === key) && (x.game === game || Math.abs(x.t - t) < 30) && (x.turn === turn || !a.heard || a.change === 'game'))
      || entries.find(x => corrected(x) && x.game === game && x.turn === turn && Math.abs(x.t - t) < 30);
    const own = { steps: since, base, named, sheets: texts() };
    if (e) {
      game = e.game;
      // Whichever time more of the battle's text was read is the better one.
      if (a.heard > e.heard && e.turn === turn && !corrected(e)) { Object.assign(e, pick(a), own, { score: null, plays: null, depth: 0 }); since.at(-1).entry = e; } else ({ state, met, teams } = standing(e));
    } else {
      entries = entries.filter(x => x.game !== game || x.turn !== turn);
      e = { game, match, turn, t, key, raw: key, ...own, ...pick(a), gap: skipped > 40, score: null, plays: null, depth: 0 };
      since.at(-1).entry = e;
      entries.push(e);
      sort();
    }
    since = [];
    skipped = 0;
    show(e);
  }
  /** What the next reading goes on from after an entry. */
  const standing = e => structuredClone(e.resume || { state: e.state, met: e.met, teams: e.teams });
  const sort = () => entries.sort((x, y) => x.game - y.game || x.turn - y.turn);
  const corrected = e => e.steps.some(s => s.fix || s.names);
  function show(e) {
    current = e;
    const before = entries[entries.indexOf(e) - 1];
    if (before) markTurn(before);
    draw();
    judge(e);
  }

  /** The video was moved: back to what was known at that point. */
  function jumped(t) {
    skipped += Math.max(0, t - lastT);
    pending = null; reads = 0; still = 0; lastSeen = null; misses = 0; lastSheet = null; said = []; writing = {}; since = [];
    const e = entries.filter(x => x.t <= t + 1).sort((x, y) => y.t - x.t)[0];
    if (e) { ({ state, met, teams } = standing(e)); game = e.game; if (e !== current) show(e); }
    else { state = null; current = null; game = 0; judging++; draw(); }
  }

  /** Names that fit nobody on the teams: another language, another match, or a nickname. */
  async function strangers(a, reading, t, c, seen) {
    pending = null; misses++;
    if (misses < 2) return;
    const slots = reading.slots.filter(Boolean).length, lost = a.unknown.filter(u => !u.species).length;
    if (lost === slots && slots >= 3 && performance.now() - triedScripts > 60000) {
      triedScripts = performance.now();
      const mine = run;
      status('Finding the language');
      for (const s of TeamImage.SCRIPTS) {
        if (s === script) continue;
        const r = await BattleImage.read(c, seen, s), b = mine === run && await ask(r, s);
        if (mine !== run) return;
        if (r.slots.filter(Boolean).length - b.unknown.filter(u => !u.species).length < 2) continue;
        script = s; misses = 0; said = [];
        localStorage.setItem('vgc.watchScript', s);
        await take(b, r, t, c, seen);
        return;
      }
      status('Waiting for a battle');
      return;
    }
    if (misses < 3) return;
    const other = a.unknown.find(u => u.species);
    if (other) {
      const which = state?.swapped ? 1 - other.side : other.side;
      if (auto.some((x, i) => x && x === at(i).value)) {
        // The sheets were another match's.
        for (const i of [0, 1]) if (auto[i]) fill(i, '', '');
        const old = entries, m = match; startOver(); entries = old; match = m + 1; game = Math.max(0, ...old.map(e => e.game));
        return;
      }
      const who = $('#watch-who');
      who.innerHTML = `<span><b>${esc(other.species)}</b> isn’t on the ${SIDES[other.side]} side’s team below.</span> <button type="button" class="small">Go by the video instead</button>`;
      who.classList.remove('hidden');
      $('button', who).onclick = () => { fill(which, '', ''); changed(); who.classList.add('hidden'); };
      return;
    }
    const nick = a.unknown[0];
    if (lost === slots || misses < 5 || nick.name.length < 2 || !$('#watch-who').classList.contains('hidden')) return;
    const list = a.teams[nick.side], who = $('#watch-who');
    who.innerHTML = `<label>Who is “${esc(nick.name)}” on the ${SIDES[nick.side]}? ${list.length ? `<select><option value="">Choose</option>${list.map(n => `<option>${esc(n)}</option>`).join('')}</select>` : '<input list="species-list" autocomplete="off" placeholder="Pokémon">'}</label>`;
    who.classList.remove('hidden');
    $('select,input', who).onchange = e => {
      const species = list.length ? e.target.value : S.speciesNames?.get(toID(e.target.value));
      if (!species) return;
      named.push({ side: nick.side, name: nick.name, species });
      who.classList.add('hidden'); misses = 0; reads = 0;
    };
  }

  // ---- team sheets ----

  function fill(side, paste, text) {
    at(side).value = paste;
    auto[side] = paste || null;
    $(`#watch-${SIDES[side]}-read`).textContent = text;
  }
  /** A broadcast's team sheet on the screen between games. */
  async function sheet(c) {
    if (src.loose || performance.now() - sheetAt < 900) return;
    sheetAt = performance.now();
    const crop = src.crop?.();
    let pic = c;
    if (crop) { pic = document.createElement('canvas'); pic.width = Math.round(crop.w); pic.height = Math.round(crop.h); pic.getContext('2d', { willReadFrequently: true }).drawImage(c, -crop.x, -crop.y); }
    const s = TeamImage.findSheet(pic), was = lastSheet;
    lastSheet = s;
    if (!s || !was || s.side !== was.side || Math.abs(s.x - was.x) > 2) return;
    const typed = at(s.side).value.trim() && at(s.side).value !== auto[s.side];
    if (typed || (sheetDone === `${s.side}` && auto[s.side])) return;
    const mine = run;
    status('Reading a team sheet');
    const text = await TeamImage.readSheet(pic, s);
    if (mine !== run) return;
    // Another style of sheet, or one caught while it slid in, reads as nonsense.
    if (text.some(p => !p.name || p.moves.filter(Boolean).length < 3)) return;
    const r = await api('/api/read-team', { format: S.format, script: 'eng', moves: text }).catch(() => null);
    if (mine !== run || !r || r.mons.length < 6) return;
    const same = auto[s.side] && names(auto[s.side]) === names(r.paste);
    sheetDone = `${s.side}`;
    if (same) return;
    // A different team than before on this side: the next match.
    if (auto[s.side]) { fill(1 - s.side, '', ''); nextMatch(); }
    const unsure = r.mons.flatMap(m => m.unsure.map(u => `${m.species}’s ${u.field}`));
    fill(s.side, r.paste.trim(), `Read from the video. Natures and stat points are the usual ones${unsure.length ? `. Hard to read: ${unsure.join(', ')}` : ''}.`);
    changed();
  }
  const names = paste => paste.split(/\n\s*\n/).map(p => p.trim().split('\n')[0].replace(/\s*@.*/, '')).sort().join();
  function nextMatch() { match++; state = null; met = [[], []]; teams = null; named = []; said = []; pending = null; since = []; }

  /** A team box was changed: the position stays, judged with the new sets. */
  async function changed() {
    const mine = run;
    for (const i of [0, 1]) if (texts()[i].trim()) met[i] = [];
    if (!state) return;
    try {
      const a = await ask();
      if (mine !== run || !a.state) return;
      if (current?.closing) { const why = await redo(current.steps.at(-1)); if (why) note(why); return; }
      state = a.state; met = a.met; teams = a.teams;
      if (current && a.boards) { Object.assign(current, pick(a), { score: null, depth: 0, key: keyOf(a.state), sheets: texts() }); show(current); }
    } catch (e) { note(e.message); }
  }

  // ---- corrections by the viewer ----

  const closeFix = () => { fixing = null; $('#watch-fix').replaceChildren(); };
  const nameKey = n => n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  /** Open the form for a turn. `plays`: at what they did in it. */
  async function openFix(e, plays) {
    if (!e?.shown || e.closing || redoing || coaching) return;
    const mine = run, box = $('#watch-fix');
    src?.pause?.();
    fixing = e;
    try {
      const menu = await api('/api/watch', { format: S.format, script, teams: e.sheets, met: e.met, state: e.state, named: e.named, was: e.teams, menu: true });
      if (mine !== run || fixing !== e || !entries.includes(e)) return;
      const next = after(e), first = e.turn === 1 && e.state.fromStart, step = e.steps.at(-1);
      WatchFix.open(box, {
        e, menu, plays, first, fixed: corrected(e), did: next?.story ? next.story.did : null, gap: !!entries[entries.indexOf(e) + 1]?.gap, canJoin: !first && entries.some(x => x.game === e.game && x.turn < e.turn),
        close: () => { closeFix(); $('#watch-correct').focus(); },
        back: () => change(e, step, `Turn ${e.turn} is as it was read again.`, () => { for (const s of e.steps) { if (s.names) e.named.splice(0, Infinity, ...e.named.filter(n => !s.names.includes(n))); delete s.fix; delete s.names; } }),
        join: () => { const own = e.steps.find(s => s.entry === e); return change(e, own, `Turn ${e.turn} is part of the turn before now.`, () => { own.fix = { join: true }; }); },
        save: ({ fix, who }) => change(e, step, `Turn ${e.turn} is corrected.`, () => {
          if (fix) step.fix = merged(step.fix, fix, e.state.given);
          if (who.length) {
            step.names = [...(step.names || []), ...who.map(w => ({ side: w.side, name: step.reading.slots[2 * w.side + w.slot].name, species: w.species }))];
            // The same name read the same way again is the same Pokémon.
            const rest = e.named.filter(n => !step.names.some(x => x.side === n.side && nameKey(x.name) === nameKey(n.name)));
            e.named.splice(0, Infinity, ...rest, ...step.names);
          }
        }),
      });
    } catch (err) { if (mine === run) { closeFix(); box.innerHTML = `<p class="error" role="alert">${esc(err.message)}</p>`; } }
  }
  /** A correction on top of an earlier one of the same turn. */
  function merged(a = {}, b, given = []) {
    const mons = [...(a.mons || [])], key = x => `${x.side} ${x.species}`, over = (old, list) => [...old.filter(x => !list.some(y => key(x) === key(y))), ...list];
    for (const m of b.mons || []) {
      const i = mons.findIndex(x => key(x) === key(m)), old = mons[i] || {}, x = { ...old, ...m, ...(old.effects || m.effects ? { effects: { ...old.effects, ...m.effects } } : {}) };
      if (i < 0) mons.push(x); else mons[i] = x;
    }
    return { ...a, ...b, ...(mons.length ? { mons } : {}), ...(b.plays ? { plays: over(given, b.plays) } : {}) };
  }
  /** Make a change to a turn's steps and work out the match again from there, or put everything back. Returns what went wrong. */
  async function change(e, step, done, edit) {
    const undo = { steps: [...entries.flatMap(x => x.steps), ...since].map(s => [s, s.fix, s.names, s.ending]), named: [e.named, [...e.named]] };
    const back = () => { for (const [s, fix, names, ending] of undo.steps) { if (ending) s.ending = ending; if (fix) s.fix = fix; else delete s.fix; if (names) s.names = names; else delete s.names; } undo.named[0].splice(0, Infinity, ...undo.named[1]); };
    // A name that was taken for another may have been read before this turn, too.
    const from = names => (names ? entries.filter(x => x.game === e.game).flatMap(x => x.steps).find(s => names.some(n => s.reading?.slots.some((r, i) => r && i >> 1 === n.side && nameKey(r.name) === nameKey(n.name)))) : null) || step;
    const were = step.names;
    edit();
    const start = from(step.names || were), why = await redo(start);
    if (why) { back(); return why; }
    closeFix();
    const box = $('#watch-fix');
    box.innerHTML = `<p class="fix-done" role="status">${esc(done)} <button type="button" class="small">Undo</button></p>`;
    $('button', box).onclick = async () => { const now = undo.steps.map(([s]) => [s, s.fix, s.names, s.ending]), names = [...undo.named[0]]; back(); const bad = await redo(start); if (!bad) closeFix(); else { for (const [s, fix, n, ending] of now) Object.assign(s, { fix, names: n, ending }); undo.named[0].splice(0, Infinity, ...names); note(bad); } };
    return '';
  }
  /** Work out the match again from the turn `step` belongs to. Returns why that didn't work. */
  async function redo(step) {
    const mine = run;
    redoing = true;
    try {
      while (busy) { await new Promise(r => setTimeout(r, 30)); if (mine !== run) return ''; }
      const holder = entries.find(x => x.steps.includes(step)), old = [];
      if (!holder && !since.includes(step)) return 'That turn is gone.';
      if (holder) for (const x of entries.slice(entries.indexOf(holder))) {
        // On into the next game, where it was watched on from this one: that it's a new game may be what was wrong.
        if (x.game !== holder.game && !(x.game === old.at(-1).game || old.includes(x.base.from) && x.base.state)) break;
        old.push(x);
      }
      const live = state && (!holder || current === old.at(-1)), steps = [...old.flatMap(x => x.steps), ...(live ? since : [])], end = old.at(-1) || current, from = holder ? holder.base : base;
      const r = await api('/api/watch', { format: S.format, teams: live ? texts() : end.sheets, named: end.named, base: { state: from.state, met: from.met, ...(from.teams ? { teams: from.teams } : {}) }, steps: steps.map(({ reading, said, script, fix, ending }) => ({ reading, said, script, fix, ending })) });
      if (mine !== run) return '';
      const before = holder ? entries[entries.indexOf(holder) - 1] : current;
      judging++; // what the engine is thinking about may be gone
      let g = holder ? holder.game : current?.game ?? 1, prev = from.from;
      const made = r.turns.map((t, k) => {
        if (t.change === 'game' && (k || !holder)) g++;
        const own = steps[t.made], a = t.answer, e = (own.entry ||= { gap: false }), next = pick(a);
        // What the engine made of it stays if the position is the same. Sets learned from a play that may be another now don't.
        const same = e.sig === next.sig && !e.relearned;
        if (same) for (const k of ['boards', 'pastes', 'guessed']) delete next[k];
        Object.assign(e, { game: g, match: end.match, turn: a.state.turn, t: own.t, key: keyOf(a.state), raw: keyOf(t.raw), steps: steps.slice(t.from, t.to + 1), base: { ...t.base, from: prev }, named: end.named, sheets: live ? texts() : end.sheets, ...next, failed: false, markedFor: null, marks: null, wanted: false, asked: '' }, same ? {} : { score: null, plays: null, depth: 0, ranked: null, human: null, also: null, legal: null, relearned: false });
        if (t.change === 'end') Object.assign(e, { key: 'end', raw: 'end', resume: t.next }, scored(e.end));
        prev = e;
        return e;
      });
      const shift = (made.at(-1)?.game ?? g) - (old.at(-1)?.game ?? g);
      entries = entries.filter(x => !old.includes(x));
      if (shift) for (const x of entries) if (x.game > end.game && !made.includes(x)) x.game += shift;
      entries.push(...made);
      sort();
      pending = null; reads = 0; drawn = told = '';
      const newest = made.at(-1) || before, now = holder && entries.includes(current) ? current : live ? newest : before || made[0];
      if (live && now === newest) {
        // What was read since the last turn still counts for the next one.
        const a = r.turns.at(-1)?.answer;
        since = steps.slice(r.turns.length ? r.turns.at(-1).to + 1 : 0);
        base = { ...(r.turns.at(-1)?.next || (a ? { state: a.state, met: a.met, teams: a.teams } : from)), from: now };
        ({ state, met, teams } = r.end);
      } else if (now) { ({ state, met, teams } = standing(now)); since = []; }
      if (now) game = now.game;
      for (const x of [before, ...made]) if (x) { x.markedFor = null; await markTurn(x); }
      if (mine !== run) return '';
      if (now) show(now); else { current = null; draw(); }
      return '';
    } catch (err) { return mine === run ? err.message : ''; } finally { redoing = false; }
  }

  // ---- how a game ended ----

  const scored = end => ({ score: end.won === null ? null : end.won ? 0 : 100, plays: null, ranked: null, depth: DEPTHS.length });
  /** The end of a game as an entry, if it's over: after `last`, from how things stood then and what was written since. */
  async function endOf(last, from, { sheets, named, lines, script: as, steps, base, t, ending, old }) {
    const a = await api('/api/watch', { format: S.format, script: as, teams: sheets, met: from.met, state: from.state, named, was: from.teams, said: lines, ending });
    if (a.change !== 'end') return null;
    const step = { said: lines, script: as, t, raw: 'end', ending }, what = pick(a);
    if (old && old.heard === what.heard && JSON.stringify(old.end) === JSON.stringify(what.end)) return old;
    return { closing: true, game: last.game, match: last.match, turn: a.state.turn, t, key: 'end', raw: 'end', steps: [...steps, step], base, named, sheets, gap: old ? old.gap : skipped > 40, ...what, ...scored(a.end), resume: { ...from, state: { ...from.state, over: a.state.over } } };
  }
  /**
   * After what was just read, is the game over? Its end is then what's shown. `ending`: the viewer says who won
   * (`won`), or the next game is on (`force`). Returns whether anything was asked.
   */
  async function conclude(t, ending = {}) {
    const viewer = ending.won !== undefined, last = current?.closing ? entries[entries.indexOf(current) - 1] : current;
    if (!last || !state?.turn || (!viewer && (last.end || state.over === 'viewer'))) return false;
    // A turn that came after this one was watched before: it goes on.
    if (entries.some(x => x.game === last.game && x.turn > last.turn && !x.closing)) return false;
    const mine = run, on = current, old = entries.find(x => x.closing && x.game === last.game), again = old === on, from = { state, met, teams };
    if (old && !again && old.end.how === 'viewer' && !viewer) return false;
    const e = await endOf(last, from, { sheets: texts(), named, lines: said, script, steps: [...(again ? old.steps.slice(0, -1) : []), ...since], base: again ? old.base : since.length ? base : { ...from, from: last }, t: again ? old.t : t, ending, old });
    if (mine !== run || current !== on || !e) return true;
    since = [];
    // Seen before, and more of it was read then.
    if (old && (e === old || (!again && !viewer && e.heard < old.heard && old.end.won !== null))) { if (!again) { ({ state, met, teams } = standing(old)); show(old); } return true; }
    settled(e, old);
    ({ state, met, teams } = structuredClone(e.resume));
    skipped = 0;
    show(e.steps.at(-1).entry);
    return true;
  }
  /** Put the end of a game in its place. */
  function settled(e, old) {
    const own = old ? Object.assign(old, e) : e;
    e.steps.at(-1).entry = own;
    if (!old) entries.push(own);
    sort();
  }
  /** It went on after all: the end goes, and what was read counts for the turn that's coming. */
  function reopen() {
    if (!current?.closing) return;
    const e = current, i = entries.indexOf(e);
    since = [...e.steps.slice(0, -1), ...since]; base = e.base;
    entries.splice(i, 1);
    if (entries[i - 1]) Object.assign(entries[i - 1], { marks: null, markedFor: null, wanted: false });
    delete state.over;
    show(entries[i - 1]);
  }
  /** The viewer says who won the game that's shown (0 left, 1 right), or that it isn't over (null). */
  async function settle(won) {
    const list = entries.filter(x => x.game === current?.game), last = list.at(-1), mine = run;
    asking = null;
    if (!last || redoing) return;
    if (last.closing && won !== null) {
      const step = last.steps.at(-1), why = await change(last, step, `The ${SIDES[won]} side won, then.`, () => { step.ending = { won }; });
      if (why && mine === run) note(why);
    } else {
      redoing = true;
      try {
        while (busy) { await new Promise(r => setTimeout(r, 30)); if (mine !== run) return; }
        if (won === null) { if (last === current) { reopen(); said = []; } }
        else if (last === current) await conclude(src?.time() ?? last.t + 1, { won });
        else {
          // Another turn is shown, or even another game is on: that stays as it is.
          const from = standing(last), e = await endOf(last, from, { sheets: last.sheets, named: last.named, lines: [], script, steps: [], base: { ...from, from: last }, t: last.t + 1, ending: { won } });
          if (mine !== run || !e) return;
          settled(e);
          await markTurn(last);
        }
      } catch (err) { if (mine === run) note(err.message); } finally { redoing = false; }
    }
    if (mine === run) { draw(); $('#watch-result').focus({ preventScroll: true }); }
  }

  // ---- the engine ----

  /** Judge a position from both sides, a quick look first and then deeper while it stands. */
  async function judge(e) {
    if (coaching) return;
    const mine = ++judging, on = () => mine === judging && current === e;
    // After a correction several turns are new: a quick look at each comes before a deep one at this.
    await think(e, 1, on);
    for (const x of entries.filter(x => x.game === e.game && x !== e && !x.depth && !x.failed)) if (on()) await think(x, 1, on);
    if (on()) await think(e, DEPTHS.length, on);
    // With time on its hands (a long turn, a paused video, the end of a game), it goes back to the turns it had to rush,
    // and to those where somebody made a play it hadn't looked at.
    for (let x; S.rustAvailable && on() && (x = entries.find(x => x.game === e.game && x.boards && (x.depth < 2 || x.wanted) && !x.failed));) {
      const learned = x.relearned;
      await think(x, 2, on);
      // Not if it only stopped to start over with sets it has learned more about.
      if (on() && x.relearned === learned && (x.depth < 2 || x.wanted)) x.failed = true;
    }
  }
  const pointsOn = () => localStorage.getItem('vgc.watchPoints') !== '0';
  /**
   * Neither sheet shows stat points, but the hits and turn orders of the match so far give them away (match-points.ts).
   * The boards for the engine, with everyone's likely points as far as they were known when the turn began.
   */
  async function withPoints(e) {
    // Until it's worked out again, what was there stays on the page.
    const none = () => { e.points = null; return e.boards; };
    if (!pointsOn() || e.guessed.some(Boolean)) return none();
    const games = new Map();
    for (const x of entries) {
      if (x.match !== e.match || !x.sights?.length || x.game > e.game || (x.game === e.game && x.turn > e.turn)) continue;
      // The same players can sit the other way round in another game.
      if (!games.has(x.game)) games.set(x.game, { sights: [], flipped: !!x.state.swapped !== !!e.state.swapped });
      games.get(x.game).sights.push(...x.sights);
    }
    if (!games.size) return none();
    const [left, right] = e.boards, sets = s => s.mons.map(m => m.set), r = await api('/api/match-points', { format: S.format, mine: sets(left.mine), opp: sets(left.opp), games: [...games.values()], both: true }).catch(() => null);
    if (!r) return none();
    e.points = { teams: [r.mine, r.mons], facts: r.facts, games: games.size };
    const play = (s, mons) => ({ ...s, mons: s.mons.map((m, i) => (mons[i].evs ? { ...m, set: { ...m.set, evs: mons[i].evs, spreads: mons[i].spreads } } : m)) });
    return [left, right].map((b, k) => ({ ...b, mine: play(b.mine, e.points.teams[k]), opp: play(b.opp, e.points.teams[1 - k]) }));
  }
  /** Judge the game on screen again, with or without the learned points. */
  function usePoints(on) {
    localStorage.setItem('vgc.watchPoints', on ? '1' : '0');
    judging++;
    for (const e of entries) if (e.boards && e.game === current?.game) Object.assign(e, { score: null, plays: null, depth: 0, ranked: null, marks: null, markedFor: null, failed: false });
    if (current) show(current);
  }
  /** The left side's chance by the engine's two answers. A side with a single play gets it without a value: then the other's view counts. */
  function chance([left, right]) {
    const seen = [left.value, right.value == null ? null : 1 - right.value].filter(v => v != null);
    return seen.length ? 100 * seen.reduce((a, b) => a + b, 0) / seen.length : null;
  }
  async function think(e, depth, on) {
    if (!e.boards) { if (e.end) Object.assign(e, scored(e.end)); draw(); return; }
    let owed = false; // a question about a play that got no answer: to be asked again
    try {
      if (!S.rustAvailable) { if (e.depth < depth) await judgeBuiltIn(e, on); return; }
      const pos = await Promise.all((await withPoints(e)).map(board => api('/api/engine-position', { board })));
      e.legal = pos.map(p => p.labels);
      if (!e.depth) Object.assign(e, { ranked: null, human: null, also: null }); // from the start, maybe with other sets
      while ((e.depth < depth || e.wanted) && on()) {
        // `again`: only to value the plays that were made, so the verdict on the position stays.
        const again = !!e.wanted && e.depth >= depth, ms = DEPTHS[again ? depth - 1 : e.depth], next = after(e), told = JSON.stringify(next?.story?.did);
        // What it was asked about before, it's asked again: every look ranks the plays anew. Also after a look that was cut short.
        const wanted = pos.map((p, i) => (!next?.story ? [] : told === e.alsoOf && e.also?.[i].length ? e.also[i] : unlooked(e, i, didOf(next, i))));
        e.asked = told;
        e.also = wanted; e.alsoOf = told;
        e.wanted = false;
        owed = wanted.some(w => w.length);
        const r = await Promise.all(pos.map((p, i) => askRust({ op: 'best', id: Date.now() + i, log: p.log, request: p.request, sheets: p.sheets, teams: p.teams, spreads: p.spreads, ms, top: 300, ...(wanted[i].length ? { plays: wanted[i] } : {}) }, SLOTS[i])));
        if (!on()) return;
        const bad = r.find(x => x.error);
        if (bad) throw new Error(bad.error);
        if (!again) {
          e.score = chance(r) ?? entries.findLast(x => x.game === e.game && x.turn < e.turn && x.score != null)?.score ?? 50;
          e.plays = r.map((x, i) => pos[i].labels[canonicalChoice(x.choice)] || pos[i].labels[canonicalChoice(x.choice, false)] || null);
          e.depth++;
        }
        draw();
        e.human ||= await Promise.all(pos.map((p, i) => humanChances(p, SLOTS[i])));
        if (!on()) return;
        e.ranked = r.map((x, i) => rankedPlays(pos[i], x, e.human[i]));
        e.markedFor = null;
        owed = false;
        await markTurn(e);
        if (!e.ranked) return; // to be judged again, with other sets
      }
    } catch (err) { if (on() && err.message !== 'Cancelled') note(`The engine couldn’t judge this turn: ${err.message}`); }
    finally { if (owed) { e.wanted = true; e.asked = ''; } }
  }
  function rankedPlays(pos, r, human) {
    const mix = new Map((r.policy || []).map(([c, p]) => [canonicalChoice(c), 100 * p])), out = new Map();
    for (const [c, v] of [...(r.values || [])].sort((a, b) => b[1] - a[1])) {
      const labels = pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)], key = labels?.join(' / ');
      if (labels && !out.has(key)) out.set(key, { labels, score: Math.round(v * 1000) / 10, mix: mix.get(canonicalChoice(c)) || 0, human: human[key] || 0 });
    }
    return [...out.values()];
  }
  const didOf = (next, side) => next.story.did.filter(d => d.side === side);
  /**
   * What `side` can have played in the turn of `e` that the engine has no value for, as choices for it. Its search leaves
   * out what it thinks can't be right, like not Mega Evolving. None if those are too unlikely to matter to the mark.
   */
  function unlooked(e, side, did) {
    const seen = did.filter(d => d.kind === 'move' || d.kind === 'switch');
    if (!seen.length || !e.legal || !(S.rustOps || []).includes('plays')) return [];
    const fits = l => seen.every(d => l.some(x => labelMatchesAction(x, { ...d, switchTo: d.to, targetSpecies: d.target?.species })));
    const by = new Map(Object.entries(e.legal[side]).filter(([, l]) => fits(l)).map(([c, l]) => [l.join(' / '), c]));
    const weight = key => (e.human?.[side][key] || 0) + 0.05, has = new Set((e.ranked?.[side] || []).map(p => p.labels.join(' / '))), all = [...by.keys()], missing = all.filter(k => !has.has(k)), sum = l => l.reduce((a, k) => a + weight(k), 0);
    return sum(missing) > 0.2 * sum(all) ? missing.sort((a, b) => weight(b) - weight(a)).slice(0, 12).flatMap(k => Object.keys(e.legal[side]).filter(c => e.legal[side][c].join(' / ') === k)) : [];
  }
  /** The turn after `e`, if it was watched. */
  const after = e => { const x = entries[entries.indexOf(e) + 1]; return x && x.game === e.game && !x.gap ? x : null; };
  /**
   * With guessed sets, a turn is judged before its moves are known. When one wasn't on the guessed set, the turn is
   * judged again with what the Pokémon have shown since.
   */
  async function relearn(e, next, did) {
    const unknown = did.some((list, side) => e.guessed[side] && list.some(d => d.kind === 'move' && !e.ranked[side].some(p => p.labels.some(l => l.startsWith(d.species) && toID(l).includes(d.move)))));
    if (!unknown || e.relearned) return false;
    e.relearned = true;
    const mine = run, old = structuredClone(e.state);
    old.sides.forEach((s, side) => s.mons.forEach((m, i) => { const k = next.teams[side].indexOf(e.teams[side][i]); if (next.state.sides[side].mons[k]) m.known = structuredClone(next.state.sides[side].mons[k].known); }));
    const a = await api('/api/watch', { format: S.format, script, teams: texts(), met: e.met, state: old, named, was: e.teams }).catch(() => null);
    if (mine !== run || !a?.boards) return false;
    Object.assign(e, { boards: a.boards, pastes: a.pastes, guessed: a.guessed, ranked: null, human: null, depth: 0, failed: false, markedFor: null });
    return true;
  }
  /** Mark both sides' plays of the turn that starts at `e`: what they did is in the next turn's story. */
  async function markTurn(e) {
    const next = after(e);
    if (!e.ranked || !next?.story) return;
    const did = [0, 1].map(side => didOf(next, side)), mine = run, key = JSON.stringify([e.depth, did]);
    if (e.markedFor === key) return;
    e.markedFor = key;
    if (await relearn(e, next, did)) return;
    // A play the engine has no value for yet: the mark waits until it's been asked (judge()).
    const waits = did.map((d, i) => e.asked !== JSON.stringify(next.story.did) && unlooked(e, i, d).length > 0);
    e.wanted = waits.some(Boolean);
    const marks = await Promise.all(did.map((d, i) => (waits[i] ? null : api('/api/grade', { engine: 'rust', plays: e.ranked[i], did: d, opening: e.turn === 1 && e.state.fromStart }).then(r => r.mark, () => null))));
    if (mine !== run || e.markedFor !== key) return;
    e.marks = marks;
    draw();
  }
  async function judgeBuiltIn(e, on) {
    const [board] = await withPoints(e);
    if (!on()) return;
    const { id } = await api('/api/jobs/move', { board, quality: 'fast' });
    for (;;) {
      await new Promise(r => setTimeout(r, 400));
      if (!on()) { await api(`/api/jobs/${id}/cancel`, {}); return; }
      const job = await api(`/api/jobs/${id}`);
      if (job.status === 'error') throw new Error(job.error);
      if (job.status !== 'done') continue;
      const top = job.result.best[0];
      e.score = top.winChance ?? top.score; e.plays = [top.labels, job.result.opponent?.[0]?.labels || null]; e.depth = DEPTHS.length;
      draw();
      return;
    }
  }

  // ---- showing it ----

  function status(text) { const m = $('.watch-m'); if (m.textContent !== text) m.textContent = text; }
  const pct = v => Math.max(1, Math.min(99, Math.round(v)));

  function draw() {
    const e = current, bar = $('#watch-bar'), has = e?.score != null, over = e && !e.boards;
    if (has || !e) {
      const v = has ? (over ? e.score : pct(e.score)) : 50;
      $('.watch-fill').style.width = `${v}%`;
      $('.watch-l').textContent = has ? `${v}%` : ''; $('.watch-r').textContent = has ? `${100 - v}%` : '';
      bar.setAttribute('aria-valuenow', v);
      bar.setAttribute('aria-valuetext', has ? (over ? `The ${SIDES[v ? 0 : 1]} side won` : `Left ${v}%, right ${100 - v}%`) : 'No battle yet');
    }
    bar.classList.toggle('waiting', !has);
    const turn = e && (over ? (e.end?.won == null ? 'Game over' : `${sideName(e.end.won)} won`) : `Turn ${e.turn}`);
    status(!e ? (src?.kind === 'youtube' && !src.video ? 'Not started' : 'Waiting for a battle') : has || over ? turn : `${turn}, thinking`);
    $('#watch-board').disabled = !e?.boards; $('#watch-correct').disabled = !e?.shown || !!e.closing;
    $('#watch-guided').classList.toggle('hidden', !S.rustAvailable || !entries.some(x => x.game === e?.game && after(x)?.story));
    sides(e); result(); graph(); recap(); points(e);
    if (e) note(`An estimate by ${S.rustAvailable ? DRAGONITE : 'the built-in search'}. It knows what the video shows${e.guessed.some(Boolean) ? `, and guesses the ${e.guessed.every(Boolean) ? 'sets of both teams' : `${SIDES[e.guessed.indexOf(true)]} side’s sets`}` : ''}. Stat changes, used-up items and the like come from what the game writes, so what the video doesn’t show is missing.${e.state.fromStart ? '' : ' Turns count from when you joined.'}`);
  }

  function sides(e) {
    const out = $('#watch-sides');
    if (!e?.shown) { out.replaceChildren(); return; }
    out.innerHTML = e.shown.map((team, side) => {
      const mons = team.map(m => {
        const what = m.fainted ? 'fainted' : `${m.hp}%${m.status ? ` ${m.status}` : ''}`;
        return `<span class="watch-mon${m.slot !== null ? ' out' : ''}${m.fainted ? ' down' : ''}${m.seen ? '' : ' unseen'}" title="${esc(`${m.species}: ${m.seen ? what : 'not seen yet'}`)}">${showdownSprite(m.species)}<i><i style="width:${m.fainted ? 0 : m.hp}%"></i></i></span>`;
      }).join('');
      const notes = team.map(m => [m.species, [...Object.entries(m.boosts).map(([s, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${BOOST_LABEL[s] || (s === 'accuracy' ? 'accuracy' : 'evasion')}`), ...m.notes]]).filter(([, n]) => n.length);
      if (coaching) return `<div class="watch-side ${SIDES[side]}"><div class="watch-team">${mons}</div>${notes.length || up(e, side) ? `<ul class="watch-notes small">${up(e, side)}${notes.map(([n, x]) => `<li><b>${esc(n)}</b> ${esc(x.join(', '))}</li>`).join('')}</ul>` : ''}</div>`;
      const play = e.plays?.[side], last = entries[entries.indexOf(e) - 1], mark = last?.game === e.game ? last.marks?.[side] : null;
      return `<div class="watch-side ${SIDES[side]}"><div class="watch-team">${mons}</div>
        ${notes.length ? `<ul class="watch-notes small">${notes.map(([n, x]) => `<li><b>${esc(n)}</b> ${esc(x.join(', '))}</li>`).join('')}</ul>` : ''}
        ${mark && mark.grade !== 'unmarked' ? `<p class="watch-last"><span class="muted small">Last turn</span><br>${gradeBadge(mark.grade)} ${mark.labels.map(esc).join(' <span class="muted">and</span> ')}</p>` : ''}
        ${e.end ? '' : `<p><span class="muted small">Best play for the ${SIDES[side]}</span><br>${play ? play.map(l => `<b>${esc(l)}</b>`).join('<br>') : `<span class="muted">Thinking…</span>`}</p>`}</div>`;
    }).join('');
  }

  /** What's up on one side, and (with the left) on the whole field: while the video may not stand at the turn. */
  function up(e, side) {
    const NAMES = { tailwind: 'Tailwind', reflect: 'Reflect', lightScreen: 'Light Screen', auroraVeil: 'Aurora Veil', trickRoom: 'Trick Room', gravity: 'Gravity' };
    return e.state.timers.filter(t => (t.side ?? 0) === side).map(t => `<li><b>${esc(NAMES[t.key] || WEATHERS.find(([id]) => id === t.what)?.[1] || TERRAINS.find(([id]) => id === t.what)?.[1] || t.what)}</b>, ${t.left} turn${t.left === 1 ? '' : 's'} left</li>`).join('');
  }

  // ---- the guided review ----

  function closeCoach() {
    coaching?.stop(); coaching = null;
    $('#watch-stage').classList.remove('coaching');
  }
  /**
   * Do two lists of both sides' Pokémon belong to one match? false: the same way round; true: the players have changed
   * places; null: no. Teams stay the same over a match, but without sheets only those that came out are known.
   */
  function turned(a, b) {
    const fit = (x, y) => { const all = new Set([...x, ...y].map(baseId)), both = x.length + y.length - all.size; return all.size > 6 || both < 2 ? 0 : both; };
    const [same, cross] = [[0, 1], [1, 0]].map(o => { const s = o.map((k, i) => fit(a[i], b[k])); return s.every(Boolean) ? s[0] + s[1] : 0; });
    return !same && !cross ? null : cross > same;
  }
  /** The games of the match that `e` is from, as far as they were watched and show who did what. */
  function gamesOf(e) {
    const numbers = [...new Set(entries.map(x => x.game))], teams = g => entries.filter(x => x.game === g).at(-1).teams, now = numbers.indexOf(e.game);
    const flips = g => (g === e.game ? false : entries.find(x => x.game === g).match !== e.match ? null : turned(teams(e.game), teams(g)));
    // Those right before and after it, up to where another match begins.
    const own = [e.game];
    for (let i = now - 1; i >= 0 && flips(numbers[i]) !== null; i--) own.unshift(numbers[i]);
    for (let i = now + 1; i < numbers.length && flips(numbers[i]) !== null; i++) own.push(numbers[i]);
    return own.map((g, i) => {
      const turns = entries.filter(x => x.game === g), won = turns.at(-1).end?.won ?? null, lead = turns[0];
      const names = side => lead.teams[side].map(baseId).sort().join(), out = side => lead.shown[side].filter(m => m.slot !== null).map(m => baseId(m.species)).sort().join();
      // The same recording gives the same key again, and the games of a match different ones.
      return { no: i + 1, turns, won, now: g === e.game, flipped: !!flips(g), key: [names(0), names(1), out(0), out(1), turns.length, won ?? ''].join('|') };
    }).filter(g => g.now || g.turns.some(x => after(x)?.story));
  }
  async function openCoach() {
    if (!current || redoing || coaching) return;
    const mine = run, from = current, t0 = performance.now(), live = !src?.seek, time = live ? null : src.time(), jumps = skipped, games = gamesOf(from), all = games.flatMap(g => g.turns);
    closeFix(); asking = null;
    src?.pause?.();
    judging++;
    const own = coaching = { stop() {} };
    while (busy) { await new Promise(r => setTimeout(r, 30)); if (mine !== run || coaching !== own) return; }
    const token = ++judging;
    $('#watch-stage').classList.add('coaching');
    draw();
    coaching = WatchCoach.open($('#watch-coach'), {
      games, format: S.format, live, seek: !live, after,
      move: id => all.flatMap(e => e.legal || []).flatMap(l => Object.values(l).flat()).map(l => /: (?:Mega Evolve \+ )?(.+?)(?: → .+| \(spread\))?$/.exec(l)?.[1]).find(n => n && toID(n) === id) || id,
      boards: withPoints,
      async mark(on, say, list) {
        const open = () => list.filter(e => e.boards && after(e)?.story && !e.failed && (!e.depth || !e.ranked || e.wanted || !e.marks)), go = () => on() && mine === run && token === judging;
        const count = open().length;
        for (let k = 0, x; go() && k < 3 * count && (x = open()[0]); k++) {
          say(Math.max(0, count - open().length), count);
          if (!x.ranked) x.depth = 0;
          await think(x, Math.max(1, x.depth), go);
          if (go() && !x.marks) await markTurn(x);
          if (go() && k >= 2 * count) x.failed = true;
        }
      },
      at(e) { if (!live) { src.seek(e.t); src.pause?.(); } current = e; draw(); },
      position,
      async close(full) {
        const wait = !live && time !== null && Math.abs((src.time() ?? time) - time) > 0.5;
        if (wait) { src.seek(time); src.pause?.(); }
        // A player's own clock comes a little late, which would look like another jump.
        for (let k = 0; wait && k < 30 && Math.abs((src?.time() ?? time) - time) > 0.5; k++) { await new Promise(r => setTimeout(r, 100)); if (mine !== run) return; }
        coaching = null;
        $('#watch-stage').classList.remove('coaching');
        lastT = null; writing = {}; pending = null; reads = 0; still = 0; lastSeen = null;
        skipped = live && performance.now() - t0 > 5000 ? 999 : jumps;
        drawn = told = shownEnd = shownPoints = '';
        if (entries.includes(from)) show(from); else draw();
        if (full) $('#watch-recap').scrollIntoView({ behavior: 'smooth', block: 'start' }); else $('#watch-guided').focus({ preventScroll: true });
      },
    });
  }

  const sideName = side => (side ? 'Right' : 'Left');
  const endIn = g => entries.filter(e => e.game === g).at(-1)?.end;
  /** How the match stands after game `g`, from its left side's view; null if not every game's winner is known. */
  function tally(g) {
    const own = entries.find(e => e.game === g), games = [...new Set(entries.filter(e => e.match === own.match && e.game <= g).map(e => e.game))], wins = [0, 0];
    for (const x of games) {
      const won = endIn(x)?.won;
      if (won == null) return null;
      // The same players can sit the other way round in another game.
      const swapped = !!entries.find(e => e.game === x).state.swapped !== !!own.state.swapped;
      wins[swapped ? 1 - won : won]++;
    }
    return games.length > 1 && games.length < 4 && Math.max(...wins) < 3 ? wins : null;
  }
  /** How the game that's shown ended, or, where the video doesn't tell, the question who won it. */
  let shownEnd = '';
  function result() {
    const box = $('#watch-result'), button = $('#watch-over'), g = current?.game, list = entries.filter(e => e.game === g), last = list.at(-1), end = last?.end, newest = !entries.some(e => e.game > g);
    const ask = !!last && (asking === g || (!end && (!newest || ranOut)) || (!!end && end.won === null)), wins = end ? tally(g) : null;
    button.classList.toggle('hidden', !last || !!end || ask);
    const what = JSON.stringify([g, end, last?.turn, last?.closing, ask, newest, wins, last === current]);
    if (what === shownEnd) return;
    shownEnd = what;
    if (!end && !ask) { box.replaceChildren(); return; }
    const turn = last.closing && last.state.fromStart && !last.gap ? ` in turn ${last.turn - 1}` : '', n = end?.won != null ? end.left[end.won] : 0;
    const how = !end ? '' : end.won === null ? (end.how === 'forfeit' ? '<b>The game ended by forfeit</b>, and the video doesn’t say whose.' : end.how === 'faints' ? '<b>The game is over</b>: both sides’ last Pokémon fainted in the same turn.' : '<b>The game is over</b>, but its end wasn’t read.')
      : `<b>The ${SIDES[end.won]} side won</b>${turn}${end.how === 'faints' && n ? `, with ${n} Pokémon left` : end.how === 'forfeit' ? ' by forfeit' : end.how === 'viewer' ? ', as you said' : ''}.${end.last ? ` ${esc(end.last)}.` : ''}${wins ? ` That’s ${Math.max(...wins)}–${Math.min(...wins)}${wins[0] === wins[1] ? '' : ` to the ${SIDES[wins[0] > wins[1] ? 0 : 1]} side`} in the games watched.` : ''}`;
    box.innerHTML = `${how ? `<span>${how}</span>` : ''}${ask ? `<span class="watch-ask-won">${end?.won != null ? '' : '<span>Who won?</span> '}${[0, 1].map(side => `<button type="button" class="small" data-won="${side}">${sideName(side)} side</button>`).join('')}${end ? (last === current && newest && last.closing ? '<button type="button" class="small" data-won="">It isn’t over</button>' : '') : ''}${asking === g ? '<button type="button" class="small" data-won="no">Cancel</button>' : ''}</span>` : last.closing ? '<button type="button" class="link small" data-wrong>Not right?</button>' : ''}`;
    for (const b of $$('[data-won]', box)) b.onclick = () => { if (b.dataset.won === 'no') { asking = null; result(); box.focus({ preventScroll: true }); } else settle(b.dataset.won === '' ? null : Number(b.dataset.won)); };
    const wrong = $('[data-wrong]', box);
    if (wrong) wrong.onclick = () => { asking = g; result(); $('[data-won]', box).focus({ preventScroll: true }); };
  }

  let drawn = '';
  function graph() {
    const all = entries.filter(e => e.game === (current?.game ?? game)), list = all.filter(e => !e.closing), games = [...new Set(entries.map(e => e.game))];
    const what = JSON.stringify([current && list.indexOf(current), games.map(g => [g, endIn(g)?.won]), list.map(e => [e.turn, e.score && Math.round(e.score), e.marks?.map(m => m?.grade)])]);
    if (what === drawn) return;
    drawn = what;
    const box = $('#watch-graph');
    const r = { player: 'the left side', label: 'Win chance of the left side by turn', won: all.at(-1)?.closing && all.at(-1).end.won !== null ? !all.at(-1).end.won : null, turns: list.map((e, i) => ({ turn: i + 1, engineScore: e.score, marks: (e.marks || []).flatMap((m, side) => (m ? [{ grade: m.grade, below: side === 1 }] : [])) })), tip: t => `left side${src?.seek ? `, at ${clock(list[t.turn - 1].t)}` : ''}` };
    box.innerHTML = (games.length > 1 ? `<div class="row small watch-games">${games.map((g, i) => `<button type="button" class="small${g === (current?.game ?? game) ? ' on' : ''}" data-game="${g}">Game ${i + 1}${endIn(g)?.won != null ? `: ${SIDES[endIn(g).won]} won` : ''}</button>`).join('')}</div>` : '') + evalGraph(r);
    if (src?.seek || src?.kind === 'share') wireEvalGraph(box, r, k => go(list[k - 1]));
    for (const b of $$('[data-game]', box)) b.onclick = () => go(entries.find(e => e.game === Number(b.dataset.game)));
  }
  /** To the start of a turn, in the video too where it can be moved. */
  function go(e) { if (src?.seek) src.seek(Math.max(0, e.t - 1)); show(e); ({ state, met, teams } = standing(e)); game = e.game; pending = null; said = []; writing = {}; skipped = 0; since = []; }

  // ---- the match so far ----

  /** How much a turn has to move the win chance to count as a turning point, and how many are named. */
  const SWING = 12, POINTS = 3;
  /** The turns that moved the win chance most: from which position to which, for which side, by how much. */
  function turningPoints(list) {
    return list.flatMap((from, i) => {
      const to = list[i + 1];
      if (!to || from.score == null || to.score == null) return [];
      const side = to.score > from.score ? 0 : 1, view = v => (side ? 100 - v : v);
      return [{ from, to, side, was: view(from.score), now: view(to.score), swing: Math.abs(to.score - from.score) }];
    }).filter(p => p.swing >= SWING).sort((a, b) => b.swing - a.swing).slice(0, POINTS).sort((a, b) => a.from.turn - b.from.turn);
  }
  // An engine sure of the win isn't a win: only the end of the game is.
  const headline = p => `The ${SIDES[p.side]} side ${!p.to.boards ? 'wins' : p.now < 45 ? 'gets back into it' : p.now <= 55 ? 'evens it up' : p.was < 50 ? 'takes the lead' : p.now >= 85 ? 'all but decides it' : 'pulls ahead'}`;
  /** What happened, the things that explain the swing first; and what went the other way, if that was big. */
  function reasons(p) {
    const all = p.to.story?.clauses || [], main = all.filter(c => c.good === p.side || c.good === null).slice(0, 3), but = all.filter(c => c.good === 1 - p.side && c.weight >= 60).slice(0, 1);
    return [...main.map(c => c.text), ...but.map(c => (main.length ? `But ${/^The (left|right)/.test(c.text) ? `the${c.text.slice(3)}` : c.text}` : c.text))];
  }
  const markHtml = (m, side) => `<li><span class="watch-dot ${SIDES[side]}">${SIDES[side] === 'left' ? 'Left' : 'Right'}</span> ${gradeBadge(m.grade)} ${m.labels.map(esc).join(' <span class="muted">and</span> ')}${m.cost >= 7 ? `<br><span class="muted">Better: ${m.best.map(esc).join(' and ')} (+${Math.round(m.cost)} points)</span>` : ''}</li>`;
  const SOUND = ['brilliant', 'great', 'best', 'good', 'book'];
  let told = '';
  function recap() {
    const list = entries.filter(e => e.game === (current?.game ?? game)), points = turningPoints(list), over = !!list.at(-1)?.end;
    const what = JSON.stringify([list.map(e => [e.turn, e.t, e.gap, e.score && Math.round(e.score), e.markedFor && e.marks, e.end?.won, !!e.wanted && !e.failed, !!e.ranked, corrected(e), e.story?.clauses]), !!src?.seek]);
    if (what === told) return;
    told = what;
    const box = $('#watch-recap'), at = e => (src?.seek ? ` <span class="muted small">${clock(e.t)}</span>` : ''), on = e => (e.gap ? ' and on' : ''), known = e => !!after(e);
    const cell = (e, side) => { const m = e.marks?.[side]; return m && m.grade !== 'unmarked' ? `${gradeBadge(m.grade)}<br>${m.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}` : m ? m.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('') : e.wanted && !e.failed ? '<span class="muted">Thinking…</span>' : e.ranked && known(e) ? `<button type="button" class="link" data-fill="${list.indexOf(e)}">Fill in</button>` : '<span class="muted">—</span>'; };
    const counts = [0, 1].map(side => list.reduce((c, e) => { const g = e.marks?.[side]?.grade; if (g) c[g] = (c[g] || 0) + 1; return c; }, {}));
    const turns = list.slice(0, -1); // and what comes after each
    box.innerHTML = `${points.length ? `<h3>Turning points${over ? '' : ' so far'}</h3>
      <ol class="turning">${points.map(p => `<li class="${SIDES[p.side]}"><button type="button" class="link" data-turn="${list.indexOf(p.from)}">Turn ${p.from.turn}${on(p.to)}</button>${at(p.from)}
        <b>${headline(p)}: ${pct(p.was)}% → ${p.to.boards ? pct(p.now) : p.now}%</b>
        ${reasons(p).length ? `<p>${reasons(p).map(t => `${esc(t)}.`).join(' ')}</p>` : ''}
        ${!p.to.gap && [0, 1].every(side => SOUND.includes(p.from.marks?.[side]?.grade)) ? '<p class="muted small">Neither play was a mistake: a good read, or luck.</p>' : ''}
        ${p.to.gap ? '<p class="muted small">Part of this wasn’t watched, so more happened here.</p>' : ''}
        ${(p.from.marks || []).some(m => m && m.grade !== 'unmarked') ? `<ul class="small">${p.from.marks.map((m, side) => (m && m.grade !== 'unmarked' ? markHtml(m, side) : '')).join('')}</ul>` : ''}</li>`).join('')}</ol>` : ''}
      ${turns.some(e => e.marks?.some(Boolean)) ? `<details class="watch-turns" ${$('.watch-turns', box)?.open === false ? '' : 'open'}><summary>Every play</summary>
      <div class="two-col">${counts.map((c, side) => `<div><span class="watch-dot ${SIDES[side]}">${side ? 'Right' : 'Left'}</span> ${gradeCounts(c, false)}</div>`).join('')}</div>
      <div class="table-wrap"><table class="watch-plays"><tr><th>Turn</th><th>Left</th><th>Right</th><th class="num">Left’s chance after</th></tr>${turns.map((e, i) => `<tr><td><button type="button" class="link" data-turn="${i}">${e.turn}${on(list[i + 1])}</button>${corrected(e) ? '<br><span class="muted small">corrected</span>' : ''}</td><td>${cell(e, 0)}</td><td>${cell(e, 1)}</td><td class="num">${list[i + 1].score == null ? '—' : list[i + 1].boards ? `${pct(list[i + 1].score)}%` : list[i + 1].score ? 'won' : 'lost'}</td></tr>`).join('')}</table></div>
      <p class="muted small">Marks as on chess.com, by ${DRAGONITE}: what a play gave up against the best one, and how few players would have found it. Where the video didn’t tell enough of a play, you can fill it in.</p></details>` : ''}`;
    for (const b of $$('[data-turn]', box)) b.onclick = () => go(list[Number(b.dataset.turn)]);
    for (const b of $$('[data-fill]', box)) b.onclick = () => { const e = list[Number(b.dataset.fill)]; if (e !== current) go(e); openFix(e, true); };
  }

  /** What the match so far says about both teams' stat points. */
  let shownPoints = '';
  function points(e) {
    const box = $('#watch-points'), p = e?.points, can = !!e?.boards && !e.guessed.some(Boolean), on = pointsOn(), what = JSON.stringify([can, on, p]);
    if (what === shownPoints || (can && on && e.score == null)) return;
    shownPoints = what;
    box.classList.toggle('hidden', !can || (on && !p?.facts));
    $('summary', box).textContent = `Stat points${!p ? '' : p.facts === 1 ? ' from one hit or turn order' : ` from ${p.facts} hits and turn orders`}`;
    $('div', box).innerHTML = p ? `<p class="small">Team sheets don’t show stat points, but damage and who moves first give them away.${p.games > 1 ? ` This counts ${p.games} games of the match.` : ''}</p>
      ${p.teams.map((team, side) => `<h4><span class="watch-dot ${SIDES[side]}">${sideName(side)}</span></h4><div class="table-wrap">${Points.rows(team)}</div>`).join('')}
      ${p.teams.flat().some(m => m.learned.length) ? '<p class="muted small">Stats are at level 50. In test matches with known points, these ranges held the real number about 6 times in 7 (HP 3 in 4).</p>' : ''}` : '';
    $('input', box).checked = on;
  }

  /** A turn as the Battle Assistant's board, with one side as "you". */
  function position(e, me) {
    const b = e.boards[me], side = s => ({ tailwind: s.tailwind || 0, reflect: s.reflect || 0, lightScreen: s.lightScreen || 0, auroraVeil: s.auroraVeil || 0, mons: s.mons.map((m, i) => pageMon(newMon(m.species, i), m)) });
    return { format: b.formatId, sheets: 'open', my: e.pastes[me], opp: e.pastes[1 - me], board: { turn: b.turn, leadTurn: b.leadTurn, field: { ...b.field }, mine: side(b.mine), opp: side(b.opp) } };
  }
  /** This turn on the Battle Assistant's board, the left side as "you". */
  function toBoard() {
    if (!current?.boards) return;
    if (src?.kind === 'file') src.video.pause();
    showPosition(position(current, 0), `Turn ${current.turn} of the match you’re watching, with the left side as you.`);
  }

  function init() {
    $('#watch-open').addEventListener('submit', e => { e.preventDefault(); openLink($('#watch-link').value); });
    const file = $('#watch-file');
    file.addEventListener('change', () => { if (file.files[0]) openFile(file.files[0]); file.value = ''; });
    $('#watch-window').addEventListener('click', openWindow);
    $('#watch-start').addEventListener('click', startYoutube);
    $('#watch-board').addEventListener('click', toBoard);
    $('#watch-correct').addEventListener('click', () => openFix(current));
    $('#watch-guided').addEventListener('click', openCoach);
    $('#watch-over').addEventListener('click', () => { asking = current?.game ?? null; result(); $('#watch-result [data-won]')?.focus({ preventScroll: true }); });
    $('#watch-points input').addEventListener('change', e => usePoints(e.target.checked));
    $('#watch-reset').addEventListener('click', () => { sheetDone = ''; startOver(); });
    $('#format').addEventListener('change', () => { if (src) { startOver(); if (!fmt().champions) say('Watching works for Pokémon Champions. Choose one of its regulations at the top.', true); else say(''); } });
    const typed = debounce(changed, 600);
    SIDES.forEach((which, side) => {
      at(side).addEventListener('input', () => { auto[side] = null; $(`#watch-${which}-read`).textContent = ''; typed(); });
      Picture.addBox(which, { areas: at(side), paste: () => at(side).value, noteAt: () => $(`#watch-${which}-read`), titles: `${which === 'left' ? 'Left' : 'Right'} side’s team from a picture`, use: paste => { fill(side, paste, ''); auto[side] = null; changed(); } });
    });
  }
  return { init, chance, turned };
})();
