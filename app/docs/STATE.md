# App: state

Updated: 2026-12-30 12:28 UTC
Branch: `claude/nice-fermi-jbh448` · Folder: `app/` · Session: title not recorded (https://claude.ai/code/session_012Cc21Y7yzYrXVikmiCUeFj)

## In short
Stockvish is the web and desktop-hosted app for Pokémon VGC: Team Finder, Battle Assistant (team preview, best move), Coach, Meta, Watch (a video with an eval bar),
Fair Play and Play. TypeScript run by `tsx`, Showdown's simulator, WebAssembly engines; the static build `app/site` is served by GitHub Pages at
https://hanktwichell.github.io/stockvish/app/site/. The release `5221aa053` (Play and the tuned sets) is merged to `main` and live, and the
owner's tasks are done. **Only fixes, no new features, unless the owner asks.** One fix, `a220cdcb2`, is pushed and waits
for the integrator to merge it.

## Versions
| What | State | Commit | Evidence |
|---|---|---|---|
| Fix: "Next game" clears the last team preview at the click (`web/app.js`, `afterLog`), so it can't pass for the new one. `app/site` rebuilt, `origin/main` merged in first (`07fbf8572`) | pushed, **not merged** | `a220cdcb2` | `test/ui.cjs` checks it and passes locally and with `--site` |
| Guided review of a Showdown or watched match, a whole best-of-three at once | live | `1c87d711b` | live check passed for both |
| Release: Play, "How to play this team", "Why this lead" with learned points, tournament lists to Dec 26, tuned sets and stat points | live | `5221aa053` | on `origin/main`; all 216 files of `app/site` on the website equal it; live `play`, `points` and `guide` tests pass; timed tests (below); units and browser tests passed on the two commits it contains |

`5221aa053` is `04dc75af5` (Play and the rest) + `3e0941d6c` (tuned sets and stat points) + `origin/main` + a fix to `test/play.cjs` only. The integrator's machine is too
busy for the timed tests, so they were run here one at a time and all pass: `test/think.cjs`, `test/watch.cjs`, `test/play.cjs` (local and `--site`), `test/play-engines.ts`.
`test/play.cjs` had failed once by chance: it counted forced replacements only after the first turns; it now counts from the first.

**Play.** 24 bots, Gen 4 Pokémon trainers (`src/play/cast/people.ts`), rated from 4,219 games: 654 to 1808, ±62 to 89 ([BENCHMARKS.md](BENCHMARKS.md#play-how-strong-the-bots-are),
`src/data/play/ratings.json`). 29 engine versions in `web/engines` (29.7 MB): Dragonite 1.0 to 1.9, Tyranitar 1.0 to 1.11, Salamence 1.0 to 1.4, Metagross 0.1 and 0.2.
Trainer and Pokémon sprites are loaded by address (Showdown, PokeAPI Platinum; `src/play/cast.ts`), not stored in the repository.

**Release 2's data** (`0cecd4c24`): sets tuned, 843 versions of 139 Pokémon (3.4 million games, 24 min); stat points, 20 of 54 new sets improved (8.5 million games,
7 min, `scripts/tune-spreads.ts --since`); lists: 61 events, 6,133 teams up to December 26.

## Running now
Nothing of the app's that changes files or results: no build, rating games or helper session recorded.

## Next steps
1. The integrator merges `a220cdcb2` (waits on the integrator).

Nothing else planned: fixes only. [ROADMAP.md](ROADMAP.md) items wait until the owner asks.

**Waits on the owner:** testing Watch and its guided review on a real recording of theirs; whether "Built-in search" is a good name for the older TypeScript engine (keep it unless they say otherwise).

**Owner's standing wishes:** the app is called Stockvish, with a Dracovish logo (logo A for the site header, icon B for the app); keep the `.md` files current;
work with the other sessions; no pull requests unless asked; fixes only.

## Open questions and known faults
- `test/watch.cjs`: the 20 s wait for a puzzle after `#coach-mine` failed 1 of 6 runs for the site refresher on a busy machine. Not reproduced in 9
  loaded runs here (puzzle within 2.1 s each time). Cause unknown; the limit is left as it was. 2 of those 9 failed elsewhere: one because the test's
  video couldn't be recorded on the overloaded machine, one waiting for a result after a forfeit (also after the video was recorded again; cause not proven).
- Not fixed: when the first Best move answer takes longer than the thinking time (slow computer), the card arrives already finished and never shows a
  Stop button. `test/think.cjs` then fails on a very busy machine.
- Metagross 0.3 has no build: it is listed as 0.2 plus an opponent memory that the app doesn't use.
- The bots' table in BENCHMARKS.md still says "Priya" and "Ilse"; on the page they are Artist Pascal (id `priya`) and Scientist Ilya (id `ilse`).
- In a browser Salamence and Metagross look at about a quarter and a fifth as many positions as natively, so they should play below their published Elo there.
- `test/play-engines.ts` needs a quiet machine (about 3 min).

## Other projects the app touches
- **Fair Play.** The app has a tab (`src/engine/fairplay.ts`, `web/fair.js`). A separate session made a product for tournament and Showdown operators in
  `fairplay/` (branch `claude/fair-play-product`, idle): its README has a demo and setup for tournaments, Showdown servers and other apps, measured on Champions
  Reg M-C/M-D open sheets only. Its last change under `fairplay/` is `0783480e5` (2026-12-25).
- **Desktop.** `desktop/` is another project: branch `claude/project-thread-iufmd8`, state file `desktop/docs/STATE.md`.
  What it relies on in the app: [DESIGN.md](DESIGN.md#what-the-desktop-app-relies-on).

## Only on this machine
In `app/scratch/` (802 MB) and `app/cache/` (172 MB), neither in git.
- `cache/fairplay` (58 MB): raw replays and indexes **with players' names. Never publish or commit.** Can be fetched again, slowly, with
  `scripts/fairplay/`, by format and time only, never by player name. Time not measured.
- `cache/online` (62 MB), `cache/majors` (39 MB), `cache/standings` (8 MB): tournament data; `scripts/fetch-online.py`, `scripts/fetch-majors.py` for the first two.
- `scratch/versions` (575 MB when last measured): engine build trees; `node scripts/build-versions.ts` makes them again (needs Rust with `wasm32-unknown-unknown`, the whole git
  history, and `@smogon/calc` 0.12.0). The results in `web/engines` are meant to be committed.
- `scratch/brain/ratings.jsonl`: the rating games (6,483 lines, including games of bots changed since). Can be played again (over an hour of this machine).
- `scratch/lanes.sh`, run from `app/`: all browser tests in parallel lanes, after a build into `scratch/site-test`. Each run is
  `"$@" > scratch/t/<name>.log 2>&1; echo "$? $*" >> scratch/t/result`, then `echo done >> scratch/t/result` after `wait`. Lanes, in the background
  (`S="--site scratch/site-test"`):
  - `update.cjs scratch/site-test`, `play`, `guide $S`, `points`, `match`, `match $S`, `ui`, `points $S`, `ui $S`, `meta`, `salamence`, `revive`, `think`, `meta $S`
  - `finder-web.cjs scratch/site-test`, `play $S`, `guide`, `watch`, `watch $S`, `fair`, `fair $S`, `picture`, `picture $S`, `revive $S`, `think $S`, `salamence $S`
  - `npx tsx test/smoke.ts`, `test/finder.ts`
- `scratch/units.sh`: the unit tests one after another, `for t in ...; do npx tsx test/$t.ts > scratch/t/u-$t.log 2>&1; echo "$? $t" >> scratch/t/units; done`
  over lists closed spread-evidence spreads-worker fairplay preview lead-coach guided offline replay match team-image watch watch-text watch-fix watch-end
  watch-hits profile effects revive ps-fast salamence meta. It now includes the Play tests and `guide`.
- `scratch/live4.sh`, live check for Play, run from `app/`: waits until the live `play.js`, `guide.js`, `play.css` and `engines/index.json` equal those in
  `site/`, then runs copies of `test/play.cjs`, `points.cjs` and `guide.cjs` against the website (made the same way as for `live3.sh` below).
- `scratch/live3.sh`, live check: wait until the live `watch-coach.js` and `match.js` equal those in `site/`, then run copies of `test/watch.cjs` and
  `test/match.cjs` whose `require('./serve.cjs')` is replaced by one with `base` = the live URL, `SITE: true` and no local server (fixtures from `../test/fixtures`).

## How to work on it
From `app/`: `npm install`, `npm start`; `npm run typecheck`; `npm test`; `npm run test:ui`; `npm run test:web` (see `package.json`). At most 2 browser tests at once on 4 cores.

**Release.** Edit only `app/`. Merge `origin/main`, then:

    mkdir -p scratch/engine-dist && cp ../review/worker.js ../review/vgc.wasm scratch/engine-dist/ && \
    npx tsx scripts/build-web.ts --engine-dist scratch/engine-dist && git checkout -q site/engine/SOURCE.txt

`site/engine` should show no change (`cmp ../review/vgc.wasm site/engine/vgc.wasm`). The same with `--out scratch/site-test` for the tests. Run all unit and
browser tests and the typecheck. Push and tell the integrator the exact hash: it re-tests and merges to `main`, Pages deploys, then run copies of the browser
tests against the live site. A site-refresher session rebuilds `app/site` on `main` when the engine's browser sources change.

## What to read
- [DECISIONS.md](DECISIONS.md): decisions the documents below don't explain.
- [DESIGN.md](DESIGN.md): why the app is built as it is.
- [ROADMAP.md](ROADMAP.md): done and next. [BENCHMARKS.md](BENCHMARKS.md): measurements. [META.md](META.md): the forecast. [README.md](../README.md): use.
