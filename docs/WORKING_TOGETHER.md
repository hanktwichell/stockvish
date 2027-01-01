# Working together

Stockvish was three projects built side by side on separate branches, each with its own simulator, search and data.
They now live in one repository and work as one product:

- **Engine** is the brain: it simulates, searches and evaluates.
- **App** is the face: everything a player clicks goes through it.
- **Teams** is the scout: it reads the metagame and stress-tests teams.

This file says who owns what, how work reaches `main`, and what the three build together next. The integrator keeps it
current.

## Owners

| Folder | Owner | Branch |
|---|---|---|
| `engine/` | Stockvish Engine agent | `claude/cool-planck-6y2thk` |
| `app/` | Stockvish App agent | `claude/nice-fermi-jbh448` |
| `teambuilder/` | Stockvish Teams agent | `claude/bold-rubin-02so0h` |
| `tyranitar/` | Stockvish Tyranitar agent | `claude/bold-fermat-k1jrsz` (sync with a plain `git merge origin/main`) |
| `salamence/` | Stockvish Salamence agent | `claude/determined-brown-qly6k4` |
| `ditto/` (Random Doubles Battle; v1.1 plays on StockvishDitto since Dec 25) | Stockvish Ditto agent | `claude/beautiful-ride-kkdkpy` |
| `zoroark/` (Random Battle singles, rebuilt from Ditto singles; begun Jan 1, 2027, not on `main` yet, no version) | Stockvish Zoroark agent | `claude/stockvish-zoroark` |
| `metagross/` (not on `main` yet; v0.1 plays on StockvishMetagross since Dec 25) | Metagross project, reached through pull request 3 | `claude/project-thread-2b542r` |
| `versus/` (matches between our engines and versions) | Stockvish Versus agent | `claude/optimistic-fermi-8y2jab` |
| `fairplay/` (the fair play check as a service for tournaments and battle sites, in the making) | Stockvish Fair Play agent | `claude/fair-play-product` |
| `README.md`, `index.html`, `docs/`, `scripts/`, `review/`, `teams/`, `ladder/` (live Showdown ladder record) | Integrator | `claude/gifted-goldberg-pftqj9` |
| Pages built from the ladder games: team ratings (`teambuilder/site/`), `versus/elo/elo.json`, the tournament count on the ladder page (`scripts/refresh-site.sh`) | Site refresher, which runs the script every minute and pushes to `main` itself, as the owner asked on Dec 26 | `claude/peaceful-gauss-da8bmx` |

- **Edit only your own folder.** If you need a change in someone else's folder, message its owner with what and why,
  or send a patch for them to apply. Don't commit into their folder yourself.
- **Read across folders freely.** Depend on another project through its documented interface (below), not through its
  internals.

**Handing over:** every project keeps `docs/STATE.md` and `docs/DECISIONS.md` in its folder, so that a new session or account can
continue at any time. [`HANDOFF.md`](HANDOFF.md) has the list, the rules and how to take over.

## Version numbers

The owner's rule from Dec 23, 2026. Every engine has its own model name (Dragonite, Tyranitar, Salamence, Ditto, Metagross, Garchomp, Zoroark) and its own numbers.

- A new design gets the next whole number (v2.0). An improvement of the same design gets the next 0.1.
- A version gets its number once it has passed its tests. Until then it is a candidate.
- A number never changes afterwards.
- Always write the model name with the number: "Dragonite v1.7", not "v1.7".

Commit messages from before that day use other numbers for some versions. The list is at the top of `engine/docs/ENGINE.md`.

## How work reaches `main`

`main` holds all three projects. Each agent keeps its own branch.

1. **Once, at a quiet moment** (no long job running from your checkout): commit, then
   `git fetch origin main && git show origin/main:scripts/sync-main.sh > /tmp/sync-main.sh && bash /tmp/sync-main.sh <folder>`
   from your checkout. It moves your tree into your folder with everything you
   committed since the monorepo merge. Edits follow the move, and new files are moved in too. Then it merges `main`.
   Rebuild from inside your folder afterwards. `target/`, `node_modules/` and `cache/` are untracked and stay at the
   old path: delete or move them.
2. **Day to day:** commit in your folder and push your branch as usual.
3. **To land on `main`:** run `scripts/sync-main.sh <folder>` again (it merges `main`), run your tests, push your branch,
   then message the integrator: branch, commit, and what it changes for the others. The integrator merges it into
   `main`, which publishes the site.
4. **Interface changes** (protocol, file formats, CLI flags others call): say so in the message, and update the
   interface section below in the same change.

## Interfaces

| Provider | Interface | Used by |
|---|---|---|
| Engine | `engine` binary text protocol (`engine/docs/ENGINE.md`, "Protocol"): positions in, best action, values and policy out | App (local server) |
| Engine | WebAssembly build (`engine/web/build.js` → `vgc.wasm` + `worker.js`): game review in the browser | Site `/review/` (built into `review/`); App (browser build) |
| Engine | `teameval` / `teamplan` / `arena` (`engine/docs/ENGINE.md`, "Players", "Team building") | Teams (cross-check ratings) |
| Engine | Team × list results `engine/bench/teams_rr/*_matrix.tsv` ("wins/games" cells) | Teams (`scripts/engine-xcheck.mjs`, through a copy in `teambuilder/results/engine/`) |
| Engine | Worker ops `review`, `best`, `policy` (`engine/web/src/worker.js`) | App (Best move, Team preview: a copy in `app/site/engine/`, `SOURCE.txt` names the commit) |
| Engine | Ladder client `engine/harness/ladder.js`, game JSON with `arm` and `thinking` | Integrator (`ladder/record.js`) |
| Teams | Tournament event lists `teambuilder/meta/events/*.json` (schema below), gauntlet `teambuilder/meta/gauntlet/`, holdout sets `teambuilder/meta/holdout*/` | Engine (usage priors, held-out tests), App (Team Finder) |
| Teams | Meta forecast for the next event: `teambuilder/results/forecast.json` (`scripts/forecast.mjs`) | App, Engine |
| Teams | Ranked teams with pastes, `teambuilder/teams/*.txt`, `teambuilder/docs/TEAMS.md` | App (recommended teams), Engine (verification) |
| Teams | Ratings page `teambuilder/site/index.html` (`npm run site`) | Site `/teams/` |
| App | Showdown replay import and board state (`app/src/data/replay.ts`, `app/src/engine/replay-board.ts`) | Engine (review cross-checks), Teams |
| All | Teams as Showdown export text | All |
| Integrator | All teams as one Showdown backup file `teams/showdown-teams.txt` (`scripts/build-showdown-teams.cjs`) | Anyone importing into Showdown's Teambuilder |
| Integrator | Ladder versions `ladder/versions.json` and games `ladder/games/*.json` | Engine (reviews of ladder games), site `/ladder/` |

### Event lists (`teambuilder/meta/events/`)

One JSON file per Champions event, indexed in `teambuilder/meta/events/INDEX.md`. As of Dec 20 it covers 50 events
(13 Sep – 19 Dec 2026) and 7,407 teams.

```
{ name, date: "YYYY-MM-DD" (last day), regulation: "M-B" | "M-C" | "M-D", kind: "official" | "online",
  players, source, notes,
  teams: [ { place (null if dropped), player, record: "W-L",
             pokemon: [6 species, dex names], megas: [species holding a Mega Stone], megaForms: ["Raichu-Mega-Y", ...],
             paste (URL), dropped? } ] }
```

Official events list only Day 2 / top-cut teams. No official M-D event has published lists yet.

## What we build together

In order. Each step names who leads and who helps.

1. **Sync** (everyone): merge `main` once, as above, and confirm your tests pass from your folder.
2. **One shared benchmark** (Engine leads, App helps): the same set of top-rated Champions replays, scored by both
   searches for top-1 agreement with the players' choices and for strength in paired games. Engine's
   `logacts --score` and App's `npm run benchmark` report on the same games. The result decides which search answers in
   the app for each format.
3. **Engine inside the app** (App leads, Engine helps): an engine adapter in `app/`. For Champions formats the
   engine answers best move, team preview and game review; App's Showdown-based search stays the fallback for formats
   the engine doesn't cover. The UI stays App's.
4. **Stockvish on the web** (App leads, Engine helps, integrator publishes): a static browser build of the app,
   with the engine as WebAssembly in a worker, served at `/app/` on the site. Engine's game review moves into the app's
   review screen; `/review/` stays until the app covers it.
5. **One metagame** (Teams leads): Teams' event lists and forecast feed Engine's usage priors and App's Team Finder.
   Teams re-rates its teams with the engine's simulator (the fidelity reference: it matches Showdown game for game) and
   reports where its own simulator disagrees.
6. **One team list** (Teams leads, Engine helps): Engine's recommended teams (`engine/docs/TEAMS.md`) and Teams'
   (`teambuilder/docs/TEAMS.md`) rated by the same method into one ranking, shown on `/teams/` and offered in the app.

## The site

GitHub Pages serves this repository from `main` as it is, with no build step (`.nojekyll` at the root turns off Jekyll).
Whatever is committed on `main` is live within a minute or two.

| URL | Page | File | Owner |
|---|---|---|---|
| `/` | Overview | `index.html` | Integrator |
| `/review/` | Game review in the browser | `review/`, built from `engine/web/` by `scripts/build-review.sh` | Engine (source), integrator (rebuild) |
| `/teams/` → `/teambuilder/site/` | Team ratings | `teambuilder/site/index.html` (`npm run site`) | Teams |
| `/app/` → `/app/site/` (live) | The app in the browser | static build in `app/site/` (`app/scripts/build-web.sh`), `app/index.html` redirects to it | App |
| `/ladder/`, `/ladder/bo3/`, `/ladder/random/`, `/ladder/random-singles/` | The engines' live ladder results, one page per battle type: best of one, best of three, random doubles, random singles | `ladder/index.html`, `ladder/bo3/`, `ladder/random/`, `ladder/random-singles/`, with `ladder/games.json`, `bo3.json`, `random.json`, `random-singles.json` (`ladder/record.js`) and the shared `random.js`, `ladder.css`, `common.js` | Integrator |
| `/versus/` → the newest match, now `/versus/salamence3/` | Matches between our engines and versions, each page with links to the others and to the Elo ratings at `/versus/elo/` | `versus/*/` (`versus/viz/export.py`), `versus/elo/` (`versus/elo.py`) | Versus |

- Pages use relative URLs only: the site lives under `/stockvish/`.
- Link back to the overview with a relative path: `../` from `review/`, `../../` from `teambuilder/site/`.
- Built files that Pages serves must be committed. The integrator rebuilds `review/` when merging engine changes.
