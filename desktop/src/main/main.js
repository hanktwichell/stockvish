import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, nativeTheme, net, protocol, session, shell } from 'electron';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { EngineService } from '../engine/service.js';
import { classify, describeLog, fileName, formatPosition, formatTeam } from './documents.js';
import { Library } from './library.js';
import { buildMenu } from './menu.js';
import { startServer } from './server.js';
import { Settings } from './settings.js';
import { startUpdates } from './updates.js';
import { watchReplays } from './watcher.js';

const HERE = import.meta.dirname;
const WINDOWS = path.join(HERE, '..', 'windows');
const PAYLOAD = app.isPackaged ? path.join(process.resourcesPath, 'payload') : path.join(HERE, '..', '..', 'build', 'payload');
const BIN = app.isPackaged ? path.join(PAYLOAD, 'bin') : path.join(HERE, '..', '..', 'build', 'bin', process.arch);
const ORIGIN = 'stockvish://app';
const SCHEME = { scheme: 'stockvish', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } };

// Chromium fetches optional components (Widevine and the like) by itself; nothing here uses them.
app.commandLine.appendSwitch('disable-component-update');
protocol.registerSchemesAsPrivileged([SCHEME]);
if (!app.requestSingleInstanceLock()) app.exit(0);

const info = JSON.parse(readFileSync(path.join(PAYLOAD, 'payload.json'), 'utf8'));
const userData = app.getPath('userData');
const logFile = path.join(userData, 'stockvish.log');
mkdirSync(userData, { recursive: true });
writeFileSync(logFile, '');
const log = line => { try { appendFileSync(logFile, `${new Date().toISOString()} ${line}\n`); } catch { /* disk full */ } };

const settings = new Settings(path.join(userData, 'settings.json'), {
  library: path.join(app.getPath('documents'), 'Stockvish'), watchFolder: app.getPath('downloads'),
});
let win = null, settingsWin = null, server = null, engine = null, library = null, stopWatch = () => {}, pageReady = false, quitting = false;
let format = 'gen9championsvgc2026regmd';
/** Things to do once the page is up: files opened before the window existed. */
const pending = [];

/* ---------------- the page ---------------- */

const tell = (action, arg) => win?.webContents.send('page:do', action, arg);
const answers = new Map();
let toastId = 0;
function toast(text, buttons = [], onAnswer) {
  const id = ++toastId;
  if (onAnswer) answers.set(id, onAnswer);
  tell('toast', { text, buttons, id });
}
const inPage = js => win.webContents.executeJavaScript(js, true);
const field = sel => inPage(`document.querySelector(${JSON.stringify(sel)})?.value ?? ''`);
const showError = (title, e) => dialog.showMessageBox(win, { type: 'error', message: title, detail: String(e?.message || e) });

/** Everything on stockvish://app: app/'s server, plus the engine and sprites. A fixed origin keeps the page's saved data
 *  where it is, whatever port the server gets. */
async function handle(request) {
  const url = new URL(request.url);
  if (url.host !== 'app') return new Response('Not found', { status: 404 });
  if (url.pathname === '/desktop/engine') return engineAnswer(await request.json());
  if (url.pathname === '/desktop/loading') return new Response(readFileSync(path.join(WINDOWS, 'loading.html')), { headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (url.pathname.startsWith('/desktop/sprites/')) return sprite(url.pathname.slice('/desktop/sprites/'.length));
  if (!server) return new Response('Starting', { status: 503 });
  const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer();
  const res = await fetch(server.base + url.pathname + url.search, { method: request.method, headers: { 'content-type': request.headers.get('content-type') || 'application/json' }, body });
  return new Response(res.status === 204 ? null : res.body, { status: res.status, headers: { 'content-type': res.headers.get('content-type') || 'application/octet-stream' } });
}

/**
 * The engine's answer as JSON, stopping the search if the page stops waiting (it ends its worker to cancel). Electron
 * doesn't abort `request.signal` for that, but it does close the response, which it notices when something is written:
 * so spaces, which JSON allows, go out while the engine thinks.
 */
function engineAnswer(msg) {
  const gone = new AbortController();
  const bytes = text => new TextEncoder().encode(text);
  let beat;
  return new Response(new ReadableStream({
    async start(c) {
      beat = setInterval(() => { try { c.enqueue(bytes(' ')); } catch { clearInterval(beat); } }, 250);
      const out = await engine.ask(msg, gone.signal).catch(e => ({ error: e.message }));
      clearInterval(beat);
      if (gone.signal.aborted) return;
      c.enqueue(bytes(JSON.stringify(out)));
      c.close();
    },
    cancel() { clearInterval(beat); gone.abort(); },
  }), { headers: { 'content-type': 'application/json' } });
}

/** Showdown's sprites, kept on disk after the first time so they are there offline. */
async function sprite(name) {
  if (!/^[a-z0-9]+\/[a-z0-9-]+\.png$/.test(name)) return new Response('Not found', { status: 404 });
  const file = path.join(userData, 'cache', 'sprites', name);
  const png = data => new Response(data, { headers: { 'content-type': 'image/png' } });
  if (existsSync(file)) return png(readFileSync(file));
  try {
    // A session of its own: the page's one sends sprite requests here, this one included.
    const res = await session.fromPartition('sprites').fetch(`https://play.pokemonshowdown.com/sprites/${name}`);
    if (!res.ok) return new Response('Not found', { status: 404 });
    const data = Buffer.from(await res.arrayBuffer());
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, data);
    return png(data);
  } catch { return new Response('Offline', { status: 404 }); }
}

/** Game reviews run inside app/'s server, which reaches the engine here (src/engine/bridge-worker.js). */
function engineEndpoint() {
  const token = randomBytes(24).toString('hex');
  return new Promise((resolve, reject) => {
    const s = createServer(async (req, res) => {
      if (req.method !== 'POST' || req.headers.authorization !== token) { res.writeHead(403); return res.end(); }
      const gone = new AbortController();
      res.on('close', () => gone.abort());
      try {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const out = await engine.ask(JSON.parse(Buffer.concat(chunks).toString('utf8')), gone.signal);
        res.end(JSON.stringify(out));
      } catch (e) { res.end(JSON.stringify({ error: e.message })); }
    });
    s.on('error', reject).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${s.address().port}/`, token }));
  });
}

/* ---------------- files ---------------- */

function remember(file) {
  settings.set({ recent: [file, ...settings.value.recent.filter(f => f !== file)] });
  app.addRecentDocument(file);
  refreshMenu();
}

/** Puts a document (see documents.js classify) into the app. `from` names it in messages. */
async function openDocument(doc, from) {
  if (doc.kind === 'position') {
    await inPage(`location.hash = ${JSON.stringify(doc.hash)}; location.reload()`);
    return true;
  }
  if (doc.kind === 'replay') { tell('replay', { source: doc.source }); return true; }
  if (doc.teams.length > 1) {
    const { response } = await dialog.showMessageBox(win, { type: 'question', message: `${from} has ${doc.teams.length} teams.`, detail: `Add them to your saved teams?\n\n${doc.teams.map(t => t.name || 'Unnamed team').join('\n')}`, buttons: ['Add teams', 'Cancel'], cancelId: 1 });
    if (response !== 0) return false;
    await library.addTeams(doc.teams);
    tell('library', library.storage());
    toast(`Added ${doc.teams.length} teams to your saved teams.`);
    return true;
  }
  const [team] = doc.teams;
  const { response } = await dialog.showMessageBox(win, { type: 'question', message: `Whose team is ${team.name || from}?`, buttons: ['Mine', "Opponent's", 'Cancel'], cancelId: 2 });
  if (response === 2) return false;
  tell(response === 0 ? 'myTeam' : 'oppTeam', team);
  return true;
}

async function openFile(file) {
  if (!pageReady) { pending.push(() => openFile(file)); return; }
  win.show();
  try {
    if (statSync(file).size > 20e6) throw new Error('The file is too large to be a team or a battle.');
    const doc = classify(readFileSync(file, 'utf8'));
    if (!doc) throw new Error('Stockvish opens Showdown teams, battle replays and logs, and saved positions.');
    if (await openDocument(doc, path.basename(file))) remember(file);
  } catch (e) {
    settings.set({ recent: settings.value.recent.filter(f => f !== file || existsSync(f)) });
    refreshMenu();
    showError(`Can't open ${path.basename(file)}`, e);
  }
}

async function save(name, dir, ext, kind, text) {
  mkdirSync(dir, { recursive: true });
  const { filePath } = await dialog.showSaveDialog(win, { defaultPath: path.join(dir, fileName(name) + ext), filters: [{ name: kind, extensions: [ext.slice(1)] }] });
  if (!filePath) return;
  try { writeFileSync(filePath, text); remember(filePath); toast(`Saved ${path.basename(filePath)}.`); } catch (e) { showError(`Can't save ${path.basename(filePath)}`, e); }
}

const commands = {
  async open() {
    const { filePaths } = await dialog.showOpenDialog(win, {
      defaultPath: settings.value.library, properties: ['openFile'],
      filters: [{ name: 'Teams, replays and positions', extensions: ['txt', 'html', 'htm', 'log', 'json', 'stockvish'] }, { name: 'All files', extensions: ['*'] }],
    });
    if (filePaths[0]) openFile(filePaths[0]);
  },
  openRecent: file => openFile(file),
  clearRecent() { settings.set({ recent: [] }); app.clearRecentDocuments(); refreshMenu(); },
  async paste() {
    const doc = classify(await clipboard.readText());
    if (doc) openDocument(doc, 'The clipboard');
    else toast('The clipboard has no team, replay link, battle log or position link.');
  },
  async saveMyTeam() {
    const paste = (await field('#my-paste')).trim();
    if (!paste) return toast('Paste your team in the Battle Assistant first.');
    const name = await field('#my-saved') || 'My team';
    await save(name, path.join(settings.value.library, 'Teams'), '.txt', 'Showdown team', formatTeam({ name, format, paste }));
  },
  async saveOppTeam() {
    const paste = (await inPage(`document.querySelector('input[name=sheets][value=open]').checked ? document.querySelector('#opp-paste').value : document.querySelector('#opp-team details pre')?.textContent ?? ''`)).trim();
    if (!paste) return toast("Enter the opponent's team in the Battle Assistant first.");
    // Outside Teams/, which fills the saved teams menu.
    await save("Opponent's team", path.join(settings.value.library, 'Opponents'), '.txt', 'Showdown team', formatTeam({ name: "Opponent's team", format, paste }));
  },
  async saveReplay() {
    const source = (await field('#replay-source')).trim();
    if (!source) return toast('Load a replay in the Battle Assistant first.');
    try {
      const text = await replayLog(source);
      await save(describeLog(text).baseName, path.join(settings.value.library, 'Replays'), '.log', 'Battle log', text);
    } catch (e) { showError("Can't save this replay", e); }
  },
  async savePosition() {
    const hash = await inPage('window.__stockvishPosition()');
    if (!hash) return toast('There is no board to save yet. Analyse a team preview or load a replay first.');
    const title = `Position, turn ${await field('#turn') || 1}`;
    await save(title, path.join(settings.value.library, 'Positions'), '.stockvish', 'Stockvish position', formatPosition(hash, title));
  },
  showLibrary: () => shell.openPath(settings.value.library),
  settings: openSettings,
  onTop() { settings.set({ onTop: !settings.value.onTop }); applySettings(); },
  website: () => shell.openExternal('https://hanktwichell.github.io/stockvish/'),
  showLog: () => shell.showItemInFolder(logFile),
  checkUpdates: () => updates.check(true),
};

/** The battle log behind what the import box holds: itself, or the replay it links to (already kept by offline.mjs). */
async function replayLog(source) {
  const doc = classify(source) || classify(`https://replay.pokemonshowdown.com/${source}`);
  if (doc?.kind !== 'replay') throw new Error('That is not a replay link or a battle log.');
  if (doc.source.includes('\n')) return doc.source;
  const id = doc.source.split('/').pop();
  const kept = path.join(userData, 'cache', 'replays', `${id}.json`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8')).log;
  const res = await net.fetch(`${doc.source}.log`);
  if (!res.ok) throw new Error(`Showdown answered HTTP ${res.status}.`);
  return res.text();
}

/* ---------------- windows ---------------- */

const refreshMenu = () => Menu.setApplicationMenu(buildMenu({ commands, settings: settings.value, mac: process.platform === 'darwin' }));

const webOnly = contents => {
  contents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  contents.on('will-navigate', (e, url) => {
    if (new URL(url).origin === ORIGIN || url.startsWith(`${ORIGIN}/`)) return;
    e.preventDefault();
    if (/^https?:/.test(url)) shell.openExternal(url);
  });
};

/** app/web/brand.css's --bg, so that a window isn't white before its page has loaded. */
const background = () => (nativeTheme.shouldUseDarkColors ? '#0f1a15' : '#f2f5f0');

function openMain() {
  const w = settings.value.window || { width: 1440, height: 960 };
  win = new BrowserWindow({
    ...w, minWidth: 480, minHeight: 500, title: 'Stockvish', backgroundColor: background(), alwaysOnTop: settings.value.onTop,
    icon: process.platform === 'linux' ? path.join(PAYLOAD, 'app', 'web', 'img', 'icon-512.png') : undefined,
    webPreferences: { preload: path.join(HERE, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  });
  webOnly(win.webContents);
  win.webContents.on('did-start-navigation', e => { if (e.isMainFrame && !e.isSameDocument) pageReady = false; });
  win.on('close', () => { if (!win.isMinimized()) settings.set({ window: win.getNormalBounds() }); });
  win.on('closed', () => { win = null; settingsWin?.close(); });
}

function openSettings() {
  if (settingsWin) return settingsWin.focus();
  settingsWin = new BrowserWindow({
    parent: win || undefined, width: 620, height: 760, minWidth: 420, minHeight: 400, title: 'Settings', backgroundColor: background(), minimizable: false, fullscreenable: false,
    webPreferences: { preload: path.join(WINDOWS, 'settings-preload.cjs'), sandbox: true, contextIsolation: true },
  });
  settingsWin.setMenuBarVisibility(false);
  webOnly(settingsWin.webContents);
  settingsWin.loadFile(path.join(WINDOWS, 'settings.html'));
  settingsWin.on('closed', () => { settingsWin = null; });
}

/** prompt() for the page: a small window; the page waits for the answer, as it does in a browser. */
function askText(text, value) {
  return new Promise(resolve => {
    const w = new BrowserWindow({
      parent: win, modal: true, width: 440, height: 150, useContentSize: true, resizable: false, minimizable: false, title: text, backgroundColor: background(),
      webPreferences: { preload: path.join(WINDOWS, 'prompt-preload.cjs'), sandbox: true, contextIsolation: true },
    });
    w.setMenuBarVisibility(false);
    let answer = null;
    w.webContents.ipc.handle('prompt:get', () => ({ text, value }));
    w.webContents.ipc.on('prompt:answer', (e, v) => { answer = v; w.close(); });
    w.on('closed', () => resolve(answer));
    w.loadFile(path.join(WINDOWS, 'prompt.html'));
  });
}

/* ---------------- settings in effect ---------------- */

function openLibrary() {
  library?.close();
  const teams = library && [...library.teams.values()];
  library = new Library(settings.value.library, {
    trash: f => shell.trashItem(f), format: () => format, onChange: () => tell('library', library.storage()),
  });
  return teams;
}

function applySettings() {
  stopWatch();
  stopWatch = () => {};
  if (settings.value.watch && settings.value.watchFolder) {
    stopWatch = watchReplays(settings.value.watchFolder, r => {
      toast(`New replay: ${r.title}`, ['Open', 'Not now'], i => { if (i === 0) openFile(r.file); });
      if (win && !win.isFocused()) win.flashFrame(true);
    });
  }
  win?.setAlwaysOnTop(settings.value.onTop);
  refreshMenu();
}

const settingsView = () => ({ settings: settings.value, engine: engine.status(), version: app.getVersion(), commit: info.commit, updates: updates.state() });

ipcMain.on('library:storage', e => { e.returnValue = library.storage(); });
ipcMain.on('page:stored', (e, key, value) => {
  if (key === 'vgc.format') format = value;
  else library.pageStored(key, value).catch(err => { log(`library: ${err.stack}`); showError("Can't write to the library folder", err); });
});
ipcMain.on('page:prompt', async (e, text, value) => { e.returnValue = await askText(text, value); });
ipcMain.on('page:replay', async (e, source) => {
  if (!settings.value.archive) return;
  // The page is fetching the same game; let it, then read it from the kept copy.
  if (!source.includes('\n')) await new Promise(r => setTimeout(r, 5000));
  try { library.archive(await replayLog(source)); } catch (err) { log(`archive: ${err.message}`); }
});
ipcMain.on('page:ready', () => { pageReady = true; for (const f of pending.splice(0)) f(); });
ipcMain.on('toast:answer', (e, id, i) => { answers.get(id)?.(i); answers.delete(id); });
ipcMain.handle('settings:get', settingsView);
ipcMain.handle('settings:set', async (e, change) => {
  const before = settings.value;
  settings.set(change);
  if (settings.value.library !== before.library) {
    try {
      const teams = openLibrary();
      // A new, empty folder starts with the teams you had; a folder with teams in it is used as it is.
      if (!library.teams.size && teams?.length) await library.addTeams(teams);
      tell('library', library.storage());
    } catch (err) {
      settings.set({ library: before.library });
      openLibrary();
      showError("Can't use that folder", err);
    }
  }
  applySettings();
  return settingsView();
});
ipcMain.handle('settings:folder', async (e, key) => {
  const { filePaths } = await dialog.showOpenDialog(settingsWin, { defaultPath: settings.value[key], properties: ['openDirectory', 'createDirectory'] });
  return filePaths[0] || null;
});

/* ---------------- start and stop ---------------- */

/** A file or stockvish:// link given on the command line (Windows and Linux open files this way). */
function openArguments(argv) {
  for (const a of argv.slice(app.isPackaged ? 1 : 2)) {
    if (a.startsWith('stockvish://')) openLink(a);
    else if (!a.startsWith('-') && existsSync(a) && statSync(a).isFile()) openFile(path.resolve(a));
  }
}
function openLink(url) {
  const doc = classify(url);
  if (doc?.kind !== 'position') return;
  if (pageReady) openDocument(doc, 'The link'); else pending.push(() => openDocument(doc, 'The link'));
}
app.on('open-file', (e, file) => { e.preventDefault(); openFile(file); });
app.on('open-url', (e, url) => { e.preventDefault(); openLink(url); });
app.on('second-instance', (e, argv, cwd) => {
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  openArguments(argv.map(a => (existsSync(path.resolve(cwd, a)) ? path.resolve(cwd, a) : a)));
});

const updates = startUpdates({ settings, log, notify: toast, isReady: () => pageReady });

async function launchServer(env) {
  server = await startServer({
    payload: PAYLOAD, cache: path.join(userData, 'cache'), env, log: l => log(`server: ${l}`),
    onExit: async (code, output) => {
      server = null;
      if (quitting) return;
      log(`server ended (${code})`);
      const { response } = await dialog.showMessageBox(win, { type: 'error', message: "Stockvish's server stopped.", detail: output.slice(-600), buttons: ['Restart it', 'Quit'] });
      if (response === 1) return app.quit();
      try { await launchServer(env); win?.loadURL(`${ORIGIN}/`); } catch (e) { fail(e); }
    },
  });
}
function fail(e) { log(e.stack); dialog.showErrorBox("Stockvish can't start", `${e.message}\n\nLog: ${logFile}`); app.exit(1); }

app.whenReady().then(async () => {
  protocol.handle('stockvish', handle);
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['https://play.pokemonshowdown.com/sprites/*'] }, (d, cb) =>
    cb({ redirectURL: `${ORIGIN}/desktop/sprites/${new URL(d.url).pathname.replace(/^\/sprites\//, '')}` }));
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'clipboard-sanitized-write'));
  if (app.isPackaged) app.setAsDefaultProtocolClient('stockvish');
  try { openLibrary(); } catch (e) {
    // The folder is on a drive that isn't there, or can't be written.
    log(e.stack);
    settings.set({ library: path.join(userData, 'Library') });
    openLibrary();
    pending.push(() => showError('Your library folder is not available', `Using ${settings.value.library} for now. Choose another in Settings.\n\n${e.message}`));
  }
  const exe = process.platform === 'win32' ? 'stockvish-engine.exe' : 'stockvish-engine';
  engine = new EngineService({ binary: path.join(BIN, exe), wasmDir: path.join(PAYLOAD, 'engine-wasm'), wasmHost: path.join(PAYLOAD, 'app', 'scripts', 'rust-host.cjs') }, () => settings.value, log);
  openMain();
  applySettings();
  const loading = win.loadURL(`${ORIGIN}/desktop/loading`).catch(e => log(e.message));
  const { url, token } = await engineEndpoint();
  await launchServer({ VGC_ENGINE_DIST: path.join(PAYLOAD, 'engine-bridge'), STOCKVISH_ENGINE_URL: url, STOCKVISH_ENGINE_TOKEN: token });
  // Not before the loading page is done: Electron would report its interrupted load as a failure of this one.
  await loading;
  if (!win) return;
  await win.loadURL(`${ORIGIN}/`);
  openArguments(process.argv);
  updates.check(false);
}).catch(fail);

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { stopWatch(); server?.stop(); engine?.close(); library?.close(); });
