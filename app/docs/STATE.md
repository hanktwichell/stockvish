# App: state

Updated: 2026-12-27 07:59 UTC
Branch: `claude/nice-fermi-jbh448` · Folder: `app/` · Session: title not recorded (https://claude.ai/code/session_012Cc21Y7yzYrXVikmiCUeFj)

## In short
Stockvish is the web and desktop-hosted app for Pokémon VGC: Team Finder, Battle Assistant (team preview, best move), Coach, Meta, Watch (a video with an eval bar)
and Fair Play. TypeScript run by `tsx`, Showdown's simulator, WebAssembly engines; the static build `app/site` is served by GitHub Pages at
https://hanktwichell.github.io/stockvish/app/site/. Being built now (owner's request, 2026-12-27): a **Play** tab. The next step is to join its parts and release it.

## Released and not
| What | State | Commit | Evidence |
|---|---|---|---|
| Guided review of a Showdown or watched match, a whole best-of-three at once | live | `1c87d711b` | live check passed for both |
| "Why this lead" against the likely stat points a best-of-three has given away | done, branch only; goes out with Play | `b32de2899` | |
| Play tab | in progress, not released | `9e407abc1` and the working tree | below |

## Play: the parts
Contract: `app/src/play/types.ts`. Play against every engine version and against bots with personalities, on one difficulty scale.
Helper agents build the parts; they die with this machine. Their work is in the working tree and in commits on the branch, so look at `git log` first.

| Part | Files | State at the time above |
|---|---|---|
| Battle | `src/play/game.ts`, `view.ts`, API routes | done; `test/play-game.ts` passes |
| Cast | `src/play/cast.ts`, `cast/`, `web/img/bots` (drawn by `scripts/art/bots.py`) | done; `test/play-cast.ts` passes; difficulty numbers in `cast/people.ts` being tuned from the rating games |
| Bot minds, ratings | `src/play/brain.ts`, `style.ts`, `think.ts`, `scripts/rate-bots.ts`, `src/data/play/ratings.json` | agent running; partly uncommitted |
| Engine versions as WebAssembly | `scripts/build-versions.ts`, `engines-src/`, `web/engines`, `web/play-engines.js` | agent running, one version after another |
| Page | `web/play.js`, `play.css`, `test/play.cjs` | agent running; partly uncommitted |

Engine builds: `web/engines/index.json` listed Dragonite 1.0 to 1.9, Tyranitar 1.8 to 1.11 and Salamence 1.0 to 1.4 (21 MB; budget 60 MB, hard limit
100 MB), much of it not committed yet. Metagross is in the build script but not in the index. A version that can't be built is left out, never faked.

## Running now
- **Bot rating games**, for the bots' Elo on Play. `npx tsx scripts/rate-bots.ts --minutes 40 --seed 1` and `--seed 2`, from `app/`, this machine.
  These two started about 07:58 (to about 08:38), after earlier batches; 435 games were in `scratch/brain/ratings.jsonl` (not pushed). It writes
  `src/data/play/ratings.json`. If cut off: run again, it keeps the games of unchanged bots. `BRAIN` in the script is raised when bot play changes.
- **Engine builds**: `node scripts/build-versions.ts <id>`, one version at a time (Tyranitar 1.7 at 07:59). If cut off: run it for the ids missing from `web/engines/index.json`.
- **Browser runs** of `test/play.cjs` by the page agent.

## Next steps
1. Finish the parts. Play through it in a real browser.
2. Docs: `README.md`, `docs/DESIGN.md`, `docs/ROADMAP.md`. Put the new tests in `package.json`'s scripts (`play-game` and `play-cast` are in; check the rest).
3. Merge `origin/main`, build the site, run everything, push, send the integrator the short hash, check the live site (see "How to work on it").
4. **"How to play this team"** view for any saved or pasted team, agreed 2026-12-27 with the Teams session: it writes a dependency-free text generator
   (`teambuilder/guides`, branch `claude/bold-rubin-02so0h`, opponents in `teambuilder/guides/meta/`, commit `484ea169f`); the app runs the previews against
   those 16 teams and shows the text. The Teams session relayed the owner's wish; the owner has been told and may still object.
5. Later items: [ROADMAP.md](ROADMAP.md).

**Waits on the owner:** testing Watch and its guided review on a real recording of theirs; whether "Built-in search" is a good name for the older TypeScript engine (keep it unless they say otherwise).

**Owner's standing wishes:** the app is called Stockvish, with a Dracovish logo (logo A for the site header, icon B for the app); keep the `.md` files current;
work with the other sessions; no pull requests unless asked.

## Other projects the app touches
- **Fair Play.** The app has a tab (`src/engine/fairplay.ts`, `web/fair.js`). A separate session made a product for tournament and Showdown operators in
  `fairplay/` (branch `claude/fair-play-product`, idle): its README has a demo and setup for tournaments, Showdown servers and other apps, measured on Champions
  Reg M-C/M-D open sheets only. Its last change under `fairplay/` is `0783480e5` (2026-12-25).
- **Desktop.** `desktop/` is not this session's. A separate desktop session built it: branch `claude/project-thread-ugu6l3`, see `desktop/HANDOFF.md`.
  What it relies on in the app: [DESIGN.md](DESIGN.md#what-the-desktop-app-relies-on).

## Only on this machine
In `app/scratch/` (1.4 GB) and `app/cache/` (172 MB), neither in git.
- `cache/fairplay` (58 MB): raw replays and indexes **with players' names. Never publish or commit.** Can be fetched again, slowly, with
  `scripts/fairplay/`, by format and time only, never by player name. Time not measured.
- `cache/online` (62 MB), `cache/majors` (39 MB), `cache/standings` (8 MB): tournament data; `scripts/fetch-online.py`, `scripts/fetch-majors.py` for the first two.
- `scratch/versions` (575 MB): engine build trees; `node scripts/build-versions.ts` makes them again (needs Rust with `wasm32-unknown-unknown`, the whole git
  history, and `@smogon/calc` 0.12.0). The results in `web/engines` are meant to be committed.
- `scratch/brain/ratings.jsonl`: the rating games. Can be played again (over an hour of this machine).
- `scratch/lanes.sh`, run from `app/`: all browser tests in parallel lanes, after a build into `scratch/site-test`. Each run is
  `"$@" > scratch/t/<name>.log 2>&1; echo "$? $*" >> scratch/t/result`, then `echo done >> scratch/t/result` after `wait`. Lanes, in the background
  (`S="--site scratch/site-test"`):
  - `update.cjs scratch/site-test`, `points`, `match`, `match $S`, `ui`, `points $S`, `ui $S`, `meta`, `salamence`, `revive`, `think`, `meta $S`
  - `finder-web.cjs scratch/site-test`, `watch`, `watch $S`, `fair`, `fair $S`, `picture`, `picture $S`, `revive $S`, `think $S`, `salamence $S`
  - `npx tsx test/smoke.ts`, `test/finder.ts`
- `scratch/units.sh`: the other unit tests one after another, `for t in ...; do npx tsx test/$t.ts > scratch/t/u-$t.log 2>&1; echo "$? $t" >> scratch/t/units; done`
  over lists closed spread-evidence spreads-worker fairplay preview lead-coach guided offline replay match team-image watch watch-text watch-fix watch-end
  watch-hits profile effects revive ps-fast salamence meta. It has no Play tests.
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
