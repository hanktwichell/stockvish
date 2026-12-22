// Runs beside app/'s page. It uses only what any user of the page has (its fields, buttons and saved data), so the UI
// needs no desktop code: see DESIGN.md, "The page is not changed".
const { contextBridge, ipcRenderer } = require('electron');

if (location.pathname === '/') {
  // The library's teams and notes, before the page's own script reads them.
  for (const [k, v] of Object.entries(ipcRenderer.sendSync('library:storage'))) localStorage.setItem(k, v);

  contextBridge.executeInMainWorld({
    args: [{
      stored: (k, v) => ipcRenderer.send('page:stored', k, v),
      prompt: (text, value) => ipcRenderer.sendSync('page:prompt', String(text ?? ''), String(value ?? '')),
    }],
    func: desktop => {
      // Saved teams, notes and the regulation go to the main process as the page stores them.
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        setItem.call(this, k, v);
        if (this === window.localStorage && ['vgc.savedTeams', 'vgc.oppNotes', 'vgc.format'].includes(k)) desktop.stored(k, String(v));
      };
      // Electron has no prompt(); the page asks for a team's name with it.
      window.prompt = (text, value) => desktop.prompt(text, value);
      // Copied links open the web version, which everyone has, not this computer's app.
      const copy = navigator.clipboard.writeText.bind(navigator.clipboard);
      let capture = null;
      navigator.clipboard.writeText = async text => {
        const own = `${location.origin}/`;
        if (capture) {
          capture(text.slice(text.indexOf('#')));
          // Nothing was copied, so take back the page's "Link copied."
          setTimeout(() => { document.querySelector('#share-status').textContent = ''; });
          return;
        }
        await copy(text.startsWith(own) ? 'https://hanktwichell.github.io/stockvish/app/site/' + text.slice(own.length) : text);
      };
      /** The board and both teams as the page's own share link (#pos=...), or null without a board. */
      Object.defineProperty(window, '__stockvishPosition', { value: () => new Promise(resolve => {
        if (document.querySelector('#board-card').classList.contains('hidden')) return resolve(null);
        const timer = setTimeout(() => { capture = null; resolve(null); }, 5000);
        capture = hash => { capture = null; clearTimeout(timer); resolve(hash); };
        document.querySelector('#share-position').click();
      }) });
    },
  });

  const $ = s => document.querySelector(s);
  const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
  const fill = (sel, value) => { $(sel).value = value; fire($(sel), 'input'); };
  const useFormat = id => {
    const sel = $('#format');
    if (id && sel.value !== id && [...sel.options].some(o => o.value === id)) { sel.value = id; fire(sel, 'change'); }
  };

  const actions = {
    myTeam({ paste, format }) { useFormat(format); $('[data-tab=battle]').click(); fill('#my-paste', paste); $('#my-paste').scrollIntoView({ block: 'center' }); },
    oppTeam({ paste, format }) {
      useFormat(format);
      $('[data-tab=battle]').click();
      const open = $('input[name=sheets][value=open]');
      if (!open.checked) { open.checked = true; fire(open, 'change'); }
      fill('#opp-paste', paste);
      $('#opp-paste').scrollIntoView({ block: 'center' });
    },
    replay({ source }) {
      $('[data-tab=battle]').click();
      $('#import-card').open = true;
      $('#replay-source').value = source;
      $('#replay-load').click();
      $('#import-card').scrollIntoView();
    },
    library(storage) {
      const teams = localStorage.getItem('vgc.savedTeams') !== storage['vgc.savedTeams'];
      for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
      // The page redraws its saved teams when the regulation is chosen (even the same one).
      if (teams) fire($('#format'), 'change');
    },
    toast,
  };
  let ready = false;
  const waiting = [];
  ipcRenderer.on('page:do', (e, action, arg) => (ready || action === 'toast' ? actions[action](arg) : waiting.push([action, arg])));

  window.addEventListener('DOMContentLoaded', () => {
    // Every game the player loads on purpose is offered to the replay archive.
    $('#replay-load')?.addEventListener('click', () => { const s = $('#replay-source').value.trim(); if (s) ipcRenderer.send('page:replay', s); });
    // The page is ready once its regulations and this regulation's Pokémon are in.
    const t0 = Date.now();
    const timer = setInterval(() => {
      if (!$('#format')?.options.length || (!$('#species-list')?.children.length && Date.now() - t0 < 8000)) return;
      clearInterval(timer);
      setTimeout(() => {
        ready = true;
        for (const [a, arg] of waiting.splice(0)) actions[a](arg);
        ipcRenderer.send('page:ready');
      }, 50);
    }, 100);
  });
}

/** A message in the corner with up to two buttons; in a shadow root, so the page's styles and ours don't meet. */
let toasts;
function toast({ text, buttons = [], id, ms = 6000 }) {
  if (!toasts?.host.isConnected) {
    const host = document.createElement('div');
    host.id = 'stockvish-desktop-toasts';
    document.body.append(host);
    toasts = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `:host{position:fixed;right:20px;bottom:20px;z-index:1000;display:grid;gap:8px;width:min(360px,calc(100vw - 40px));font:15px/1.45 var(--body)}
      .t{background:var(--panel);color:var(--text);border:1px solid var(--muted);border-radius:4px;padding:12px 14px;box-shadow:0 6px 20px #0004;overflow-wrap:anywhere}
      .b{display:flex;gap:8px;margin-top:10px} button{font:inherit;color:inherit;background:var(--panel-2);border:1px solid var(--line);border-radius:4px;padding:4px 12px;cursor:pointer}
      button:first-child{background:var(--accent);border-color:var(--accent);color:var(--on-accent)} button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}`;
    toasts.append(style);
  }
  const box = Object.assign(document.createElement('div'), { className: 't' });
  box.setAttribute('role', 'status');
  box.append(Object.assign(document.createElement('div'), { textContent: text }));
  if (buttons.length) {
    const row = Object.assign(document.createElement('div'), { className: 'b' });
    for (const [i, label] of buttons.entries()) {
      const b = Object.assign(document.createElement('button'), { textContent: label });
      b.addEventListener('click', () => { box.remove(); ipcRenderer.send('toast:answer', id, i); });
      row.append(b);
    }
    box.append(row);
  } else setTimeout(() => box.remove(), ms);
  toasts.append(box);
}
