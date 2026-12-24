/*
 * Reading a team from a picture of Pokémon Champions' team screen, in the browser.
 *
 * The screen has the same layout in every language and on every device: six purple panels, two
 * across and three down, with the text in the same places. So the panels are found by colour, each
 * line of text is cut out by its place in the panel, and the text reader (Tesseract, web/ocr) only
 * ever sees one clean line. What it reads goes to /api/read-team as plain text; matching it to
 * real names is done there (src/data/team-image.ts). The picture itself never leaves the browser.
 */
const TeamImage = (() => {
  /** Places in a panel, as fractions of its width and height: x0, x1, y0, y1. */
  const MOVES_TAB = {
    name: [0.104, 0.418, 0, 0.235],
    ability: [0.115, 0.6, 0.26, 0.48],
    item: [0.115, 0.6, 0.505, 0.735],
    moves: [0.14, 0.38, 0.61, 0.845].map(y => [0.66, 0.95, y - 0.115, y + 0.115]),
  };
  /** Middles of the icons after the name: gender, first type, second type. */
  const ICONS = [0.4415, 0.4905, 0.547].map(x => [x, 0.12]);
  /** And of the type icon before each move. */
  const MOVE_ICONS = [0.14, 0.38, 0.61, 0.845].map(y => [0.631, y]);
  const ROWS = [0.38, 0.615, 0.85];
  const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map((id, i) => {
    const y = ROWS[i % 3], x = i < 3 ? 0 : 0.468;
    return { id, value: [0.285 + x, 0.3675 + x, y - 0.115, y + 0.115], points: [0.43 + x, 0.482 + x, y - 0.115, y + 0.115], label: [0.12 + x, 0.29 + x, y - 0.1, y + 0.1] };
  });
  /** One panel's size and the distance between panels, from the game's own screen. */
  const ASPECT = 750 / 191, ACROSS = 801 / 750, DOWN = 218 / 191;

  function canvasOf(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }

  /** The purple areas of the picture, as boxes {x, y, w, h} in the picture's own pixels. */
  function purpleBoxes(source) {
    const scale = Math.min(1, 1600 / Math.max(source.width, source.height));
    const c = canvasOf(source.width * scale, source.height * scale);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0, c.width, c.height);
    const { data } = g.getImageData(0, 0, c.width, c.height);
    const W = c.width, H = c.height, mask = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
      const r = data[p], gr = data[p + 1], b = data[p + 2];
      mask[i] = b > 110 && b - r > 34 && b - gr > 44 && r > gr - 12 ? 1 : 0;
    }
    const seen = new Uint8Array(W * H), stack = new Int32Array(W * H), out = [];
    for (let s = 0; s < mask.length; s++) {
      if (!mask[s] || seen[s]) continue;
      let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0, top = 0;
      const own = [];
      stack[top++] = s; seen[s] = 1;
      while (top) {
        const i = stack[--top], x = i % W, y = (i - x) / W;
        own.push(i); n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x && mask[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; stack[top++] = i - 1; }
        if (x < W - 1 && mask[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; stack[top++] = i + 1; }
        if (y && mask[i - W] && !seen[i - W]) { seen[i - W] = 1; stack[top++] = i - W; }
        if (y < H - 1 && mask[i + W] && !seen[i + W]) { seen[i + W] = 1; stack[top++] = i + W; }
      }
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      if (w < 90 || h < 22 || n < 0.5 * w * h) continue;
      // The panel's edges are where the purple fills most of the line: a sprite sticking out doesn't count.
      const cols = new Int32Array(w), rows = new Int32Array(h);
      for (const i of own) { cols[(i % W) - x0]++; rows[((i / W) | 0) - y0]++; }
      let a = 0, b = w - 1, t = 0, u = h - 1;
      while (a < b && cols[a] < h * 0.45) a++; while (b > a && cols[b] < h * 0.45) b--;
      while (t < u && rows[t] < w * 0.45) t++; while (u > t && rows[u] < w * 0.45) u--;
      out.push({ x: (x0 + a) / scale, y: (y0 + t) / scale, w: (b - a + 1) / scale, h: (u - t + 1) / scale });
    }
    return out;
  }

  /** Team screens in the picture: each is six panel boxes in the game's order (1 2 / 3 4 / 5 6). */
  function findScreens(source) {
    const boxes = purpleBoxes(source).filter(b => Math.abs(b.w / b.h / ASPECT - 1) < 0.16);
    const used = new Set(), screens = [];
    const near = (a, b, w) => Math.abs(a - b) < 0.07 * w;
    for (const seed of [...boxes].sort((a, b) => b.w - a.w)) {
      if (used.has(seed)) continue;
      const at = new Map([[seed, [0, 0]]]), queue = [seed];
      used.add(seed);
      while (queue.length) {
        const p = queue.pop(), [col, row] = at.get(p);
        for (const q of boxes) {
          if (used.has(q) || !near(q.w, p.w, p.w)) continue;
          for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (near(q.x - p.x, dc * ACROSS * p.w, p.w) && near(q.y - p.y, dr * DOWN * p.h, p.w)) { at.set(q, [col + dc, row + dr]); used.add(q); queue.push(q); break; }
          }
        }
      }
      if (at.size < 4) continue;
      const cells = [...at], c0 = Math.min(...cells.map(([, c]) => c[0])), r0 = Math.min(...cells.map(([, c]) => c[1]));
      if (cells.some(([, c]) => c[0] - c0 > 1 || c[1] - r0 > 2)) continue;
      // One grid for all six, from the middle values: steadier than six separate boxes, and it fills in a missed one.
      const mid = list => { const s = [...list].sort((a, b) => a - b); return s[s.length >> 1]; };
      const w = mid(cells.map(([b]) => b.w)), h = mid(cells.map(([b]) => b.h));
      const x = mid(cells.map(([b, c]) => b.x - (c[0] - c0) * ACROSS * w)), y = mid(cells.map(([b, c]) => b.y - (c[1] - r0) * DOWN * h));
      screens.push({ panels: [0, 1, 2, 3, 4, 5].map(i => ({ x: x + (i % 2) * ACROSS * w, y: y + (i >> 1) * DOWN * h, w, h })) });
    }
    screens.sort((a, b) => a.panels[0].y - b.panels[0].y || a.panels[0].x - b.panels[0].x);
    for (const s of screens) s.tab = tabOf(source, s);
    return screens;
  }

  function pixels(source, panel, [x0, x1, y0, y1], height, wide = 1) {
    const sx = panel.x + x0 * panel.w, sy = panel.y + y0 * panel.h, sw = (x1 - x0) * panel.w, sh = (y1 - y0) * panel.h;
    const c = canvasOf(sw * height / sh * wide, height), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return { c, g, img: g.getImageData(0, 0, c.width, c.height) };
  }

  /** The Stats tab has a white shield at the bottom left of every panel; the other tab has nothing there. */
  function tabOf(source, screen) {
    let white = 0, all = 0;
    for (const p of screen.panels) {
      const { data } = pixels(source, p, [0.05, 0.1, 0.78, 0.95], 24).img;
      for (let i = 0; i < data.length; i += 4) { all++; if (Math.min(data[i], data[i + 1], data[i + 2]) > 185) white++; }
    }
    return white / all > 0.15 ? 'stats' : 'moves';
  }

  /** One line of white text (or `dark` text on white) as clean black on white, at a size the reader likes. `wide`: stretched, for narrow letters; heavy ones read better at a smaller `height`. */
  function line(source, panel, place, { dark, wide = 1, height: H = 56 } = {}) {
    const PAD = 12;
    const { c, g, img } = pixels(source, panel, place, H, wide), d = img.data;
    if (dark) for (let i = 0; i < d.length; i++) if (i % 4 < 3) d[i] = 255 - d[i];
    const light = new Uint8Array(d.length / 4), count = new Uint32Array(256);
    // White is the only thing on the panel that is bright in all three colours.
    for (let i = 0; i < light.length; i++) { const v = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); light[i] = v; count[v]++; }
    const at = share => { let n = 0; for (let v = 0; v < 256; v++) { n += count[v]; if (n >= share * light.length) return v; } return 255; };
    const back = at(0.5), lo = back + 14, hi = Math.max(at(0.99), lo + 40);
    if (at(0.995) - back < 45) return null; // nothing written here (no item, or fewer than four moves)
    for (let i = 0; i < light.length; i++) { const v = 255 - Math.max(0, Math.min(255, (light[i] - lo) / (hi - lo) * 255)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    const out = canvasOf(c.width + 2 * PAD, H + 2 * PAD), o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height); o.drawImage(c, PAD, PAD);
    return out;
  }

  /** The colours of icons at these places (their commonest colour: the drawing on them is white). */
  function icons(source, panel, places) {
    return places.map(([x, y]) => {
      const { data } = pixels(source, panel, [x - 0.016, x + 0.016, y - 0.065, y + 0.065], 24).img, seen = new Map();
      for (let i = 0; i < data.length; i += 4) {
        if (Math.min(data[i], data[i + 1], data[i + 2]) > 200) continue;
        const key = (data[i] >> 4 << 8) | (data[i + 1] >> 4 << 4) | (data[i + 2] >> 4), had = seen.get(key) || [0, 0, 0, 0];
        had[0]++; had[1] += data[i]; had[2] += data[i + 1]; had[3] += data[i + 2];
        seen.set(key, had);
      }
      const top = [...seen.values()].sort((a, b) => b[0] - a[0])[0] || [1, 0, 0, 0];
      return [1, 2, 3].map(k => Math.round(top[k] / top[0]));
    });
  }

  /** The nature's mark next to a stat's name: 1 raised (pink), -1 lowered (blue), 0 none. */
  function arrow(source, panel, place) {
    const { data } = pixels(source, panel, place, 40).img;
    let up = 0, down = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r > 200 && r - g > 60 && b < r) up++;
      else if (b > 190 && b - r > 60 && g - r > 40) down++;
    }
    return { up, down };
  }

  // ---- the text reader ----
  /** Letters of the reader for each script the game uses. One Latin set reads all the European languages. */
  const SCRIPTS = ['eng', 'jpn', 'kor', 'chi_tra', 'chi_sim'];
  const readers = new Map(), open = [];
  /** Goes up when the readers are let go, so that a reading still under way stops there. */
  let round = 0;

  /** A line reader for a script, kept for the next picture. Two at once where the machine has the cores. */
  function reader(script, digits) {
    const key = script + (digits ? '#' : '');
    if (!readers.has(key)) {
      const base = new URL('ocr/', document.baseURI).href;
      const mine = round, make = async () => {
        await loadScript(base + 'tesseract.min.js');
        const one = async () => {
          const w = await Tesseract.createWorker(script, 1, { workerPath: base + 'worker.min.js', corePath: base + 'tesseract-core-simd-lstm.wasm.js', langPath: base.replace(/\/$/, ''), cacheMethod: 'none' });
          await w.setParameters({ tessedit_pageseg_mode: '7', ...(digits ? { tessedit_char_whitelist: '0123456789' } : {}) });
          return w;
        };
        const gone = () => mine !== round;
        const workers = await Promise.all(Array.from({ length: (navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1 }, one));
        if (gone()) { for (const w of workers) w.terminate(); throw new Error('Stopped'); }
        open.push(...workers);
        return async (canvases, onLine) => {
          const out = new Array(canvases.length);
          let next = 0;
          await Promise.all(workers.map(async w => { while (next < canvases.length) { if (gone()) throw new Error('Stopped'); const i = next++; out[i] = canvases[i] ? (await w.recognize(canvases[i])).data.text.trim() : ''; onLine?.(); } }));
          return out;
        };
      };
      const p = make();
      p.catch(() => readers.delete(key));
      readers.set(key, p);
    }
    return readers.get(key);
  }
  let loading = null;
  function loadScript(src) {
    return loading ||= new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok;
      s.onerror = () => { loading = null; no(new Error('Could not load the text reader. Check your connection and try again.')); };
      document.head.append(s);
    });
  }

  /** Lets go of the readers' memory (they load again in about a second). */
  let held = false;
  function close() {
    if (held) return;
    round++;
    readers.clear();
    for (const w of open.splice(0)) w.terminate();
  }

  /** The text of a Moves tab: six of {name, ability, item, moves}. */
  async function readMoves(source, screen, script, onLine) {
    const read = await reader(script), crops = [];
    for (const p of screen.panels) for (const place of [MOVES_TAB.name, MOVES_TAB.ability, MOVES_TAB.item, ...MOVES_TAB.moves]) crops.push(line(source, p, place));
    const t = await read(crops, onLine);
    return screen.panels.map((_, i) => ({ name: t[i * 7], ability: t[i * 7 + 1], item: t[i * 7 + 2], moves: t.slice(i * 7 + 3, i * 7 + 7), icons: icons(source, screen.panels[i], ICONS), moveIcons: icons(source, screen.panels[i], MOVE_ICONS) }));
  }

  /** The names on either tab, in one script: a quick first look to see which language it is. */
  async function readNames(source, screen, script) {
    return (await reader(script))(screen.panels.map(p => line(source, p, MOVES_TAB.name)));
  }

  /** The numbers of a Stats tab: six of {name, stats: {hp: {value, points, up, down}, atk: …}}. */
  async function readStats(source, screen, script, onLine) {
    const names = await readNames(source, screen, script), read = await reader('eng', true), crops = [];
    for (const p of screen.panels) for (const s of STATS) crops.push(line(source, p, s.value), line(source, p, s.points));
    const t = await read(crops, onLine);
    return screen.panels.map((p, i) => ({ name: names[i], stats: Object.fromEntries(STATS.map((s, k) => [s.id, { value: t[i * 12 + k * 2], points: t[i * 12 + k * 2 + 1], ...arrow(source, p, s.label) }])) }));
  }

  // ---- the team sheet official broadcasts show between games ----
  const FRAME = { w: 1280, h: 720 };
  /**
   * The broadcast's open team sheet in a video frame, or null. Six panels in two columns fill the left or the right
   * half; they're known by the white boxes for the nature and the red rows of the moves. `side`: whose it is, 0 for the
   * left player: a player's sheet is shown on the other half from the player, who sits on their own side of the table.
   */
  function findSheet(source) {
    const c = canvasOf(FRAME.w, FRAME.h), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0, FRAME.w, FRAME.h);
    const { data } = g.getImageData(0, 0, FRAME.w, FRAME.h);
    const at = (x, y) => (y * FRAME.w + x) * 4;
    const white = (x, y) => { const p = at(x, y); return Math.min(data[p], data[p + 1], data[p + 2]) > 215; };
    const red = (x, y) => { const p = at(x, y); return data[p] > 160 && data[p + 1] < 70 && data[p + 2] < 105; };
    const fits = [];
    for (let x = 0; x < 690; x += 2) {
      let n = 0;
      for (const col of [0, 305]) for (const row of [0, 201, 402]) {
        n += white(x + 111 + col, 146 + row) + white(x + 164 + col, 146 + row);
        for (const m of [0, 31, 62, 92]) n += red(x + 144 + col, 184 + row + m);
      }
      if (n >= 33) fits.push(x);
    }
    if (!fits.length) return null;
    // Exactly where: by the left ends of the white boxes.
    const rough = fits[fits.length >> 1], edges = [];
    for (const col of [0, 305]) for (const row of [0, 201, 402]) for (let i = rough + 84; i < rough + 128; i++) {
      if (white(i + col, 146 + row) && white(i + col + 3, 146 + row) && white(i + col, 157 + row)) { edges.push(i - 101); break; }
    }
    if (edges.length < 4) return null;
    const x = edges.sort((a, b) => a - b)[edges.length >> 1];
    // An item's name starts right after its picture, which is in a white box.
    const items = [];
    for (const row of [0, 201, 402]) for (const col of [0, 305]) {
      let end = 0;
      for (let i = x + col + 196; i < x + col + 246; i++) {
        let n = 0;
        for (let y = 262; y < 278; y++) { const p = at(i, y + row); if (Math.min(data[p], data[p + 1], data[p + 2]) > 170) n++; }
        if (n >= 12) end = i;
      }
      items.push(end ? end + 3 - x - col : 214);
    }
    return { x, side: x > 320 ? 0 : 1, items };
  }
  const ITEM = { wide: 1.4, height: 40 };
  const SHEET_LINES = 48 + 30;
  /** The text of a broadcast's team sheet, as readMoves gives it, with each nature. English only. */
  async function readSheet(source, sheet, onLine) {
    const read = await reader('eng'), crops = [], all = { x: 0, y: 0, w: source.width, h: source.height };
    const cut = (x0, x1, y0, y1, how) => crops.push(line(source, all, [(sheet.x + x0) / FRAME.w, (sheet.x + x1) / FRAME.w, y0 / FRAME.h, y1 / FRAME.h], how));
    for (const row of [0, 201, 402]) for (const col of [0, 305]) {
      const i = crops.length / 8;
      cut(col + 20, col + 215, row + 106, row + 131, { wide: 1.5, height: 27 });
      cut(col + 4, col + 98, row + 140, row + 165);
      cut(col + sheet.items[i], col + 277, row + 258, row + 281, ITEM);
      for (const m of [0, 30.7, 61.4, 92]) cut(col + 41, col + 166, row + 171 + m, row + 195 + m);
      cut(col + 104, col + 166, row + 140, row + 165, { dark: true });
    }
    // The short bold words read better at one size or the other, so both are kept.
    for (const row of [0, 201, 402]) for (const col of [0, 305]) {
      cut(col + 4, col + 98, row + 140, row + 165, { wide: 1.3 });
      for (const m of [0, 30.7, 61.4, 92]) cut(col + 41, col + 166, row + 171 + m, row + 195 + m, { wide: 1.3 });
    }
    const t = await read(crops, onLine);
    const both = (a, b) => (a === b ? a : [a, b].filter(Boolean).join('\n'));
    return [0, 1, 2, 3, 4, 5].map(i => ({ name: t[i * 8], ability: both(t[i * 8 + 1], t[48 + i * 5]), item: t[i * 8 + 2], moves: [0, 1, 2, 3].map(k => both(t[i * 8 + 3 + k], t[49 + i * 5 + k])), nature: t[i * 8 + 7] }));
  }

  /** Lines of text in a tab, for showing progress. */
  const LINES = { moves: 42, stats: 72, sheet: SHEET_LINES };

  /** Keeps the readers loaded while a video is being read, whoever else is done with them. */
  function hold(on) { held = on; if (!on) close(); }

  return { hold, findScreens, readMoves, readNames, readStats, findSheet, readSheet, close, line, reader, SCRIPTS, LINES };
})();
