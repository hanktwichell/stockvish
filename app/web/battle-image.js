/*
 * Reading a battle of Pokémon Champions from a picture of it, in the browser: one frame of a video or stream.
 *
 * Two screens are known. The spectator's (official broadcasts, watched battles) has the Pokémon on the field along
 * the bottom, and both teams down the edges with who is out, hurt or fainted. The player's own (a recording of
 * one's own game) has its Pokémon at the bottom left and the opponent's at the top right. Everything sits at fixed
 * places, so `look` finds what is there from colours alone, quickly enough to run on a playing video, and only
 * `read` uses the text reader, on names, numbers and conditions. All places are for a 1280 × 720 frame.
 */
const BattleImage = (() => {
  const W = 1280, H = 720;
  /** Where each Pokémon's panel starts, left to right. The left two are the near side's. */
  const SPECTATOR = [22, 230, 854, 1062];
  /** The player's own screen: the opponent's two at the top right, one's own two at the bottom left. */
  const OWN = { mine: [100, 364], opp: [796, 1060] };
  const BAR = 152;

  function canvasOf(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }
  /** The game's part of a frame at the size all the places are given for. */
  function framed(source, box) {
    const c = canvasOf(W, H), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'medium';
    g.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, W, H);
    return g;
  }
  function hsv(r, g, b) {
    const hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
    let h = 0;
    if (d) h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h / 6, hi ? d / hi : 0, hi / 255];
  }
  const barColour = (r, g, b) => { const [h, s, v] = hsv(r, g, b); return s > 0.5 && v > 0.5 && (h < 0.42 || h > 0.95); };
  const pink = (r, g, b) => { const [h, s, v] = hsv(r, g, b); return s > 0.5 && v > 0.35 && h > 0.85 && h < 0.98; };
  const purple = (r, g, b) => { const [h, s, v] = hsv(r, g, b); return s > 0.35 && v > 0.35 && h > 0.6 && h < 0.77; };
  /** The team icons' background when that Pokémon is out: pale yellow. */
  const pale = (r, g, b) => r > 170 && b < r - 42 && b > 60 && r - g < 18 && g - r < 32;
  const navy = (r, g, b) => r < 75 && g < 75 && b < 125 && b > r;

  /** The share of the pixels in a box that pass a test. */
  function share(g, x, y, w, h, test, step = 2) {
    if (x < 0 || y < 0 || x + w > W || y + h > H) return 0;
    const { data } = g.getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)), cw = Math.round(w), ch = Math.round(h);
    let n = 0, all = 0;
    for (let j = 0; j < ch; j += step) for (let i = 0; i < cw; i += step) { const p = (j * cw + i) * 4; all++; if (test(data[p], data[p + 1], data[p + 2])) n++; }
    return n / all;
  }

  /** How full an HP bar is, 0 to 1: its top rows, which the number doesn't cover. Null where there is no bar. */
  function barFill(g, x, y) {
    if (share(g, x, y, 6, 3, barColour, 1) < 0.35) return null;
    const { data } = g.getImageData(x - 6, y, BAR + 20, 3);
    let last = 0, gap = 0;
    for (let i = 6; i < BAR + 20; i++) {
      let on = 0;
      for (let j = 0; j < 3; j++) { const p = (j * (BAR + 20) + i) * 4; if (barColour(data[p], data[p + 1], data[p + 2])) on++; }
      if (on >= 2) { last = i - 5; gap = 0; } else if (++gap > 6) break;
    }
    return Math.min(1, last / BAR);
  }

  /**
   * What a round badge shows, by the colour of its drawing: a status, or that the Pokémon has fainted. '' for no badge.
   * A badge is dark blue with a white rim; `r` is the dark part's radius, and it's looked for a few pixels around.
   */
  function badge(g, x, y, r) {
    const reach = 3, R = Math.ceil(r * 1.45) + reach, size = 2 * R + 1, left = Math.round(x) - R, top = Math.round(y) - R;
    const { data } = g.getImageData(left, top, size, size), at = (i, j) => { const p = (j * size + i) * 4; return [data[p], data[p + 1], data[p + 2]]; };
    let best = null;
    for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) {
      const cx = R + dx, cy = R + dy;
      let dark = 0, n = 0, rim = 0, m = 0;
      for (let j = -Math.ceil(r); j <= r; j += 2) for (let i = -Math.ceil(r); i <= r; i += 2) if (i * i + j * j <= r * r) { n++; if (navy(...at(cx + i, cy + j))) dark++; }
      for (let a = 0; a < 32; a++) {
        const i = Math.round(cx + Math.cos(a * Math.PI / 16) * r * 1.36), j = Math.round(cy + Math.sin(a * Math.PI / 16) * r * 1.36);
        if (left + i < 0 || left + i >= W) continue;
        m++; if (Math.min(...at(i, j)) > 110) rim++;
      }
      const score = dark / n + rim / m;
      if (dark / n > 0.28 && rim / m > 0.6 && score > (best?.score || 0)) best = { score, cx, cy };
    }
    if (!best) return '';
    const hues = [];
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) {
      const p = at(best.cx + i, best.cy + j);
      if (i * i + j * j > r * r || navy(...p)) continue;
      const [h, s, v] = hsv(...p);
      if (s > 0.4 && v > 0.45) hues.push((h + 0.5) % 1); // turned half round, so that reds sit together
    }
    if (hues.length < 0.06 * Math.PI * r * r) return '';
    const h = hues.sort((a, b) => a - b)[hues.length >> 1];
    return h > 0.05 && h < 0.18 ? 'slp' : h <= 0.05 || h > 0.9 ? 'frz' : h < 0.36 ? 'psn' : h < 0.485 ? 'fnt' : h < 0.6 ? 'brn' : h < 0.7 ? 'par' : '';
  }

  /** The six icons down one edge: who is out, who has been out and how hurt they are. `out`: how many are out. Null if they aren't there. */
  function edge(g, side, out) {
    // Two versions of the screen, without HP bars under the icons and with them, and streams sit a few pixels off.
    const x0 = side ? W - 110 : 24, w = 86, y0 = 130, h = 410, { data } = g.getImageData(x0, y0, w, h);
    const isPale = (x, y) => { const p = ((y - y0) * w + (x - x0)) * 4; return pale(data[p], data[p + 1], data[p + 2]); };
    // The rim of an icon's square: the drawing inside rarely reaches it.
    const rim = (x, y) => {
      let n = 0;
      for (let d = -16; d <= 16; d += 4) for (const e of [-20, 20]) n += isPale(x + d, y + e) + isPale(x + e, y + d);
      return n / 36;
    };
    let best = null;
    for (const v of [{ y: 167, step: 66, bars: true }, { y: 205, step: 60, bars: false }]) {
      for (let x = side ? 1208 : 56; x <= (side ? 1220 : 72); x += 2) for (let dy = -4; dy <= 4; dy += 2) {
        const rims = [0, 1, 2, 3, 4, 5].map(i => rim(x, v.y + dy + i * v.step)), top = [...rims].sort((a, b) => b - a).slice(0, out);
        const score = top.reduce((a, r) => a + r, 0);
        if (score > (best?.score || 0)) best = { score, x, y: v.y + dy, step: v.step, bars: v.bars, rims, least: top[out - 1] };
      }
    }
    if (!best || best.least < 0.3) return null;
    return best.rims.map((r, i) => {
      const x = best.x, y = best.y + i * best.step, mark = badge(g, x + 28, y + 14, 10);
      const icon = { active: r >= best.least, status: statusOf(mark), fainted: mark === 'fnt', hp: null };
      if (best.bars) icon.hp = smallBar(g, x, y + 29);
      if (icon.fainted) icon.hp = 0;
      return icon;
    });
  }
  /** The thin bar under an icon: HP 0 to 1, or null if that Pokémon hasn't been out yet. */
  function smallBar(g, x, y) {
    const L = 20, w = 2 * L, rows = 6, { data } = g.getImageData(x - L, y - 3, w, rows);
    // A bar is thin: the same colour above or below it is the scene showing through.
    if (share(g, x - L, y + 7, w, 2, barColour, 1) > 0.5 || share(g, x + L + 5, y - 2, 4, 5, barColour, 1) > 0.5) return null;
    let best = null;
    for (let j = 0; j < rows; j++) {
      let on = 0, dark = 0, last = -1;
      for (let i = 0; i < w; i++) {
        const p = (j * w + i) * 4, c = [data[p], data[p + 1], data[p + 2]], [h, s, v] = hsv(...c);
        // Small and blurred, so its colours are paler than the big bar's.
        if (s > 0.35 && v > 0.55 && (h < 0.42 || h > 0.95)) { on++; last = i; } else if (Math.max(...c) < 100) dark++;
      }
      if (on + dark > w * 0.85 && on > 1 && last < on + 4 && (!best || on + dark > best.sum)) best = { sum: on + dark, last };
    }
    return best && Math.min(1, (best.last + 1) / w);
  }

  /** Whether the game's battle screen is in this part of a frame, and all that its colours tell. */
  function look(source, box = { x: 0, y: 0, w: source.width, h: source.height }) {
    const g = framed(source, box);
    const fills = SPECTATOR.map(x => barFill(g, x + 6, 666));
    const sides = [fills.slice(0, 2).some(f => f != null), fills.slice(2).some(f => f != null)];
    if (sides[0] && sides[1]) {
      return {
        view: 'spectator', box,
        slots: SPECTATOR.map((x, i) => fills[i] == null ? null : { side: i >> 1, bar: fills[i], status: statusOf(badge(g, x + 176, 632, 12)) }),
        icons: [0, 1].map(side => edge(g, side, fills.slice(side * 2, side * 2 + 2).filter(f => f != null).length)),
      };
    }
    const opp = OWN.opp.map(x => share(g, x - 66, 78, 18, 20, pink) > 0.5 && share(g, x + 8, 37, 100, 4, pink) > 0.4);
    const mine = OWN.mine.map(x => share(g, x + 8, 624, 140, 4, purple) > 0.5);
    if (opp.some(Boolean) && mine.some(Boolean)) {
      const slot = (on, side, x, y) => on ? { side, bar: barFill(g, x, y), status: '' } : null;
      return {
        view: 'own', box,
        slots: [slot(mine[0], 0, 118, 666), slot(mine[1], 0, 382, 666), slot(opp[0], 1, 814, 78), slot(opp[1], 1, 1078, 78)],
        icons: [null, null], left: [balls(g, 60, 582, 90, 22), balls(g, 1100, 113, 110, 22)],
      };
    }
    return null;
  }
  const statusOf = mark => mark === 'fnt' ? '' : mark;
  /** The green balls beside a player's clock: how many Pokémon they have left. */
  function balls(g, x, y, w, h) {
    const { data } = g.getImageData(x, y, w, h), cols = [];
    for (let i = 0; i < w; i++) { let n = 0; for (let j = 0; j < h; j++) { const p = (j * w + i) * 4, [hue, s, v] = hsv(data[p], data[p + 1], data[p + 2]); if (hue > 0.24 && hue < 0.42 && s > 0.35 && v > 0.45) n++; } cols.push(n >= 2); }
    let width = 0;
    for (const c of cols) if (c) width++;
    return Math.round(width / 16) || null;
  }

  /**
   * The game somewhere inside a bigger picture (a stream with a frame around it): the HP bars' left ends are at known
   * distances from each other, so any two of them give the size and place of the whole screen.
   */
  function find(source) {
    const whole = { x: 0, y: 0, w: source.width, h: source.height };
    if (look(source, whole)) return whole;
    const s = 960 / source.width, c = canvasOf(960, source.height * s), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0, c.width, c.height);
    const { data } = g.getImageData(0, 0, c.width, c.height), w = c.width, h = c.height, runs = [];
    for (let y = Math.round(h * 0.35); y < h; y += 2) {
      for (let x = 1; x < w; x++) {
        const at = i => barColour(data[(y * w + i) * 4], data[(y * w + i) * 4 + 1], data[(y * w + i) * 4 + 2]);
        if (!at(x) || at(x - 1)) continue;
        let end = x;
        while (end < w && at(end)) end++;
        if (end - x >= 6 && end - x < 130) runs.push({ x, y, w: end - x });
        x = end;
      }
    }
    const tried = new Set();
    let best = null;
    for (const a of runs) for (const b of runs) {
      if (b.x <= a.x || Math.abs(a.y - b.y) > 2) continue;
      for (const [i, j] of [[0, 2], [0, 3], [1, 2], [1, 3]]) {
        const k = (b.x - a.x) / (SPECTATOR[j] - SPECTATOR[i]); // picture pixels for one of ours
        if (k < 0.25 || k > 0.75) continue;
        for (const row of [668, 676]) {
          const bx = a.x - (SPECTATOR[i] + 4) * k, by = a.y - row * k;
          if (bx < -4 || by < -4 || bx + W * k > w + 4 || by + H * k > h + 4) continue;
          const key = [bx, by, k * 400].map(v => Math.round(v / 3)).join();
          if (tried.has(key) || tried.size > 60) continue;
          tried.add(key);
          const box = { x: bx / s, y: by / s, w: W * k / s, h: H * k / s }, seen = look(source, box);
          const score = seen ? seen.slots.filter(Boolean).length + (seen.icons[0] ? 2 : 0) + (seen.icons[1] ? 2 : 0) : 0;
          if (score > (best?.score || 3)) best = { box, score };
        }
      }
    }
    return best?.box || null;
  }

  // ---- what the game writes ----

  /**
   * The lines the game writes during a turn. The message is white on the bare scene, always starting at the same
   * place, on one line or two; an ability's banner is two lines beside the edge of its Pokémon's side.
   */
  const MESSAGE = { x: 204, end: 1190, rows: [[531, 563], [573, 607]] };
  const BANNER = { rows: [[262, 292], [292, 324]], right: [960, 1177], left: [103, 320] };
  const CELL = 8;
  /** Rows of the frame as one array of where it's white. */
  function whites(source, box, y0, y1) {
    const c = canvasOf(W, y1 - y0), g = c.getContext('2d', { willReadFrequently: true }), k = box.h / H;
    g.drawImage(source, box.x, box.y + y0 * k, box.w, (y1 - y0) * k, 0, 0, W, y1 - y0);
    const { data } = g.getImageData(0, 0, W, y1 - y0), on = new Uint8Array(W * (y1 - y0));
    // Thin strokes lose brightness when the picture is small.
    const bright = box.w > 1150 ? 208 : box.w > 900 ? 190 : box.w > 700 ? 170 : 150;
    for (let i = 0; i < on.length; i++) on[i] = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > bright ? 1 : 0;
    const count = (a, b, c, d) => { let n = 0; for (let y = c - y0; y < d - y0; y++) for (let x = a; x < b; x++) n += on[y * W + x]; return n; };
    return { count, share: (a, b, c, d) => count(a, b, c, d) / ((b - a) * (d - c)) };
  }
  /** Where a line that starts at `from` ends: at the first wide gap. `step` -1 goes left. */
  function extent(w, from, to, [y0, y1]) {
    const step = to > from ? 1 : -1;
    let last = from, gap = 0;
    for (let x = from; x !== to && gap < 46; x += step) if (w.count(x, x + 1, y0 + 3, y1 - 5) > 1) { last = x; gap = 0; } else gap++;
    return last;
  }
  const print = (w, a, b, rows) => { const out = []; for (const [y0, y1] of rows) for (let x = a; x < b; x += CELL) for (let k = 0; k < 3; k++) out.push(w.count(x, x + CELL, y0 + 9 * k, k < 2 ? y0 + 9 * k + 9 : y1)); return out; };
  /** The lines on the screen now: `at` '' for the message, 'left' or 'right' for a banner; `mark` to tell one from another. */
  function written(source, box) {
    const out = [], m = whites(source, box, 515, 612), [one, two] = MESSAGE.rows;
    // Written at its place, with nothing right above it or in front of it.
    if (m.share(200, 260, 536, 558) > 0.055 && m.share(196, 700, 536, 558) > 0.012 && m.share(196, 700, 520, 530) < 0.012 && m.share(150, 194, 536, 558) < 0.02 && Math.min(m.share(196, 300, 565, 571), m.share(196, 700, 565, 571)) < 0.03) {
      const rows = m.share(200, 260, 578, 602) > 0.05 && m.share(150, 194, 578, 602) < 0.03 ? [one, two] : [one];
      out.push({ at: '', mark: print(m, 196, MESSAGE.end, rows), lines: rows.map(r => [MESSAGE.x - 10, Math.min(W - 40, extent(m, MESSAGE.x, MESSAGE.end, r) + 14), ...r]) });
    }
    const b = whites(source, box, 252, 332);
    for (const at of ['left', 'right']) {
      const [x0, x1] = BANNER[at], near = at === 'left' ? [x0, x0 + 66] : [x1 - 70, x1 - 4];
      const text = BANNER.rows.map(([y0, y1]) => b.share(...near, y0 + 4, y1 - 6)), none = [[254, 260], [289, 294], [325, 331]].map(([y0, y1]) => b.share(x0, x1, y0, y1));
      if (Math.min(...text) < 0.07 || Math.max(...text) > 0.5 || Math.max(...none) > 0.02) continue;
      out.push({ at, mark: print(b, x0, x1, BANNER.rows), lines: BANNER.rows.map(r => (at === 'left' ? [x0 - 8, extent(b, x0, x1, r) + 12, ...r] : [extent(b, x1, x0, r) - 12, x1 + 2, ...r])) });
    }
    return out;
  }
  /** Whether two marks are of the same lines. Looked at three letters at a time: "Sp. Def fell!" isn't "Sp. Atk fell!". */
  function sameLines(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i + 12 <= a.length; i += 3) {
      let off = 0, all = 0;
      for (let k = i; k < i + 12; k++) { off += Math.abs(a[k] - b[k]); all += Math.max(a[k], b[k]); }
      if (off > 0.25 * all + 14) return false;
    }
    return true;
  }
  /** Those lines as text, each with its `at`. */
  async function words(source, box, found, script) {
    const lines = found.flatMap(f => f.lines.map(([x0, x1, y0, y1]) => ({ f, pic: TeamImage.line(source, box, [x0 / W, x1 / W, y0 / H, y1 / H]) }))).filter(l => l.pic);
    if (!lines.length) return [];
    const read = await (await TeamImage.reader(script))(lines.map(l => l.pic));
    return found.map(f => ({ ...(f.at ? { at: f.at } : {}), text: lines.flatMap((l, i) => (l.f === f ? [read[i].trim()] : [])).join(' ').trim() })).filter(s => s.text);
  }

  // ---- text ----
  const place = (box, x0, x1, y0, y1) => TeamImage.line(source_, box, [x0 / W, x1 / W, y0 / H, y1 / H]);
  let source_ = null;

  /** Everything `look` found, with its names and numbers read, and the conditions on the field. */
  async function read(source, seen, script) {
    source_ = source;
    const { box, view } = seen, text = [], digits = [];
    seen.slots.forEach((s, i) => {
      if (!s) return;
      if (view === 'spectator') {
        const x = SPECTATOR[i];
        text.push([i, place(box, x + 4, x + 142, 636, 662)]);
        digits.push([i, place(box, x + 64, x + 123, 672, 699)]);
      } else {
        const x = [...OWN.mine, ...OWN.opp][i], mine = i < 2;
        text.push([i, mine ? place(box, x + 4, x + 158, 625, 650) : place(box, x + 4, x + 154, 36, 61)]);
        digits.push([i, mine ? place(box, x + 64, x + 122, 672, 700) : place(box, x + 86, x + 146, 84, 111)]);
      }
    });
    const zones = view !== 'spectator' ? [] : [
      ['field', [370, 590, 34, 62], [755, 825, 34, 62]],
      ['left', [90, 330, 519, 546], [425, 485, 519, 546]],
      ['right', [745, 960, 519, 546], [1085, 1160, 519, 546]],
    ];
    const [words, numbers] = await Promise.all([TeamImage.reader(script), TeamImage.reader('eng', true)]);
    const counts = zones.map(z => place(box, ...z[2]));
    const names = await words([...text.map(t => t[1]), ...zones.map((z, i) => counts[i] && place(box, ...z[1]))]);
    const nums = await numbers([...digits.map(d => d[1]), ...counts]);
    const slots = seen.slots.map(s => s && { ...s });
    text.forEach(([i], k) => { slots[i].name = names[k]; });
    digits.forEach(([i], k) => { slots[i].number = nums[k]; });
    const conditions = zones.map((z, i) => ({ zone: z[0], text: names[text.length + i], count: nums[digits.length + i] })).filter(c => c.text && /\d/.test(c.count));
    return { ...seen, slots, conditions };
  }

  return { look, find, read, written, sameLines, words };
})();
