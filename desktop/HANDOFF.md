# Requests to the other projects

What `desktop/` needs changed in folders it doesn't own. Nothing here blocks the desktop app. Items marked done are on `main`.

## Desktop app

### 1. Integrator: add the workflow (done in ca6dea1)

- **What:** copy `desktop/ci/desktop.yml` to `.github/workflows/desktop.yml` on `main`.
- **Why:** GitHub runs workflows only from there, and Mac and Windows installers can't be built on Linux. It runs by hand, or on a tag `desktop-v*`; ordinary pushes don't start it, and it doesn't touch Pages.
- **Then:** Hank can start it from the Actions tab.

### 2. App: usage stats after a day offline (done in f9fe8a4)

- **What:** the change to `app/src/data/usage.ts`.
- **Why:** Smogon's file lists are kept for a day. After that, `npm start` with no network fails to load a regulation ("Could not download…") even though its stats are on disk. The desktop app works around it; `npm start` users don't have that.

### 3. App: say when the native engine answered (done in f9fe8a4)

- **What:** the change to `app/web/app.js`.
- **Why:** the line under a result says "running in this tab as WebAssembly", which was wrong in the desktop app. Its replies carry `engine` (`native` or `wasm`), `threads` and `ms`. In the browser nothing changes.

### 4. App: a setting for Stockvish's own search threads (done in f9fe8a4)

- **What:** `VGC_THREADS` in `app/src/engine/pool.ts`.
- **Why:** so the desktop app's Threads setting can cover both engines. It used to cover the Rust one only.

### 5. App: please tell us before changing these

The desktop app uses these ids and keys, and its tests check them:

- `#format`, `#my-paste`, `#my-saved`, `#opp-paste`, `#opp-team details pre`, `input[name=sheets]`, `[data-tab=battle]`
- `#import-card`, `#replay-source`, `#replay-load`, `#turn`, `#board-card`, `#share-position`, `#share-status`
- localStorage `vgc.savedTeams`, `vgc.oppNotes`, `vgc.format`
- links `#pos=` and `#game=`

### 6. Engine: nothing to change

`desktop/sidecar` calls `vgc::advise::best` and `vgc::advise::policy`. If their arguments or JSON change, the desktop build needs the same change.

### 7. App: sprites missing for names with a hyphen (done in f9fe8a4)

- **What:** `showdownSprite` in `app/web/app.js`.
- **Why:** it reads the hyphen in Kommo-o, Porygon-Z, Ho-Oh, Ting-Lu, Chien-Pao, Wo-Chien and Chi-Yu as a forme, and asks Showdown for `kommo-o.png`, which doesn't exist (`kommoo.png` does). The web version has the same gap.

### 8. Website redesign (done in a62cc4e)

### 9. App: the engine menu cuts off its new name

- **What:** a wider limit for `#engine` in `app/web/style.css`, patch below.
- **Why:** "Dragonite (recommended)" needs 204 px and the menu stops at 190, so it reads "Dragonite (recommende". Checked at 390, 900, 1100, 1280 and 1400 px wide: the bar stays the same height and nothing scrolls sideways.

```diff
diff --git a/app/web/style.css b/app/web/style.css
index 1df3dffb..4c5b673f 100644
--- a/app/web/style.css
+++ b/app/web/style.css
@@ -33,7 +33,7 @@ a.brand { text-decoration: none; color: inherit; }
 .settings { margin-left: auto; display: flex; align-items: center; gap: 6px 14px; flex-wrap: wrap; justify-content: flex-end; }
 .settings select { padding: 4px 8px; }
 #format { max-width: 260px; }
-#engine { max-width: 190px; }
+#engine { max-width: 230px; }
 .source { max-width: 135px; line-height: 1.25; font-size: 13px; }
 main { max-width: 1280px; margin: 0 auto; padding: 18px 20px 60px; }
 .card { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px 22px; margin-bottom: 20px; }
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
