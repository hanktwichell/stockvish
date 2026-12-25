/*
 * "From a picture": a team from a screenshot of Pokémon Champions' team screen, or a post on X with
 * one. The reading itself is in team-image.js; app.js calls Picture.init with where the team goes.
 */
const Picture = (() => {
  const LANG_NAMES = { en: 'English', fr: 'French', de: 'German', es: 'Spanish', 'es-419': 'Latin American Spanish', it: 'Italian', ja: 'Japanese', ko: 'Korean', 'zh-hant': 'Traditional Chinese', 'zh-hans': 'Simplified Chinese' };
  const POST = /(?:^|[/.])(?:x|twitter|fxtwitter|vxtwitter|fixupx|fixvx)\.com\/[^\s]*?status(?:es)?\/(\d+)/i;
  let box, hooks, side = 'mine', pictures = [], busy = false, run = 0;
  const notes = {};
  const el = sel => box.querySelector(sel);

  function build() {
    box = document.createElement('dialog');
    box.className = 'picture';
    box.setAttribute('aria-labelledby', 'picture-title');
    box.innerHTML = `
      <form method="dialog"><h2 id="picture-title"></h2><button class="small" value="close">Close</button></form>
      <p class="small">Use a screenshot of the team screen in Pokémon Champions, in any language. The Moves tab gives the team; add the Stats tab for the exact stat points. Both can be in one picture.</p>
      <label class="picture-drop"><input type="file" accept="image/*" multiple>
        <b>Choose pictures</b><span>or drop them here, or paste with Ctrl+V</span></label>
      <div class="row picture-link"><input type="text" inputmode="url" autocomplete="off" aria-label="Link to a post on X" placeholder="Or a link to a post on X"><button type="button" class="small">Get pictures</button></div>
      <p class="muted small">Pictures are read on this device and never uploaded. A post link is looked up through fxtwitter.com.</p>
      <div class="picture-list"></div>
      <div class="progress hidden"><div class="bar"></div><span class="label"></span></div>
      <p class="picture-says small" role="status"></p>
      <div class="picture-go"><button type="button" class="primary" disabled>Read team</button></div>`;
    document.body.append(box);
    const files = el('input[type=file]'), link = el('.picture-link input');
    files.addEventListener('change', () => { add([...files.files]); files.value = ''; });
    el('.picture-link button').addEventListener('click', () => fromPost(link.value));
    link.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fromPost(link.value); } });
    el('.picture-go button').addEventListener('click', read);
    for (const type of ['dragover', 'drop']) box.addEventListener(type, e => {
      e.preventDefault();
      if (type === 'drop') take(e.dataTransfer);
    });
    // Outside the panel is the dialog itself; a click there closes it.
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.addEventListener('close', () => { run++; busy = false; pictures = []; TeamImage.close(); });
  }

  const images = data => [...(data?.files || [])].filter(f => f.type.startsWith('image/'));
  /** Pictures or a post link from a paste or a drop. True if there was something to use. */
  function take(data) {
    const files = images(data), text = data?.getData?.('text') || '';
    if (files.length) { add(files); return true; }
    if (POST.test(text)) { el('.picture-link input').value = text.trim(); fromPost(text); return true; }
    return false;
  }

  function show(which) {
    side = which; run++; busy = false; pictures = [];
    el('#picture-title').textContent = hooks.titles[which];
    el('.picture-link input').value = '';
    say(''); progress(null); render();
    if (!box.open) box.showModal();
  }

  function say(text, bad) { const p = el('.picture-says'); p.textContent = text; p.classList.toggle('error', !!bad); }
  function progress(share, label = '') {
    el('.progress').classList.toggle('hidden', share === null);
    el('.progress .bar').style.width = `${Math.round((share || 0) * 100)}%`;
    el('.progress .label').textContent = label;
  }

  async function canvasFrom(blob) {
    let bitmap;
    try { bitmap = await createImageBitmap(blob); } catch { throw new Error('This browser can’t open that picture. Try a PNG or JPEG.'); }
    const c = document.createElement('canvas');
    c.width = bitmap.width; c.height = bitmap.height;
    c.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0);
    bitmap.close();
    return c;
  }

  async function add(blobs) {
    const mine = run;
    try {
      const found = [];
      for (const b of blobs) {
        const canvas = await canvasFrom(b);
        found.push({ canvas, screens: TeamImage.findScreens(canvas).map(s => ({ ...s, canvas })) });
      }
      if (mine !== run) return;
      const good = found.filter(p => p.screens.length);
      pictures.push(...good);
      if (!good.length) say(`No team screen found in ${blobs.length > 1 ? 'those pictures' : 'that picture'}. It should show all six panels, from the game or a screenshot of it.`, true);
      else say(hint());
      render();
    } catch (e) { if (mine === run) say(e.message, true); }
  }

  const screens = tab => pictures.flatMap(p => p.screens).filter(s => s.tab === tab);
  function hint() {
    if (!screens('moves').length) return 'That’s the Stats tab. Add a picture of the Moves tab too.';
    if (!screens('stats').length) return 'Ready. Without the Stats tab, natures and stat points will be the usual ones.';
    return 'Ready, with the Stats tab for exact stat points.';
  }

  /** Each team found, as a small picture of its panels. With more than one, the marked one is read. */
  function render() {
    const list = el('.picture-list'), moves = screens('moves');
    list.replaceChildren(...pictures.flatMap(p => p.screens).map(s => {
      const last = s.panels[5], x = s.panels[0].x, y = s.panels[0].y, w = last.x + last.w - x, h = last.y + last.h - y;
      const c = document.createElement('canvas');
      c.width = 480; c.height = Math.round(480 * h / w);
      c.getContext('2d').drawImage(s.canvas, x, y, w, h, 0, 0, c.width, c.height);
      const many = s.tab === 'moves' && moves.length > 1, out = document.createElement(many ? 'label' : 'figure');
      const cap = document.createElement(many ? 'span' : 'figcaption');
      if (many) {
        const r = document.createElement('input');
        r.type = 'radio'; r.name = 'picture-team'; r.checked = s === chosen(moves);
        r.addEventListener('change', () => { for (const m of moves) m.chosen = m === s; });
        cap.append(r, ` Team ${moves.indexOf(s) + 1}`);
      } else cap.textContent = s.tab === 'moves' ? 'Moves tab' : 'Stats tab';
      out.append(c, cap);
      return out;
    }));
    el('.picture-go button').disabled = busy || !moves.length;
  }
  const chosen = moves => moves.find(m => m.chosen) || moves[0];

  async function fromPost(text) {
    const id = POST.exec(text.trim())?.[1];
    if (!id) { say('That isn’t a link to a post on X. It looks like https://x.com/name/status/123…', true); return; }
    const mine = run;
    say('Getting the post’s pictures…');
    try {
      const res = await fetch(`https://api.fxtwitter.com/status/${id}`, { referrerPolicy: 'no-referrer' }).catch(() => { throw new Error('Could not reach the post. Save its pictures and add them here instead.'); });
      const post = (await res.json().catch(() => ({}))).tweet;
      if (!post) throw new Error('That post can’t be read. It may be private or deleted.');
      const photos = [post, post.quote].flatMap(t => t?.media?.photos || []).map(p => p.url).filter(u => /^https:\/\/pbs\.twimg\.com\//.test(u));
      if (!photos.length) throw new Error('That post has no pictures.');
      const blobs = await Promise.all(photos.map(async u => (await fetch(u, { referrerPolicy: 'no-referrer' })).blob())).catch(() => { throw new Error('Could not download the post’s pictures. Save them and add them here instead.'); });
      if (mine === run) await add(blobs);
    } catch (e) { if (mine === run) say(e.message, true); }
  }

  /** The likeliest scripts first: the last one read, this browser's own, then the European languages. */
  function scriptOrder() {
    const l = navigator.language || 'en';
    const own = /^ja/.test(l) ? 'jpn' : /^ko/.test(l) ? 'kor' : /^zh-(tw|hk|mo|hant)/i.test(l) ? 'chi_tra' : /^zh/.test(l) ? 'chi_sim' : 'eng';
    return [...new Set([localStorage.getItem('vgc.pictureScript') || own, own, ...TeamImage.SCRIPTS])].filter(s => TeamImage.SCRIPTS.includes(s));
  }

  async function read() {
    if (busy) return;
    const mine = run, stop = () => mine !== run;
    busy = true; render();
    try {
      const all = pictures.flatMap(p => p.screens), moves = chosen(screens('moves'));
      // A post can hold two versions of a team: its own Stats tab is the one right after it.
      const stats = all.slice(all.indexOf(moves) + 1).find(s => s.tab === 'stats') || screens('stats')[0];
      progress(0.03, 'Loading the text reader');
      say('');
      let best = { fit: -1 };
      for (const script of scriptOrder()) {
        // The two Chinese scripts share letters, so the other one always gets its say.
        if (best.fit >= 0.75 && !(/^chi/.test(best.script) && /^chi/.test(script))) continue;
        const names = await TeamImage.readNames(moves.canvas, moves, script);
        if (stop()) return;
        const { fit } = await hooks.api('/api/read-team', { format: hooks.format(), script, names });
        if (stop()) return;
        if (fit > best.fit) best = { fit, script };
        progress(0.08, 'Finding the language');
      }
      if (best.fit < 0.3) throw new Error('Could not read the names in that picture. A sharper or larger screenshot should work.');
      const total = TeamImage.LINES.moves + (stats ? TeamImage.LINES.stats : 0);
      let done = 0;
      const line = () => { if (!stop()) progress(0.1 + 0.85 * ++done / total, 'Reading the team'); };
      const text = await TeamImage.readMoves(moves.canvas, moves, best.script, line);
      const points = stats && !stop() ? await TeamImage.readStats(stats.canvas, stats, best.script, line) : undefined;
      if (stop()) return;
      const r = await hooks.api('/api/read-team', { format: hooks.format(), script: best.script, moves: text, stats: points });
      if (stop()) return;
      localStorage.setItem('vgc.pictureScript', best.script);
      const to = side;
      notes[to] = { paste: r.paste.trim(), read: r };
      box.close();
      hooks.use[to](r.paste);
      note(to);
    } catch (e) {
      if (!stop()) { busy = false; progress(null); render(); say(e.message, true); }
    }
  }

  /** The line under a team box: where the team came from and what to check. Gone once the team is another one. */
  function note(which) {
    const at = hooks.noteAt[which](), n = notes[which];
    if (!at) return;
    if (!n || hooks.paste[which]().trim() !== n.paste) { delete notes[which]; at.replaceChildren(); return; }
    const { read: r } = n, exact = r.mons.every(m => m.exactPoints);
    const check = r.mons.flatMap(m => m.unsure.map(u => ({ species: m.species, ...u })));
    const p = document.createElement('p');
    p.textContent = `Read from the picture (${LANG_NAMES[r.lang] || r.lang}). ${r.notes.length ? r.notes.join(' ') : exact ? 'Natures and stat points are the picture’s.' : 'Natures and stat points are the usual ones.'}`;
    at.replaceChildren(p);
    if (!check.length) return;
    const ul = document.createElement('ul'), head = document.createElement('p');
    head.textContent = 'Hard to read, so check these:';
    ul.append(...check.map(u => { const li = document.createElement('li'); li.textContent = `${u.species}, ${u.field}: “${u.read}” taken as ${u.got}`; return li; }));
    at.append(head, ul);
  }

  /** Another box a team can go to: its title, and where its text and notes are. */
  function addBox(which, h) {
    for (const k of ['areas', 'paste', 'noteAt', 'titles', 'use']) hooks[k][which] = h[k];
  }
  function init(h) {
    hooks = h;
    build();
    for (const b of document.querySelectorAll('[data-from-picture]')) b.addEventListener('click', () => show(b.dataset.fromPicture));
    document.addEventListener('paste', e => { if (box.open && take(e.clipboardData)) e.preventDefault(); });
    // A picture pasted or dropped straight into a team box goes the same way.
    for (const [which, area] of Object.entries(h.areas)) {
      const straight = (e, data) => { if (!images(data).length) return; e.preventDefault(); e.stopPropagation(); show(which); take(data); };
      area.addEventListener('paste', e => straight(e, e.clipboardData));
      area.addEventListener('drop', e => straight(e, e.dataTransfer));
    }
  }
  return { init, note, addBox };
})();
