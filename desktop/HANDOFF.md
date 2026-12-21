# Requests to the other projects

What `desktop/` needs changed in folders it doesn't own. Nothing here blocks the desktop app except number 1, which its installers for macOS and Windows wait for.

## Desktop app

### 1. Integrator: add the workflow (done in ca6dea1)

- **What:** copy `desktop/ci/desktop.yml` to `.github/workflows/desktop.yml` on `main`.
- **Why:** GitHub runs workflows only from there, and Mac and Windows installers can't be built on Linux. It runs by hand, or on a tag `desktop-v*`; ordinary pushes don't start it, and it doesn't touch Pages.
- **Then:** Hank can start it from the Actions tab.

### 2. App: usage stats after a day offline

- **What:** the change to `app/src/data/usage.ts` in the patch below.
- **Why:** Smogon's file lists are kept for a day. After that, `npm start` with no network fails to load a regulation ("Could not download…") even though its stats are on disk. The desktop app works around it; `npm start` users don't have that.

### 3. App: say when the native engine answered

- **What:** the change to `app/web/app.js` in the patch below.
- **Why:** the line under a result says "running in this tab as WebAssembly", which is wrong in the desktop app. Its replies carry `engine` (`native` or `wasm`), `threads` and `ms`. In the browser nothing changes.

### 4. App: a setting for Stockvish's own search threads

- **What:** `VGC_THREADS` in `app/src/engine/pool.ts`, in the patch below.
- **Why:** so the desktop app's Threads setting can cover both engines. Today it covers the Rust one only.

### 5. App: please tell us before changing these

The desktop app uses these ids and keys, and its tests check them:

- `#format`, `#my-paste`, `#my-saved`, `#opp-paste`, `#opp-team details pre`, `input[name=sheets]`, `[data-tab=battle]`
- `#import-card`, `#replay-source`, `#replay-load`, `#turn`, `#board-card`, `#share-position`, `#share-status`
- localStorage `vgc.savedTeams`, `vgc.oppNotes`, `vgc.format`
- links `#pos=` and `#game=`

### 6. Engine: nothing to change

`desktop/sidecar` calls `vgc::advise::best` and `vgc::advise::policy`. If their arguments or JSON change, the desktop build needs the same change.

### 7. App: sprites missing for names with a hyphen

- **What:** `showdownSprite` in `app/web/app.js`, patch below. It is separate from the one after it, and both apply together.
- **Why:** it reads the hyphen in Kommo-o, Porygon-Z, Ho-Oh, Ting-Lu, Chien-Pao, Wo-Chien and Chi-Yu as a forme, and asks Showdown for `kommo-o.png`, which doesn't exist (`kommoo.png` does). The web version has the same gap.

```diff
diff --git a/app/web/app.js b/app/web/app.js
index e56a872..54058af 100644
--- a/app/web/app.js
+++ b/app/web/app.js
@@ -27,7 +27,8 @@ const sprite = id => id ? `<img class="sprite" src="https://play.pokemonshowdown
 const spriteFor = name => sprite(toID(name).replace(/^(\w+?)(mega)(x|y|z)?$/, (m, a, b, c) => `${a}-mega${c ? '-' + c : ''}`));
 const showdownSprite = name => {
   // Showdown sprite ids: base-forme (e.g. charizard-megay, basculegion-f).
-  const parts = String(name).toLowerCase().split('-');
+  // A hyphen that is part of the name itself isn't a forme: "ho-oh" is hooh.
+  const parts = String(name).toLowerCase().replace(/^(ho-oh|porygon-z|jangmo-o|hakamo-o|kommo-o|ting-lu|chien-pao|wo-chien|chi-yu)/, m => m.replace('-', '')).split('-');
   const base = parts.shift().replace(/[^a-z0-9]/g, '');
   const forme = parts.join('').replace(/[^a-z0-9]/g, '');
   return sprite(forme ? `${base}-${forme}` : base);
```

### 8. App, Engine, Teams and Integrator: website redesign

Hank asked for a redesign of the whole site. It is four patches, one per owner, in `site-redesign/`. Its README has the reasoning, the order and what to run after each. App goes first. Hank approved it on 2026-12-21, so please apply your patch.

### Patch for 2, 3 and 4

Against `main`; type-checks. Apply with `git apply` from the repository root.

```diff
diff --git a/app/src/data/usage.ts b/app/src/data/usage.ts
index ad06ae7..a5724b7 100644
--- a/app/src/data/usage.ts
+++ b/app/src/data/usage.ts
@@ -71,7 +71,12 @@ async function monthListing(month: string): Promise<Map<string, number> | null>
   if (existsSync(p) && Date.now() - statSync(p).mtimeMs < 24 * 3600e3) {
     return new Map(JSON.parse(readFileSync(p, 'utf8')));
   }
-  const html = await fetchText(`${STATS_URL}${month}/chaos/`);
+  let html: string | null;
+  try { html = await fetchText(`${STATS_URL}${month}/chaos/`); } catch (e) {
+    // Offline: an old listing beats none.
+    if (existsSync(p)) return new Map(JSON.parse(readFileSync(p, 'utf8')));
+    throw e;
+  }
   if (html === null) return null;
   const files = [...html.matchAll(/href="([^"]+\.json)">[^<]*<\/a>\s+\S+\s+\S+\s+(\d+)/g)].map(m => [m[1], Number(m[2])] as [string, number]);
   writeFileSync(p, JSON.stringify(files));
diff --git a/app/src/engine/pool.ts b/app/src/engine/pool.ts
index 7b3a918..1594662 100644
--- a/app/src/engine/pool.ts
+++ b/app/src/engine/pool.ts
@@ -17,7 +17,7 @@ export class SimPool {
   private nextId = 1;
   readonly size: number;
 
-  constructor(size = Math.max(1, Math.min(16, (os.availableParallelism?.() || os.cpus().length) - 1))) {
+  constructor(size = Number(process.env.VGC_THREADS) || Math.max(1, Math.min(16, (os.availableParallelism?.() || os.cpus().length) - 1))) {
     this.size = size;
     for (let i = 0; i < size; i++) this.spawn();
   }
diff --git a/app/web/app.js b/app/web/app.js
index be2718d..ed2ef14 100644
--- a/app/web/app.js
+++ b/app/web/app.js
@@ -1866,6 +1866,9 @@ function killRust(slot = 0) {
   w?.reject?.(new Error('Stopped'));
 }
 
+/** What answered: the desktop app runs the engine natively and says so in its replies. */
+const rustWhere = r => r.engine === 'native' ? `Rust, native on ${r.threads} thread${r.threads === 1 ? '' : 's'}` : 'Rust, running in this tab as WebAssembly';
+
 const rustMs = () => ({ fast: 1500, normal: 4000, deep: 10000 }[$('#quality').value] || 4000);
 
 /**
@@ -1964,7 +1967,7 @@ async function rustPreview() {
         <table><tr><th>Lead</th><th>Back</th><th class="num">Mix</th><th></th></tr>
         ${picks.map((p, i) => `<tr class="${i === 0 ? 'best' : ''}"><td>${leadCell(p.lead)}</td><td>${backCell(p.back)}</td><td class="num">${p.mix}%</td><td class="act"><button class="small" data-lead="${i}">Start</button></td></tr>`).join('')}
         </table>
-        <p class="muted small">From the Engine project's simulator (Rust, running in this tab as WebAssembly): ${(r.playouts || r.sims || 0).toLocaleString()} playouts in ${(ms / 1000).toFixed(1)}s. Mix = how often its search's strategy picks each bring-and-lead; the recommendation is the likeliest. ${pos.sheets === 'closed' ? "Closed sheets: it sees only the opponent's six species, as in a real preview." : ''}</p>
+        <p class="muted small">From the Engine project's simulator (${rustWhere(r)}): ${(r.playouts || r.sims || 0).toLocaleString()} playouts in ${((r.ms || ms) / 1000).toFixed(1)}s. Mix = how often its search's strategy picks each bring-and-lead; the recommendation is the likeliest. ${pos.sheets === 'closed' ? "Closed sheets: it sees only the opponent's six species, as in a real preview." : ''}</p>
       </div>
       <div>
         <h3>Opponent's likely picks</h3>
@@ -2035,7 +2038,7 @@ async function rustBestMove() {
         <table><tr><th>Play</th><th class="num">Win chance</th><th class="num">Mix</th></tr>
         ${rows.slice(0, 10).map((a, i) => `<tr class="${canonicalChoice(a.c) === chosen ? 'best' : ''}"><td>${a.labels.map(l => `<span class="play-line">${esc(l)}</span>`).join('')}</td><td class="num">${a.win}%</td><td class="num">${a.mix}%</td></tr>`).join('')}
         </table>
-        <p class="muted small">From the Engine project's simulator (Rust, running in this tab as WebAssembly): ${(r.sims || 0).toLocaleString()} simulations in ${(ms / 1000).toFixed(1)}s. Win chance = against the opponent's predicted play. Mix = how often its search's strategy picks the play; the recommendation is the likeliest play in that mix. ${pos.sheets === 'closed' ? "Closed sheets: the opponent's unseen sets are filled from usage stats." : ''}</p>
+        <p class="muted small">From the Engine project's simulator (${rustWhere(r)}): ${(r.sims || 0).toLocaleString()} simulations in ${((r.ms || ms) / 1000).toFixed(1)}s. Win chance = against the opponent's predicted play. Mix = how often its search's strategy picks the play; the recommendation is the likeliest play in that mix. ${pos.sheets === 'closed' ? "Closed sheets: the opponent's unseen sets are filled from usage stats." : ''}</p>
       </div>
       ${oppTop.length ? `<div>
         <h3>Opponent's likely plays</h3>
```

## Engine
From the benchmark work ([`BENCHMARKS.md`](BENCHMARKS.md) has the measurements). Both patches are against `main` at d32babe; apply them with `git apply` from the repository root. They touch different files. With both applied, `cargo test` passes and so do the harness tests (38 passed, 1 skipped).

### 1. Sneasler loses Unburden's speed after the turn its item goes

**Patch:** [`bench/patches/1-carry-over.patch`](bench/patches/1-carry-over.patch) (`position.rs`, `harness/tracker.js`, and a test in each project)

**On v1.3.1 (380263c),** use [`bench/patches/1-carry-over-v1.3.1.patch`](bench/patches/1-carry-over-v1.3.1.patch) instead. It is the same change with the test placed after yours. With it and patch 2 on 380263c, `cargo test --release` passes and so do all 39 harness tests. The paired games below were played on v1.3, not v1.3.1.

**What happens.** The simulator doubles an Unburden holder's Speed while `item_lost` is set. Nothing sets it when a position comes in as JSON, and the harness doesn't send it, although `tracker.js` knows (`itemLostActive`). So from the next decision on, the engine plans with Sneasler at half its real Speed, on either side. The arena never shows this because it doesn't go through the JSON.

**How often.** 39% of v1.3's ladder decisions (1,409 of 3,642 sampled) have such a Pokémon on the field, usually ours: both v1.3 teams run Grassy Seed Sneasler with Rillaboom, so the seed is often gone on turn 1.

**Evidence.** Paired games in Showdown, closed sheets, v1.3's models, 150 ms. The patched engine against the current one, Mega Floette Goodstuff against the tournament teams, each playing both sides. Both used the patched harness, whose extra field the current engine ignores.

| Run | Fixed engine won | Lost | Score (95%) |
| --- | --- | --- | --- |
| 1 | 226 | 174 | 56.5% (51.6 to 61.3) |
| 2 | 158 | 142 | 52.7% (47.0 to 58.2) |
| 3 | 199 | 201 | 49.8% (44.9 to 54.6) |
| All | 583 | 517 | 53.0% (50.0 to 55.9), about +21 Elo |

**Read this as a small gain, not yet proven.** The third run was even, and it was the only clean one: during the first two I was also running builds and tests on the machine, and some decisions on both sides (17 per side in run 1, about 60 in run 2) timed out and fell back to the harness's simple player. The bug itself is not in doubt, since a test reproduces it.

**See it.** Ladder game 2732465990, turn 3: our Sneasler has used its seed. The engine gives us 47%, and with the patch 69%.

**Also in the patch,** the same kind of gap, much rarer on the ladder:

- Entry hazards. The harness sends them and `from_json` drops them. It matters to Team S, whose Glimmora sets Toxic Spikes.
- Supreme Overlord's count for a Kingambit already on the field. The tracker sends `fallen2`; the engine ignored it.

**After it lands:** it changes decisions, so by your rule it is a v1.3.x. The web worker bundles the same tracker and the same importer, so `/review/` and the App's engine copy need a rebuild to get it.

### 2. More work from the same threads

**Patch:** [`bench/patches/2-thread-sharing.patch`](bench/patches/2-thread-sharing.patch) (`search/mod.rs`)

**What happens.** In the lookahead phase each round hands every thread two samples and waits for the slowest. Samples differ a lot in cost, so threads sit idle. Four separate engines on this machine do 3.6 times the work of one, but one engine with four threads does only 2.3 to 2.5 times.

**The change.** Threads take the next sample as they finish, and a round has four per thread. One-thread searches run as before, so the ladder and the browser are unaffected.

**Evidence.** 12 ladder positions, 1 s each, four threads: 149,213 simulations a second against 117,962, or 26% more. I have not shown that this wins games, and your own tests say more time buys little. It mostly helps the desktop app answer sooner.

### 3. For you to decide: no patch

- **Win chance at team preview is far too high.** Over 3,084 games of v1.2 and v1.3, preview says 71% on average and we won 54%. It barely separates good previews from bad ones either: where it said 80-90%, we won 62%. By turn 3 the win chance is about right. Until the playouts are better, the App could show `1 / (1 + exp(0.16 - 0.32 * ln(p / (1 - p))))` in place of `p`, or leave the number out.
- **Short think times aren't kept on turn 1.** The first pass tries every pair of choices twice without looking at the clock. On one thread, a 150 ms search took 0.3 s at the median and up to 2.2 s on ladder positions. At the ladder's 2 s it makes no difference. It will be worse in the browser, which is slower.
- **The guessed sets are narrower than what the harness believes.** `infer.js` passes its 8 likeliest sets, which are often one item with small variations. 4.1% of the moves opponents newly showed had no chance at all in those 8, against 0.1% in the harness's own odds (`moveProbs`, which the engine doesn't read). Your tests put knowing the exact sets at about +16 Elo, so the most this can be worth is small.

### Tried, not proposed

The search never considers a second Protect in a row, for either side. Ladder opponents down to their last Pokémon do it half the time (88 of 173). Allowing it once a side has two or fewer Pokémon left changed nothing measurable: over 545 such positions the win chance's log loss went from 0.2111 to 0.2126 (difference +0.0015, 95% interval -0.008 to +0.011).
