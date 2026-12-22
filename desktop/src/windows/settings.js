const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const DEFAULT_THINK = { fast: 1.5, normal: 4, deep: 10 };

function show({ settings: s, engine: e, version, commit, updates }) {
  for (const x of $$('[data-key]')) x.checked = s[x.dataset.key];
  for (const x of $$('[data-think]')) if (x !== document.activeElement) x.value = s.think[x.dataset.think];
  for (const x of $$('[data-folder]')) { x.textContent = s[x.dataset.folder]; x.title = s[x.dataset.folder]; }
  const auto = Math.max(1, e.cores - 1);
  $('#threads').replaceChildren(new Option(`Automatic (${auto} of ${e.cores})`, 0), ...Array.from({ length: e.cores }, (_, i) => new Option(i + 1, i + 1)));
  $('#threads').value = Math.min(s.threads, e.cores);
  $('#threads').disabled = e.engine !== 'native';
  $('#watch-field').hidden = !s.watch;
  const last = e.last ? ` Last search: ${e.last.sims.toLocaleString()} simulations in ${(e.last.ms / 1000).toFixed(1)} s.` : '';
  $('#engine-status').textContent = (e.engine === 'native' ? `Stockvish Dragonite is running natively on ${e.threads} ${e.threads === 1 ? 'thread' : 'threads'}.`
    : s.native ? `Stockvish Dragonite is running as WebAssembly, because the native version is unavailable (${e.nativeError}).` : 'Stockvish Dragonite is running as WebAssembly on 1 thread.') + last;
  $('[data-key=autoUpdate]').disabled = !updates.possible;
  $('#version').textContent = `Version ${version} (${commit}). ${updates.status}`;
}
const set = async change => show(await desktop.set(change));

for (const x of $$('[data-key]')) x.addEventListener('change', () => set({ [x.dataset.key]: x.checked }));
$('#threads').addEventListener('change', e => set({ threads: Number(e.target.value) }));
for (const x of $$('[data-think]')) x.addEventListener('change', () => set({ think: Object.fromEntries($$('[data-think]').map(i => [i.dataset.think, i.value])) }));
$('#think-reset').addEventListener('click', () => set({ think: DEFAULT_THINK }));
for (const b of $$('[data-choose]')) b.addEventListener('click', async () => { const f = await desktop.folder(b.dataset.choose); if (f) set({ [b.dataset.choose]: f }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') window.close(); });
window.addEventListener('focus', async () => show(await desktop.get()));
desktop.get().then(show);
