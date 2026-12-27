# Stockvish design notes

This file records why Stockvish is built the way it is. Update it whenever a decision is made or reversed. For planned work, see [ROADMAP.md](ROADMAP.md).

## Product direction

Stockvish is a **chess-engine-style assistant for VGC doubles**. The name is Stockfish + Dracovish. It answers three questions:

1. **Which team should I bring to this regulation?** (Team Finder)
2. **Which 4 should I bring, and which 2 should I lead, against this team?** (team preview)
3. **What should I click this turn?** (best move for any board state)

Principles:

- **Runs on the player's laptop.**
  - One `npm install && npm start`, no accounts and no cloud.
  - Usage stats are the only download, and they are cached.
- **Real mechanics, not a reimplementation.**
  - Every turn is simulated by the Pokémon Showdown engine, so new items, abilities and formats work as soon as Showdown supports them.
  - Our own code only decides what to try and how to score it.
- **Honest numbers.**
  - Scores are shown as "position" (expected board score) and "worst case", next to win chances from simulated games.
  - The README spells out that win chances come from heuristic players and aren't calibrated odds.
- **Mixed strategies are first-class.**
  - Doubles turns are simultaneous guessing games, so the engine solves for a Nash mix and shows how often to make each play. It doesn't pretend there is one forced best move.
- **The board is the source of truth.**
  - The user describes the position. The engine never needs a live battle connection.
  - Replay or log import (see the roadmap) should fill the board, not bypass it.

- **Phones.** Below 640 px the layout goes to one column: rows wrap, the header stops being sticky, and wide tables scroll inside their cards. The server listens on 127.0.0.1 unless `HOST` is set, so using it from a phone is an explicit opt-in (`HOST=0.0.0.0`). There is no auth, so the README warns to do this only on a trusted network.
- **Local-first storage.** Saved teams, the last pasted teams, the sheets mode, opponent notes and player-review history live in the browser's localStorage. There are no accounts and nothing is stored on the server, which keeps the app a single local process with no database.

## Brand

- **Name:** Stockvish.
- **Website header.**
  - The Dracovish HOME render sits next to the wordmark on a board-green bar.
  - The wordmark is "Stockvish" in Besley, one colour. CSS: `.brand` and `.wordmark` in `web/style.css`, `.site-head` in `web/brand.css` for the other pages.
- **App icon, favicon and PWA: icon B.**
  - A rounded square with a faint chessboard.
  - Dracovish sits on a radial glow, with a red/white "eval bar" on the side as a nod to chess engines.
  - Rendered by `scripts/render-icons.cjs` to `web/img/icon-*.png`.
  - Sizes of 48 px and below use the pixel sprite, which stays legible.
- **Theme:** a chess book and the green and buff roll-up tournament board, in Dracovish's colours. Light or dark follows the system. Tokens and fonts are in `web/brand.css`, which every page shares.
  - Green is for actions, blue is you (player 1), red is the opponent or a loss, buff marks the engine's answer. Use the tokens, not new hex values.
  - Headings are Besley, everything else Source Sans 3. Both are self-hosted in `web/fonts/` (SIL Open Font License), so the app still works offline.
  - Headings, buttons, labels and placeholders take no full stop.
- **Licence**: the project's, GNU AGPL 3 (the owner's choice, Dec 25). Packages bundled into the web build keep theirs: `build:web` writes their notices to
  `site/LICENSES.txt` and stops if one has none.

To regenerate the icons after changing the design, run `node scripts/render-icons.cjs` (it needs Playwright and Chromium, not the server).

## What the desktop app relies on

`desktop/` loads this app's server and UI unchanged, and drives them through the names below. Tell its owner before changing one (its tests check them; the list is from `desktop/HANDOFF.md`).

- **Elements:** `#format`, `#my-paste`, `#my-saved`, `#opp-paste`, `#opp-team details pre`, `input[name=sheets]`, `[data-tab=battle]`, `#import-card`, `#replay-source`, `#replay-load`, `#turn`, `#board-card`, `#share-position`, `#share-status`.
- **localStorage:** `vgc.savedTeams`, `vgc.oppNotes`, `vgc.format`. **Links:** `#pos=`, `#game=`.
- **Engine replies** may carry `engine` (`native` or `wasm`), `threads` and `ms`; the line under a result names what answered. The browser's replies have none of them.
- **Thinking time.** `ms` on a `best` question is the time the user chose, or a part of it, in any whole number of ms: a Best move is several questions of about 2,000 ms, each with its own `seed`, whose answers the page averages. Nothing about it is one of three fixed depths any more. On closed sheets the questions take turns at the four guesses. The old `share` field is gone.
- **`spreads`** on a `best` question lists the opponent's likely stat points, `[{species, sets: [{w, evs}]}]`. An engine that doesn't know the field ignores it and plays with the usual points, as the desktop app's own bridge does until it passes them on (`src/engine/spreads-worker.ts` shows how).
- **`VGC_THREADS`** (1 to 64) sets the worker threads of Stockvish's own search. The default is one fewer than the cores, at most 16.
- **Data files** the server reads live under `src/` or `web/`, the folders its packager copies.
- **Offline:** Smogon's file lists are refreshed daily. With no network the saved ones are used however old, months never saved are skipped, and the network isn't tried again for a minute.

## Layout and UI conventions

These came out of a screenshot review at 1400 px and on a phone (iPhone 13, 390 px). `scratch/ui-tour.cjs` takes the same screenshots again.

- **Top bar.** The brand and the three tabs sit on the left; the settings (regulation, depth, engine, usage-stats source) are one group on the right.
  - The group wraps as a whole on narrower windows, so the tabs never end up alone on a second row.
  - The source line is short ("Usage 2026-11 · 1760+"), with the full sentence on hover.
  - On a phone the tabs are a full-width segmented control under the brand.
  - It is sticky except on a phone, so `app.js` keeps its height in `--bar` and `scroll-padding-top` uses it: a jump to a card lands below the bar, whatever height it has wrapped to.
- **Engine names.** People see "Stockvish Dragonite" (the Engine project's Rust simulator), "Stockvish Salamence" (the owner names the models) and "built-in search" (this app's TypeScript search). "Dragonite" or "Salamence" alone only appears where it can't be the Pokémon: the Engine menu, the progress bar, the review header, the tags in Compare engines. Ids and stored values are `rust` (Dragonite), `salamence` and `ts`; the desktop app relies on the first and the last. These docs and the code say Rust and TS.
- **Who finds the best move.** Dragonite, unless somebody picks Salamence in the Engine menu.
  - Salamence wins their matches on open sheets, so the first plan was to have it answer there by itself. But the app's users play people, and against people's real replies its plays are worse than Dragonite's ([BENCHMARKS.md](BENCHMARKS.md#salamence-in-the-browser)). An engine match alone can't pick the engine that advises a player.
  - Only Best move and Compare engines ask Salamence. The marks, the fair play check and the eval bar are fitted to Dragonite's win chances, and team preview's quick games did better than an engine's own preview.
  - Salamence runs in a copy of the Engine's worker with one function swapped (`salamence-worker.ts`), so it takes the same questions and the page treats both alike. `salamence/` is the few lines around it.
  - `npm run build:salamence` builds `../salamence` as it is. Since v1.4 its source has what WebAssembly needs: the Engine's clock, a network read from memory, no `mul_add` (a slow library call there; without it Salamence simulates about 1.5 times as much), and plays to value on request.
  - It loads with its first question (2 MB) and isn't in the offline list. If it can't load, Dragonite answers and the card says so.
  - The desktop app has its own Dragonite, native and on several threads, so there the server doesn't offer Salamence (`VGC_ENGINE_DIST`).
- **Lead with the answer.** A result card opens with a **callout**: the recommendation, its number, and the actions that follow from it.
  - Team preview: the four to bring as sprite chips (lead, then back), the win chance, **Start with this** and **Game plan**. The plan opens at the foot of the card and scrolls into view.
  - Best move: the play, the "why" lines, and the win chance as a large number.
- **Picks in tables are chips.** Each Pokémon is a sprite + name that never splits across lines (`.pk`). The back two are muted, and on a phone their sprites hide and they stack.
- **Opposing teams are sprite strips.** In the Team Finder cards ("Best into" and "Struggles into") and Test my team's "Every matchup", a team is its six sprites (names on hover), its win rate and its event label ("sampled from usage" when it has none). Six names in a pill were unreadable at a glance. The finder returns the structured `bestVs` / `worstVs` for this; the old `bestMatchups` strings stay for other callers.
- **Nothing scrolls the page sideways.** Wide tables sit in a `.scroll-x` box. On a phone the matchup heat table keeps its row headers (sprites) pinned while it scrolls.
- **Every answer scrolls into view:** team preview, the board, best move, the game plan. The button that asks for it can be at the bottom of the window, with the answer below the fold.
- **Bars start at zero.** Shares (mix, likelihood) run 0-100%. Win chances sit too close together for that, so their bar shows what the play gives up against the best one, full at 15 points (a review's Blunder), with the number beside the win chance.
- **Name lists are chips.** Team Finder's "Build around" and "Leave out" turn each name into a chip on Enter, a comma, leaving the field or picking a suggestion. A plain comma-separated field got no suggestions after the first name. Unknown names stay in the field and stop the search with a message.
- **Rare flags live in Effects.** On active cards "Item used up" and "Out 1+ turns" are in the Effects drawer; the closed drawer says when they're set.
- **Bench cards are compact.** Off the field a Pokémon has no stat changes, no Protect counter and no "first turn", so bench cards show only HP, status, Fainted, Item used and Mega. Moving a Pokémon to the bench clears those (as switching out does). This roughly halves the board's height.
- **HP sliders are coloured** as in the games: green above half, yellow above a fifth, red below.
- **Keyboard on the board:** B best move, P play a turn, N next turn, Z back. They do nothing while a field, menu or text box has focus.
- **The board's actions stay in reach.** Find best move, Play a turn, Next turn and the rest are a bar that sticks to the bottom of the screen while the board is in view (the board is several screens tall).
- **Empty controls hide.** With no saved teams there is no "No saved teams" menu: just Save. "Compare with a saved team" appears only when this regulation has one.
- **Missing sprites** (offline, or a forme Showdown has no sprite for) show a faint placeholder ball instead of a blank gap.

## Architecture choices

| Decision | Why | Alternatives considered |
|---|---|---|
| Showdown is pinned to a git commit, not npm | The npm release lacked Champions Reg M-C/M-D. Pinning keeps results reproducible. | Tracking master (breaks without warning), forking (maintenance cost) |
| TypeScript run by `tsx`, no build step | Laptop users run one command. Type-checking is a separate `npm run typecheck`. The web build is the one bundled output (see below), and the desktop app doesn't need it. | A bundled build for the desktop app too (more steps, slower iteration) |
| Plain JS + HTML front end, no framework | No build, small, easy to hack on. The UI is mostly forms and result cards. | React/Svelte (would need a bundler) |
| Long tasks run as jobs (`POST /api/jobs/*` + polling) | Searches take 3–30 s and the UI needs progress updates. Jobs queue one at a time so they don't fight over CPU. | WebSockets (more moving parts for little gain) |
| `worker_threads` pool, cores − 1 | Simulation is CPU-bound and embarrassingly parallel. | Single thread (5–10× slower) |
| Battles are cloned through a JSON string | Restoring from the serialized object shared arrays between clones and caused "infinite loop" errors. | Structured clone (same sharing problem) |

## Tournament teams

The Team Finder shows the Teams project's work next to the engine's own (`src/data/curated.ts`, `GET /api/curated`):

- **Tested teams** come from `teambuilder/teams/*.txt`. A file's `#` comment lines give its name and blurb, and its rank comes from the ranking table in `teambuilder/docs/TEAMS.md`. The table names teams a little differently from the files, so each row goes to the file whose name shares the most of its words. They are shown only for the regulation TEAMS.md names (Reg M-D today).
- **Event top cuts** are the top 8 of the 12 most recent events of the regulation, from `teambuilder/meta/events/*.json`.
- **"Use as opponent" on an event team** sets closed sheets with those six species and passes each Mega's stone (the Mega forme's `requiredItem`) to set inference as a known item. Without it, a two-Mega team such as Tyranitar + Staraptor would get whatever item usage favours.
- **Read-only, and optional.** The app reads `../teambuilder` (or `VGC_TEAMBUILDER_DIR`) when it exists and shows nothing otherwise. The web build bakes the data into `site/data/curated/` at build time, so rebuild the site when the Teams project adds events.

## The meta forecast

What it is, how it was tested and how to run it: [META.md](META.md). What was decided for the app:

- **Worked out beforehand, shown as one file.** Python scripts read the raw tournaments (kept out of the repository: they hold names) and `scripts/build-meta.ts` writes `web/meta.json`, which the tab fetches when it is first opened. No server code, the same on the site and the laptop.
- **Every number next to what it's worth.** The forecast comes with ranges as wide as the blind test needed. The teams to bring show their real record, not the model's rating: that rating has seen those very results, and would say 67% where such picks won 54%.
- **History as a table of shares**, one shade, rather than twenty lines crossing. Picking an event tells who won, what did clearly well or badly, what moved since the last large major of an earlier weekend, and what the forecast had said.
- **The finder plays the forecast field.** Its test games are against real teams from `src/data/field`, drawn so that the first 30 or 64 already have the forecast's usage. Before, half were drawn from usage stats. "Test against" switches back. The tournament records behind "expected" didn't change.

## Guessing closed teams

A closed opponent's sets come from whole teams people played (`src/data/teams/<format>.json`, `src/data/teams.ts`), not from each Pokémon's usage:

- **Teams like theirs count most:** each Pokémon a team shares multiplies its weight by e^2.5. All teams together still count like 100 that share two others, so an unusual six falls back to what's common.
- **Whole sets, never mixed ones.** The likeliest set is the real one with the most in common with the rest, and the search's other worlds draw real sets by weight. Averages of moves that nobody runs together are gone.
- **What was seen stays**, and sets without it count 1/50 for each thing missing. No item is used twice.
- `KnownInfo.team` turns it on: the closed-sheet search, preview, likely sets, replay import and reviews pass the six. The Team Finder doesn't; its metagame uses real lists already.
- The file holds teams only, no players or ratings. It adds about 0.2 MB to the browser's download for Reg M-D. Regulations without a file guess from usage as before.

## Two engines: Stockvish and the Engine project's simulator

For Champions regulations, an **Engine** selector in the top bar switches **Best move**, **Team preview** and the **game and player reviews** between the Engine project's simulator (the default, since it agrees with strong players more often: [BENCHMARKS.md](BENCHMARKS.md#shared-reg-m-d-set-with-the-engine)) and Stockvish's own search. The Engine project's simulator is Rust compiled to WebAssembly (`engine/`). It runs in a worker in the tab, as Stockvish's own engine does. It appears when the app can serve that build: the web build copies `engine/web/dist` into `site/engine/` (`--engine-dist <dir>` to pick another build), and the local server serves `../engine/web/dist` at `/engine/` when it exists.

**Position format.** The Engine reads a position the way its ladder bot does: the battle log as the player saw it plus the player's `|request|` (agreed with the Engine agent; their `best` op in `engine/docs/ENGINE.md`). Imported games have a real log. A board typed in by hand doesn't, so `src/engine/position-log.ts` writes one (`POST /api/engine-position`):

- It is generated from the same Showdown battle our own search builds from the board, so both engines see the same position. The request is that battle's own request for player 1.
- It reveals only what the player could know: all six species from team preview; Pokémon seen earlier (switched in and out, fainted ones fainted); and on closed sheets only the board's known moves, item and ability. Known moves are shown as `[from]move: Sleep Talk` uses, so showing them doesn't count as a move action and doesn't use up Fake Out.
- **Durations.** The reader counts timers down at each `|upkeep|`, so an effect with r of its D turns left starts D − r upkeeps before the current turn: Trick Room, Tailwind, screens, weather, terrain, Taunt, Encore, Disable, Yawn and Throat Chop. Durations past the no-item length (a rock, Light Clay) are capped, because the reader would need the holder's item.
- "Protected last turn" is a successful Protect in the previous turn, and "not its first turn" is one move action (Struggle, which reveals nothing), so Fake Out and Protect odds come out right. `|teamsize|` is the number brought (4), as in real VGC logs. Otherwise the reader assumes the opponent brought all six.
- **Checked against the Engine's own reader**, by feeding the log to their tracker and state builder in Node and comparing every field with the board. That check found the two subtle points above: Encore needs the encored move in an earlier turn, and `|teamsize|` must be the brought count. Their WASM worker answered legally at 10 of 10 replay positions, open and closed.
- **Labels.** The Engine answers with Showdown choice strings. The endpoint also returns our labels for every legal joint choice, keyed by a canonical spelling ("move 1 mega, move 1 2" = "move 1 2 mega"), so its answer is shown in the app's own words, with the "Why this play" lines.

Its card ranks a replay's actual play the same way the TS card does. The benchmark runs the same worker in Node (`scripts/rust-host.cjs`, `src/engine/rust-host.ts`, `npm run benchmark -- --engine rust`), so both engines are scored on identical positions.

**Closed sheets: several open guesses.** The engine has its own guesses for unseen sets, but takes each item and move apart and doesn't look at the teammates. So the app draws four whole teams for the opponent (`guessedBoards()`, from the teams most like theirs, keeping everything revealed), asks `best` about each as if it were their open sheet, with a quarter of the time each, and averages the mixes and win chances (`closedGuesses()`, `mergeAnswers()`; the page's `askBest()`). It gives up about as little as with the real sheet in hand, and won 53.1% of 414 games against the engine's own guesses ([BENCHMARKS.md](BENCHMARKS.md#guessing-a-closed-teams-sets)). Reviews and puzzles do the same. Each of those messages carries `share` (0.25), so the desktop app can tell it's part of one search.

**Team preview** takes two steps. First the engine's `policy` op says what people tend to bring with the opponent's team, asked from their chair (`POST /api/engine-preview`, `previewPosition()`). That is "Opponent's likely picks", and its first row is the lead the board starts with. Then quick games find your answer (`POST /api/quick-preview`, `src/engine/quick-preview.ts`):

- All 90 ways to bring and lead play the same games: the same dice against the same opposing four, drawn from those likely picks. The better ones play on, in four rounds. So luck cancels between picks, and most games go to the ones worth telling apart.
- A pick's rate is pulled toward what its leads and backs did in the other picks, so a plan isn't chosen for eight lucky games.
- On closed sheets, 16 teams drawn from the teams most like theirs take turns.
- The win chance shown is scaled down to match real battles (`realChance()`), because quick games overstate an edge.
- The thinking time sets the number of games, about 1,300 a second of it. On 4 cores that takes half the time.

It replaced the engine's own preview search, which it beat 58.1% to 41.9% in 480 Showdown games ([measurements](BENCHMARKS.md#team-preview-which-four-to-bring)). That search still answers when the quick games lack something in a team, when a team isn't six Pokémon, or when the engine build has no `policy` op: its answer, e.g. `team 3426`, means lead #3 + #4 with #2 and #6 in the back. The matchup heat table is ours (calcs only, instant).

**Opponent's likely plays on the Rust card.** While its search runs, a second worker answers the `policy` op for the opponent: how people tend to play in this spot, mapped to our labels by what they do. That fills the same panel the Stockvish card has, at no extra wait.

**Human-play prior for Stockvish's search.** When the build has the Engine's `policy` op, the page asks it for both sides' human-model distributions (no search, so quick) and sends them with the move job. The server maps them to our labels: our side by choice string, the opponent's by what they do in words (`priorFromPolicy`, `actionWords`). The search then blends the opponent's equilibrium mix 30/70 with that model (`PRIOR_WEIGHTS`; see [BENCHMARKS.md](BENCHMARKS.md#human-play-prior-in-the-ts-search)), and the card says so. Older builds would treat an unknown op as a request for a review. So the build publishes the ops its worker answers in `engine/features.json` (the desktop server computes it on the fly), and the page only asks when `policy` is listed. The same file is the page's check that a build exists at all.

**Game and player review** use it too (`body.engine: 'rust'` on the review jobs). The review loop runs inside the API, so the API gets the simulator through `provideRust()`: the local server hands it a child process (`RustHost`, started on first use), and the web build's API worker a nested Worker on `engine/worker.js` (`web-src/rust-web.ts`). `rustRanking()` (`src/engine/rust-search.ts`, no Node imports) turns the worker's `best` answer into labelled, ranked choices, for the reviews and the benchmark alike. Each turn's ranking comes from `positionLog()` of the replay board, and the played choice is found among the ranked ones by label.
- **Any play can be asked about.** Dragonite's own search leaves out plays it thinks can't be right: not Mega Evolving when somebody could, a second Protect in a row, a status move that must fail. `best` takes them by name (`plays`, choice strings) and gives each a value beside its own. The review, the coach, puzzles, a replay's "what was played" and the Watch tab all do. The list of what a build can do (`engine/features.json`) says whether it can be asked; with an older one those plays stay unmarked.
- Its values are win chances, not position points, but over top players' plays the two regret scales match (mean 4.0 vs 4.3 on the shared closed-sheet set; median 0.1 vs 0.5). The review still uses each engine's own limits (see Game review).
- With one seed, values are stable across search time (a 1.5 s and a 5 s search give the same played value to within 0.5), so a verdict doesn't change on rerun. Other seeds move them more ([BENCHMARKS.md](BENCHMARKS.md#thinking-time)).

## Thinking time

A slider from **Speed** to **Depth** in the top bar, as on chess sites, instead of Fast / Normal / Deep. Eleven stops from 1 to 30 s, 4 s to start with, remembered in `vgc.think` (somebody who had picked Fast or Deep starts at 1.5 or 10 s).

- **Only where it means something.** It shows in the Battle Assistant. The Team Finder counts games, not seconds, so it has its own Fast / Normal / Deep in its form (`#quality`). The Meta tab has nothing to set. Watch keeps its own rising looks, since the match sets the pace there.
- **An answer early, then steadier ones.** The engine can't be read in the middle of a search and starts every question from nothing. So Best move asks a quick first look, then looks of about 2 s, and shows the average so far after each, weighted by time (`looksAt()`). Every look has its own seed.
- **The least it can take.** The engine does a fixed amount of work first, 0.5 to 1.4 s a question here, however little time it's given. So the slider starts at 1 s. On closed sheets the looks take turns at the four guesses at their team, each shown as it comes in, and all four are asked even past the time: at 1 s that takes about 3.
- **Averaging costs nothing.** It is what makes more time worth having: one long search is as uncertain about the win chance as a short one, while the average gets steadier ([measured](BENCHMARKS.md#thinking-time)). Puzzles, Grade my play and Compare engines average the same way, and show one answer at the end.
- **It ends** when the time is up, on **Stop**, when the board changes (the answer was for the old one) or when another question needs the engine. The answer so far stays, with how long it thought. The slider can be moved meanwhile.
- **Elsewhere:** team preview plays more quick games, and reviews take this long a turn, 10 s at most, because they ask about every turn. The built-in search has three depths, not a clock, so with it the slider shows Fast, Normal or Deep.
- **Wording.** The page doesn't promise that more time plays better. Our tests don't show it.

## Why this lead

The first part of the coach (`src/engine/lead-coach.ts`, `POST /api/lead-coach`). It explains the preview's pick with the same quick games, but gives all of `weights` to the opponent's plans with one lead, so each of their likely leads gets games of its own.

- **Two sets of games.** A scan of all 90 plans finds the ones worth judging. The numbers shown come only from new games, so a plan isn't flattered by the luck that got it picked.
- **"Clearly better" is a paired test.** Both plans play the same dice, and the difference must be 2.6 standard errors from zero, because many are compared. Close plans aren't listed.
- **A cause has to be tested.** Fake Out, Tailwind, Intimidate and the like are swapped for the likeliest other move or ability and the same games are replayed. Only a clear loss is called a reason. A Mega's ability isn't tried, as it changes when it evolves.
- **Win chances are scaled** with `realChance()`. A part's worth is the difference between two scaled win chances, not a slope: the scale bends too much for that.
- **Learned stat points.** In a best-of-three the games are played against the same eight teams as the preview's, which share out the likely spreads by weight. The recommended pick also plays the same dice against the usual points, so the page can say what the match has changed for it, or that it changed nothing clear. The damage column goes by the middle spread, as everywhere else.
- **Limits.** The players in these games look one turn ahead. The scale was fitted to whole picks, not to moves taken away, so read a reason's size as a guide.

## Guided review

The second part of the coach (`src/engine/guided.ts`, `POST /api/jobs/guided-review`). It takes a review's costliest turns and has the player choose before showing anything.

- **A second look.** The worst-looking turns are partly bad plays and partly the engine misjudging. Up to five are searched again for four times as long, and up to three that still give up clear ground become stops. All numbers come from that second look. It is the same engine, so a blind spot it has at any length stays.
- **More than one right answer.** Every play within the Good limit of the best counts as right. The options are in alphabetical order, so the order gives nothing away.
- **The smallest fix.** Of the plays as good as the best, the one that changes least of what was played names the kind of slip (`classifyMistake()`) and picks the damage facts.
- **Your own team.** `withOwnTeam()` uses the pasted team when it has every move and item the game showed. Otherwise the review guesses your sets, and could recommend a move you don't run, so the page says so. The ordinary review uses it too.
- **Hindsight.** The review knows what the opponent's Pokémon showed later in the game. The page says so.
- **Your puzzles** (`vgc.myPuzzles`, this browser only) keep each stop with its options and scores, so they need no engine. They come back after 1, 3, 7 and 21 days, and a miss starts again.

On 15 of the ladder's Reg M-D games, 15 of 15 turns held up in the second look. In a third look, three times as long again, 14 of the 14 stops were still mistakes and the recommended play was still within the limit in 13.

**From a watched match** (`web/watch-coach.js`, `guidedWatch()`, `POST /api/jobs/guided-watch`). The marks the Watch tab gives anyway choose the turns, after any that are still open are worked out. Then it's the same second look, from the boards the video gave.

- **Nothing gives it away.** The win chance, marks, graph and story are hidden from the start until the end. The video is put at the turn and held there. A shared tab can't be moved, so the teams above show the position with what's up on the field.
- **Nothing is read or judged meanwhile.** Moving the video for a question must not add turns to the match. Afterwards the video goes back to where it was. A live match goes on, so the turns missed count as a gap.
- **Plays shown in part.** If the video doesn't say whom a move was aimed at, a turn is a stop only when all it can have been comes to one verdict. The likeliest play then stands for what was played, and the page says so.
- **Learned stat points** go into the second look, as they do into the bar.
- **Puzzles** keep the position, as there is no replay to load. The key of a game is its teams, leads, length and winner: the same video doesn't count twice, and the games of a match count apart.

**Of a whole match.** From a Showdown set (`guidedReview(games)`, the button by the games) or a watched one (the choice when the review opens).

- **The costliest turns of the match**, not of each game: up to eight are searched again and up to five asked about, the costliest first, so stopping early loses least. From a Showdown set no game gives more than three.
- **Each game counts by itself** toward habits and accuracy, and its turns are the same puzzles as from a review of that game alone.
- **Who is who.** Showdown's games go by the player's name. In a video, the games next to the one shown belong to the match while both teams still fit: six Pokémon a side at most, two or more seen in both games. If the teams fit better crossed, the players have changed places, and the side you chose follows them.

## Playing against the bots

The Play tab (`src/play/`, `web/play.js`). `src/play/types.ts` holds what its parts share.

- **A game is its record:** seed, both teams and every choice. The battle is played again from it for each question. That makes reloading, taking back and reviewing free, and keeps the server and the web build without any state to lose.
- **Nobody sees more than a player would.** The page's view of the bot's side is built from the log as you saw it. The bot gets your record without your pending choice, and works from its own picture of your side: what it has seen, and likely sets for the rest. Tests change hidden things and check that neither the view nor the decision changes.
- **A character is a mind and a style.** The mind says what plays are worth: a fast rule-based player, or one of our engines. `fog` blurs how well it tells plays apart, `blunder` makes it miss altogether. The style adds to a play's worth for what the play does (damage, Protect, switching, speed control, favourite moves), in win chance. So a strong bot can have a clear character, and a weak one loses for a reason you can learn to use.
- **Engines play untouched.** A version is built from its own commit with its own networks and settings, and never stands in for another. What differs from the ladder (one thread, less time, no memory of opponents) is written beside it.
- **Ratings are measured,** on the scale of the engines' own matches (`scripts/rate-bots.ts`). The engines keep their published Elo, though a browser gives them less time than they had. The page groups bots by the measured rating, not by the one they were meant to have. 4,219 closed-sheet games put the 24 bots between 654 and 1808, ±62 to 89 each, on a scale that rests on four Dragonite versions. No rating has been checked against people or on open sheets. Random legal moves nearly nine times in ten still rate about 790 with a real team, so the ladder can't go much lower without playing badly on purpose.
- **Assisted games don't count:** taking a turn back or asking for a hint keeps the game going without a trophy at the end.
- **Downloads.** The versions share networks and code as separate compressed files. None is fetched until its bot is picked, and none is part of the offline install.
- **The characters are Pokémon trainers** of the Generation 4 classes (Youngster Pip, Sailor Stig), with the official sprites, as the owner asked. The class fits what each one is like. Trainers come from Showdown's sprite collection and the engines' Pokémon (Platinum) from PokeAPI's, loaded by address like the app's other Pokémon sprites, not copied here. Offline the frame stays empty. No real players.

## The Coach tab

`web/coach.js`: one thing to do next, and one place to start reviewing, training and preparing.

- **Opening book.** The first eight different teams of the [meta forecast's](META.md) field: real lists that together look like what the next major should bring, and any number of the first ones is a fair sample. A past regulation has its majors' top cuts there. Without either, recent top cuts with full lists, by players over place: second of 200 comes before first of 70. For each: Dragonite's model of what people would bring, the quick preview's pick, and "why this lead" at Fast. Hardest first. It is kept until the team or regulation changes.
- **How to play this team** (`web/guide.js`, `src/engine/guide.ts`). The Teams project writes the text; its writer and the 16 common teams are copied into `src/data/guide/`, so the desktop app has them too. The words come at once, the leads when you ask, because they take quick games against each team. Who "usually leads" or is "a specialist" is said only after six teams: two say nothing about that. Damage counts only the two Pokémon that meet, with the weather and terrain they bring themselves.
- **Habits** need 5 cases over 3 games, and accuracy is compared only between two spans of 10 games. Less than that is mostly luck.
- **Private.** `vgc.coachLog`, `vgc.book` and `vgc.guide` stay in the browser.

## Static web build (`/app/`)

The project site serves Stockvish at `/app/` (which redirects to `app/site/`) with no server behind it. `npm run build:web` (`scripts/build-web.ts`, esbuild) produces `site/`, and the built files are committed because Pages serves `main` as it is.

The Engine project's build (`engine/web/dist`) isn't in git, so it can be older than the engine. `build:web` then stops and says what to run, rather than put the site back to an old engine.

**While a new version goes up**, GitHub Pages can serve some of its files and not others for a minute, and browsers keep old ones for ten. Three things keep that from stopping anyone: the page tries again for about a minute, replacing what the browser remembers (`web-src/web-api.js`), and says it's waiting; the version before leaves its `chunks/` on the site for one more, for pages that are still open; and `test/update.cjs` plays such a changeover.

| Piece | Desktop app | Web build |
|---|---|---|
| API | `src/api.ts` over HTTP (`src/server.ts`) | `src/api.ts` in a Web Worker (`web-src/api-worker.ts`); `app.js`'s `api()` posts to it through `web-src/web-api.js` |
| Simulation pool | `worker_threads`, cores − 1 | Module Web Workers (`web-src/pool-web.ts`), at most 6, or 2 when `navigator.deviceMemory` ≤ 4 GB |
| Showdown | the package, `require`d | its `sim/` modules bundled directly, with `sim/dex.js`'s data loader patched to a static table of the data files the formats need |
| Usage stats | downloaded from Smogon and cached in `./cache` | baked into `site/data/usage/<format>.json` at build time, because smogon.com sends no CORS headers |
| Replays | fetched by the server | fetched by the worker; replay.pokemonshowdown.com allows CORS |

Choices:
- **One API module for both.** `server.ts` is now only HTTP. Every endpoint, the job queue and the replay cache live in `api.ts`, so the two builds cannot drift apart. The engine code is unchanged: the build swaps `ps.ts`, `pool.ts` and `usage.ts` for their `web-src/*-web.ts` twins with an esbuild plugin.
- **The whole API runs in a worker,** not on the page, so a forced-switch scan or a team search never freezes scrolling. The worker spawns the simulation workers itself (nested workers work in current Chrome, Firefox and Safari).
- **Only the data the formats use.** Showdown's `dist/data` is 108 MB, mostly random-battle sets and other generations. The build bundles the base gen9 data plus the mods the supported formats need (today `champions` and `championsregmb`). Formats whose mod isn't bundled are dropped from the format list instead of failing it. The simulator and engine come to 5.4 MB minified, about 0.9 MB gzipped.
- **`keepNames`.** Showdown's battle serializer tells objects apart by `constructor.name`, so minification must keep class names. Without them every cloned battle broke ("getMoveRequestData is not a function").
- **The patches fail loudly.** Each source patch checks that it still applies, so a Showdown upgrade that moves the code stops the build instead of shipping a broken bundle.
- **Offline.** A service worker (`web-src/sw.js`) precaches the page, the engine and the newest regulation's usage stats on the first visit; other regulations are cached when first used. Files are network-first with the cache as the fallback, so a new build is picked up on the next online load. Content-hashed chunks and images are cache-first. Each build has its own cache, named from a hash of its files, and older caches are deleted on activation.
- **Tests.** `npm run test:web` builds into `scratch/` and runs the same browser test as `test:ui` (open sheets, replay import, review, team finder) against a plain static server. Both builds give identical answers on it.

## Engine choices

- **Board to battle (`state.ts`).**
  - Builds a real Showdown battle, then writes the board in directly: HP, status, boosts, items, field, side conditions and volatiles.
  - After writing, it **recomputes move restrictions and trapping the way Showdown's `endTurn` does**. Encore, Taunt, Disable, Choice lock, Assault Vest and the trapping abilities only take effect at that point. Without this step an Encored Pokémon could still pick any move.
- **Locked moves (`choices.ts`).**
  - When a Pokémon is locked (charging a two-turn move, recharging, Outrage), it gets exactly one option, `move 1`, with no target. Showdown rejects a target there.
- **Damage (`calc.ts`).**
  - Uses Showdown's own `getDamage` with a fixed roll and no crits, so every modifier applies.
  - State that the call can mutate (`eventDepth`, `effect`, `activeMove`, item, volatiles) is snapshotted and restored. Leaks caused stack overflows and stray choice-lock logs.
- **Evaluation (`eval.ts`).**
  - Material (HP × status × boosts), 0.45 × KO threat with speed order, field control, and a small bonus for Tera still unused.
  - Volatile effects are multipliers on a Pokémon's value:

    | Effect | Weight |
    |---|---|
    | Perish Song | 3 → ×0.75, 2 → ×0.45, 1 → ×0.12 |
    | Substitute | up to +0.12, scaled by how intact the Sub is |
    | Leech Seed | −0.06 |
    | Salt Cure | −0.07, or −0.12 for Water/Steel types |
    | Drowsy | ×0.82 |
    | Encore | ×0.9 |
    | Must recharge | ×0.85 |
    | Taunt | ×0.97 |

    The weights are hand-tuned. Tuning them against replays is on the roadmap.
- **Move search (`search.ts`).**
  1. Screen joint actions with one-turn simulations.
  2. Build the payoff matrix.
  3. Run regret-matching+ to find a Nash equilibrium.
  4. Run a double-oracle expansion.
  5. Look a second turn ahead for the leading plays (below).
  6. Roll out the top plays for win chances.
  - We chose a one-turn matrix game over full-depth tree search: simultaneous moves make deep trees explode, and most VGC decisions turn on this turn's guessing game. The second turn is added selectively.
- **Second-turn lookahead (`lookahead` in `search.ts`, `lookaheadPairs` in `sim.ts`).**
  - **Why.** Benchmark misses were dominated by plays whose payoff comes a turn later: setup, Tailwind, sleep, Helping Hand / Follow Me, positioning switches. A one-turn evaluation can't see them.
  - **What.** Take our top plays (fast 4 / normal 6 / deep 8) against each world's likeliest opponent replies (4 / 5 / 6). For each pairing:
    1. Play turn 1.
    2. Build turn 2 as its own simultaneous game, using the heuristic player's top k plays per side (4 / 5 / 6).
    3. Simulate and evaluate every cell, then solve that small matrix.
  - **Blending.** The turn-2 value is blended with the turn-1 value, at weight `TUNE.lookaheadWeight` = 0.85. The resulting sub-game is solved again for the mix and the opponent prediction.
  - **Ranking.** Plays outside the refined set keep their one-turn ranking, below the refined ones. Their scores are on a different scale, so don't compare across the two.
  - **Turn-2 candidates.** They come from the heuristic player (`rankJointChoices` / `policyCandidates`), not simulation screening. That keeps a turn-2 game to k² simulations, so all of it runs inside a worker task.
  - **Noise was the first problem.** With independent random seeds per cell, the lookahead made agreement *worse* (top-1 18% → 10%): random damage rolls and crits reordered close plays.
  - **Fix: common random numbers.** Every play compared against the same opponent reply uses the same seed (`crnSeed`). With that, the same lookahead raised top-1 to 22–24%. CRN is also used in the main payoff matrix.
- **Determinism.** The same board gives the same answer every time. That matters for the game review (a verdict that changes on rerun isn't credible) and for tuning (a 2-point difference must come from the change, not from scheduling).
  - All seeds are derived from the position (`crnSeed`) or fixed counters, never the clock.
  - The damage cache used by the evaluation lives in each worker. It used to survive across tasks, and its key missed state that changes damage (abilities on the field such as the Ruin abilities or Friend Guard, Supreme Overlord's count, HP thresholds), so a result could depend on which worker had computed what before. The key now covers that state, and the cache is cleared at the start of every task and every search. Cost: about 5% speed.
  - **Cost.** Searches take about 0.5–1 s longer on `fast`. The work runs in the worker pool, so more cores help directly.
- **Closed sheets (`worlds.ts`).**
  - Determinization: sample several plausible opponent sets, consistent with what has been revealed, then average.
  - World 0 is always the most likely set.
- **Team preview (`preview.ts`).**
  - Scores all 90 × 90 bring/lead pairs with a 1-on-1 damage/speed matrix.
  - Solves that matrix game, then plays simulated games between the best candidates.
- **Team finder (`teamfinder.ts`).**
  - The metagame is up to half real teams: the most recent tournament top cuts for the regulation (`teambuilder/meta/events`, newest first, no repeats, each Pokémon as its Mega forme when it Mega Evolved in that run). Their Pokémon join the candidate pool even when usage stats rank them low. The rest are sampled by teammate lift. The two kinds alternate, so the simulated games cover both, and results name the event teams ("Tzegu's team (1st)").
  - **Games decide, not a score.** The finder starts from recent tournament teams and teams drawn the way people build (each member by its usage and how often it's seen with the others). All play the metagame. Then, for a few generations, the best few get one-member changes, and parents and changes play again. The best of all race for the final order.
    - A beam search by a fast score (damage and speed table plus composition bonuses) used to pick the finalists. Measured against its own games and against real ladder teams, its picks were no better than usage draws, so it's gone ([measurements](BENCHMARKS.md#team-finder-does-it-find-strong-teams)). The score still picks which set tweaks Test my team tries when the slower simulator plays (Scarlet/Violet formats).
    - Several small generations beat one large one for the same games: each step starts from a better team.
    - Parents, and the versions in the last race, can't all be one team's near copies, so the results keep some variety.
  - **Real results count too** (`src/data/results.ts`). Simulated games alone let the search win by whatever the simulated players handle badly. So every comparison adds how teams with each Pokémon really did, from the full standings of the regulation's online tournaments.
    - It's a logistic model of each team's wins and losses: the event plus the sum of six ratings, each pulled toward 0.7 of its rating in the regulation before. Reg M-C's ratings alone predict Reg M-D nearly as well as its own, so a new regulation has something to go on from the first day.
    - Only the online events are used: they list every player. The official ones list a top cut, who all did well.
    - A team's sum counts only up to what the best tenth of real teams reached. Without that cap the search stacked the six best-rated Pokémon, which no real team resembles, and real results stop improving about there anyway.
    - The weights (0.8 per unit of win rate, 0.7 per unit of rating, in log-odds) are near the best for players left out of the fit in both regulations ([measurements](BENCHMARKS.md#what-predicts-real-results)).
    - Pairs of Pokémon and player skill were tried. Pairs made it worse and skill changed little.
    - "Beat their team" doesn't use them: general results say little about one opponent.
  - **Tuned sets** (`src/data/tuned-sets.ts`, `src/data/sets/<format>.json`). Each team gets the best version of each member's set, not the most common one.
    - `scripts/tune-sets.ts` measures them ahead of time: every whole set, item or attack people commonly run on a Pokémon, up to 5,000 quick games each, in real tournament teams against real tournament teams, with the same luck as the most common set.
    - Doing it while someone waits was tried first and found almost nothing: the effects are 1 to 3 points, and a live race can only spare each version a few hundred games. Most of what a set is worth is the same in any team, so it only has to be measured once.
    - Measurements are pulled toward the average by their error, or the best of ten versions would mostly be the luckiest.
    - Unusual moves cost a little (`USUAL`): real players with the usual moves win more than games say, likely because the quick pilots undervalue moves like Protect and Swords Dance.
    - A gain that rounds to 0.0 points isn't a reason to change a set (`LEAST_GAIN`), even when the other version's moves are more usual.
    - The whole team is chosen together, so no item is used twice. Your own sets (`keep`) never change.
    - The card lists every set that beat the most common one, with what it gained. Changing the lists changes what's most common, so run `tune-sets.ts` after `fetch-lists.ts`. Until then the old measurements are compared with the new most common set's own, or not used.
    - **Stat points are tuned the same way** (`scripts/tune-spreads.ts`, `src/data/spreads/<format>.json`, `SetFactory.betterPoints()`): 1.3 points on each team it changes, about a third of them, and those were teams it hadn't seen ([measurements](BENCHMARKS.md#tuning-stat-points)).
      - Only what the finder hands out gets them. Opponents, guessed sets and the damage panel keep the usual points, since that's what people run.
      - Only clear gains are used: at least 0.2 points and 1.5 times the error. Looser rules looked better with weak simulated players and gained nothing with a strong one, so check stat point changes with the strongest pilot.
      - They apply only to the points they were measured against. If the usual spread of a set changes, its measurement is ignored until the script runs again.
      - Natures are limited to those at least 4% of the Pokémon's players use: lists do show natures, and players choose them well.
      - The card lists them folded, as the export has them already. Test my team tries them on your sets too.
    - "Beat their team" starts from the most common sets: what's good against the whole metagame says little about one team.
  - **Real opponents bring their real lists:** tournament teams play their exact sets, and drawn teams get sets drawn from the lists.
  - **The headline is the expected real win rate**, not the simulated one. 57% for the best team looks less exciting than 65%, but it's what the records support.
  - **The games are Tyranitar's** (`games/`, `fast-games.ts`) in Champions regulations: about 15 times as many in the same time as the app's own simulator, and they predict real results better. Its quick pilots look one turn ahead.
    - Each side brings any four of its six, equally often. Learning first what to bring predicts better, but costs too much against a whole metagame. "Beat their team" plays one matchup many times, so it does that (48 quick games first).
    - A changed team member keeps its slot, so both versions bring the same places with the same dice.
    - If it can't read a set in the pool, or for Scarlet/Violet formats, everything is played in the app's own simulator as before.
    - `web/games.wasm` is committed, so running the app needs no Rust.
  - **Fixed members** (`include` by name, `keep` as exact sets) are in every starting team and never change. They come first on the card; when items clash, the newcomers change theirs.
  - Shown teams share fewer than 4 members. Only the free places count when some are fixed: under 60% of them may match.
  - **The last race** (`race.ts`): each round the better half plays on, until two are left. It plays new games: the ones before chose who's in it, so they flatter the winner.
    - Game *g* against a metagame team uses the same seed for every team, so they share their luck.
    - **At Deep a better player plays the last two rounds** (`wide` rounds, five times slower). The quick player misjudges a team by about 2 points however long it plays. Only Deep plays enough games for that to matter more than luck. Both players' results count, each by how far it can be trusted, on the better one's scale.
    - Win rates, shown and ranked, are pulled toward the group's average as if by 30 extra games, so 60% over 16 games doesn't outrank 56% over 200.
    - Single matchups ("Best into", "Struggles into") count the matchup model as two extra games. One or two games alone say 0% or 100%.
  - **"Dragonite" means a Dragonite that doesn't Mega Evolve** (`usualSet`, `noMega` in `sets.ts`). It used to get the most common set, which holds the stone, without counting as a Mega, so found teams could carry four stones.
  - A team that is exactly a tournament team's six says so on its card.
- **Faster games (`ps-fast.ts`).** Showdown asks every effect on the field for a handler at each event, and nearly all have none. Those failed lookups were nearly half of a simulated game. Each effect's handlers are now listed once, which makes games 1.8 times as fast, for the built-in search too. `test/ps-fast.ts` plays the same games both ways and compares every log line, so a Showdown update that changes this code fails the test. The browser build has its own `ps.ts`, so the module installs itself wherever battles are made, and `build-web.ts` fails if it's missing.
- **Usage data (`usage.ts`).**
  - Uses the largest-sample month among the 6 most recent, at the highest rating cutoff whose file is at least min(1.5 MB, 50% of the largest).
  - New regulations with no stats yet borrow the previous regulation's stats, corrected by the regulation's own tournament lists.
- **Tournament lists (`lists.ts`, `src/data/lists/<format>.json`).** A new regulation has no ladder stats for a month or more, and the ones it borrows don't know its new items. In Reg M-D, 742 of 830 Rillaboom hold Assault Vest; the borrowed stats said Miracle Seed.
  - `scripts/fetch-lists.ts` collects every full list from the online events in `teambuilder/meta/events` (public standings on play.limitlesstcg.com). The file keeps counts, common whole sets and the top cuts' lists, without names.
  - They're used while the stats are borrowed. Borrowed stats still count, but only as much as five teams.
  - A guessed set starts from a whole set people ran, not from separate averages, so its item and moves fit together. What's known of the set stays.
  - Lists give no stat points. Those are the usual ones for the set's nature, except on teams the finder builds (tuned stat points, above).
  - Everything that guesses sets uses this: closed sheets, team preview, the damage panel, reviews and the finder.

## Damage & speed panel

`src/engine/report.ts`, served by `POST /api/report`.

- **Why synchronous:** it takes about 20–40 ms, so it skips the job queue and refreshes on every board edit. Edits are debounced by 300 ms, and stale responses are dropped by a sequence number.
- **What's computed:** world 0 of the closed-sheet worlds, which holds the most likely sets. Damage comes from the same `estimateDamage` the search uses, so the panel and the engine never disagree.
- **Mega and Tera variants:**
  - A Mega variant clones the battle and runs Showdown's own Mega Evolution. Ability changes (Drought, Mega Launcher...) and stat changes then apply, including the new speed for that turn.
  - Tera uses `estimateDamage`'s `tera` flag.
- **Damage bars:** they show the max roll against the target's **current** HP, so a full red bar means a KO. The numbers stay as % of max HP, matching how players read calcs.
- **Closed sheets:**
  - Each opponent also gets an "up to" Speed: max Speed investment plus a +Spe nature, with the same item, boosts and field.
  - The assumed sets are listed, so the user knows what the numbers rest on.
- **KO blockers:** a KO blocked by Focus Sash, Sturdy or a Substitute is labelled with the reason.
- **Crits toggle:** reruns every calc with `willCrit`, so Showdown applies the crit rules itself: ×1.5, the attacker's drops and the target's boosts and screens ignored, Battle Armor and Shell Armor respected. The ranges already show the min and max roll, so there's no roll toggle.
- **Switch-ins:** for every healthy benched Pokémon on both sides, the strongest hit each opposing active Pokémon would land on it if it came in now.
  - One cell per attacker (best move, range, KO) instead of full move lists, because the question is "can this take a hit", not "which move".
  - The simulator ignores the ability and item of a Pokémon that isn't on the field, so the benched Pokémon is marked active for the calc. Without that, Multiscale, Assault Vest, Thick Fat and the like were silently missing.
  - Intimidate on entry is applied to the attackers first: −1 Atk, or the Defiant, Competitive and Guard Dog responses, and nothing for Clear Body and the other blockers.
  - Under closed sheets, their bench is the likeliest back two from world 0, and it's labelled that way.

## "Why this play"

Under the recommended play, one line per action, built in the browser from the damage & speed report (`whyLines` in `web/app.js`):

- **Attack:** damage range and KO chance against the target (both foes for spread moves), and who moves first: priority, or the Speed comparison with Trick Room applied. Under closed sheets it warns when the target could outspeed with max investment.
- **Switch:** the strongest hit the incoming Pokémon takes from the attackers on the field, after its own Intimidate.
- **Why client-side:** the report already has these numbers and takes about 30 ms, so this needs no engine change and can't disagree with the damage panel. It always uses no-crit numbers, whatever the panel's toggle says.
- **Not yet:** the opponent reply the play guards against. That needs the search to return each top play's payoff against each likely reply.

## Replay import

`src/data/replay.ts` and `POST /api/import-replay`. The input is a replay link, a replay id or a raw log.

- **Browsing.** `GET /api/replays?format=` asks Showdown's replay search for the format's public games, sorted by rating, and returns the top 30. The list is cached for 10 minutes so reopening it is instant and Showdown isn't hammered. Clicking a game loads it like a pasted link.

- **A whole best-of-three from one link** (`src/data/match.ts`, `POST /api/import-match`, `web/match.js`).
  - Showdown has a replay of each game and none of the match. Each game's log names its match room and says which game it is, so a found game is always checked against its own log, never guessed from who played.
  - Game 1's number is the match room's plus one (756 of 763 matches; plus two or three in 5 more), so it's asked for directly. The room's own link works the same way.
  - The other games come from the replay search by format and time. A replay is uploaded as its game ends and the next game starts right after, so there is little to look through: a match takes 2 to 5 requests, and never more than 12 searches.
  - **No player's name is sent.** A search by name would be shorter, and it would tell Showdown whom you're looking at.
  - It stops when somebody has won the match, so a 2–0 doesn't go looking for a game 3.
  - The game in the link opens at once; the others are looked for meanwhile, outside the job queue, so a review isn't held up.
  - Private games have a password in each link and the search doesn't list them. The page says which game is missing and takes several links together. Several links of single battles between the same two players count as a set too.
  - Checked on 8 public matches of two regulations, from every one of their games and from the room's link: all games found each time.
- **The log is replayed, not simulated.**
  - We walk the protocol lines (`|switch|`, `|-damage|`, `|-start|`, `|-sidestart|`...) and keep a light per-Pokémon state.
  - At each `|turn|N` we take a snapshot. Simulating would need the hidden sets and RNG, which we don't have.
- **Snapshots use the UI's board shape.**
  - HP %, boosts, positions, `fx` effects and `known` reveals, so the UI can load any turn without translation.
  - This couples the parser to the UI model. We accepted that because the board shape is the app's lingua franca.
- **Turns left are counted.**
  - Conditions start at their normal duration and tick at each `|upkeep|`.
  - With an open sheet we know whether the setter held the item that extends it, so the count starts at 8. Without one, a condition still up when its count runs out was extended, so it gets 3 more.
- **Team species vs battle formes.**
  - `-*` wildcards in team preview (Urshifu-*, Zamazenta-*) and battle-only formes (Megas, Crowned, Hero) map back to the team species through `battleOnly`.
  - Set inference uses the battle forme when usage stats list it separately (Zamazenta-Crowned uses the Rusted Shield set).
- **Revealed info is per turn.** Each snapshot only knows what had been revealed by then, so closed-sheet analysis of turn 3 doesn't peek at turn 7.
- **Abilities are checked.** A revealed ability only feeds set inference if the species can actually have it. That excludes As One's Grim Neigh, a Mega's ability and Traced abilities.
- **"Brought".**
  - Once 4 Pokémon on a side have appeared, the other two are marked "Not brought".
  - Before that, unseen Pokémon stay "Back / unknown", and the engine samples them for the opponent.
- **Actions.**
  - Each turn records what each side clicked: the move and target, Mega or Tera, or a switch.
  - A `|switch|` counts as a switch action only when it comes before any move that turn. Later ones are pivots (U-turn, Eject Button) or replacements after a faint.
  - This is what the replay comparison and the benchmark use.
  - A move that Encore changed before its user acted is marked `forced`: the player asked for something else, so it isn't graded.
- **Dragonite gets the real log, not one rebuilt from the board** (`boardFromReplay()` attaches it as `Board.log`, `positionLog()` passes it on).
  - The board can't say everything: turns slept, Protects in a row, hazards, who holds the rock behind the rain, an item handed over by Trick. Dragonite's own log reader keeps track of all of it.
  - The lines are fitted to the player asked about: they are always player 1, their Pokémon go by the request's names instead of nicknames, and their HP is in points. Players' names, chat and sheets are left out.
  - The request (which plays are legal) still comes from the battle built from the board.
  - An audit of 33,356 positions from 2,124 games, comparing both ways of reading a log, found why this matters: the rebuilt log was one turn late in every position, named Struggle as the last move in most, and forgot a side's used Mega once that Pokémon had fainted. Now the two readings agree but for a few dozen cases (Aegislash's forme, Illusion).
  - Boards set by hand have no log, so theirs is still written from the board, with the first and third of those mistakes fixed.

## Board effects

These can be edited per active Pokémon, under **Effects**:

| Effect | Showdown volatile | Notes |
|---|---|---|
| Encore (move, turns) | `encore` | Also sets `lastMove`. Restrictions are recomputed so only the Encored move is legal. |
| Substitute (% HP) | `substitute` | 25% is a fresh Sub. |
| Perish count | `perishsong` | The count shown is the duration. At 1 the Pokémon faints at end of turn. |
| Taunt (turns) | `taunt` | |
| Disable (move, turns) | `disable` | |
| Confused | `confusion` | |
| Leech Seed | `leechseed` | The seeder is the foe in the same slot. |
| Salt Cure | `saltcure` | |
| Drowsy | `yawn` (1 turn) | Falls asleep at end of turn. |
| Throat Chop | `throatchop` | Lasts this turn. |
| Charging (move, target) | `twoturnmove` + move volatile | Locks the move and its target. |
| Must recharge | `mustrecharge` | |

On **Next turn**, the UI counts these down. Perish at 0 faints the Pokémon, drowsy becomes sleep, and one-turn effects clear. A Pokémon on the bench has its effects reset, because volatiles end on switch-out. The editor is therefore only shown for active Pokémon.

## Game review

`src/engine/review.ts` and `POST /api/jobs/review`.

- **What it does.** Runs the search on every turn of a replay from one player's side, as they saw it: closed sheets unless the game had open team sheets.
- **How the played move is scored.** It's always evaluated, through `SearchOptions.include`, even when screening would have dropped it. It also goes through the second-turn lookahead, so the comparison with the engine's best is on one scale.
- **Marks** are chess.com's classes, by what a play gives up against the engine's best (`src/engine/grades.ts`, one place for the reviews, the coach and the Watch tab):

  | Mark | Dragonite (win chance) | Built-in search (position points) |
  |---|---|
  | !! Brilliant | best play; at most 3% of players would find one as good | not given |
  | ! Great | the same, at most 10% | not given |
  | ★ Best | rank 1 or ≤ 0.75 | rank 1 or ≤ 0.75 |
  | ✓ Good | under 3, or 10%+ of the engine's mix | ≤ 2, or 10%+ of the mix |
  | ≡ Book | first turn, among the 10 usual plays, and at least Good | not given |
  | not marked | 3 to 7 | ≤ 4.5 |
  | ✕ Miss | Mistake or worse, from 65+ down to 45–60 | the same |
  | ? Mistake | from 7 | ≤ 9 |
  | ?? Blunder | from 15 | more than 9 |

  How they were chosen:
  - **"Would find"** is the share of human play, by the Engine project's model, on plays within 3 points of the best. Brilliant and Great also need the usual player to lose 10 points or more and the position to be open (10 to 90): a rare play that's no better than the usual one isn't brilliant. chess.com asks for a sacrifice; here being hard to find stands in for it.
  - **No Inaccuracy.** It isn't one of the classes asked for, so what costs 3 to 7 stays unmarked, but still lowers the accuracy.
  - **A Miss** comes before Mistake and Blunder when a clearly won position is let go to about even.
  - Dragonite's limits are the Engine project's own cut-offs. That a cost is real, and how often each mark comes up: [BENCHMARKS.md](BENCHMARKS.md#marks-do-they-mean-anything).
  - **Mixed plays.** A play the engine's own equilibrium mixes in at least 10% of the time is never graded below Good, because doubles turns are mixed strategies.
  - **Decided positions.** When both plays score at least 75 or at most 25, regret counts half, as chess engines treat slips in won positions.
- **What was aimed at whom.** A log shows whom a move hit, not whom it was aimed at. The review takes who stood there when the turn began, since a Pokémon that switched in can't have been aimed at. When Follow Me drew the move, or a Pokémon on that side had just fainted, it can have been either: the play is marked only if both would get the same mark.
- **Still left out:** a turn in which a Pokémon fainted or was stopped before it moved. Its choice isn't in the log. Guessing it by what people usually do would get only 88% of the marks right, and for only a quarter of those turns.
- **An abandoned scale.**
  - For part of Dec 21 the app used a laxer scale (Blunder above 30) and gave Protects and switches 10 points back. Both came from an Engine study that was withdrawn the same day. Its redo against final results (983 games, reported by the Engine agent) found that losses from 3 points up do cost games, at about 56% of their size [43%, 70%], with no clear difference between Protects, switches and attacks. So a cost is real, but likely smaller than the number shown.
- **Accuracy.** 100 × average credit: Brilliant, Great, Best and Book 1, Good 0.85, unmarked 0.55, Mistake 0.25, Blunder 0. A Miss counts as the Mistake or Blunder its cost makes it.
- **Eval graph.** The engine's best-play score at the start of each turn, from the reviewed player's side, drawn as a line around the dashed 50 "even" line and ending at 100 or 0 for the result.
  - Turns that can't be graded (a Pokémon never got to act) still get a score, so the line has no gaps.
  - Only Brilliant, Great, Miss, Mistake and Blunder get markers, with their symbol, so the swing turns stand out. A crosshair and tooltip show each turn; clicking loads that turn on the board. The table's Position column has every value, for keyboard and screen-reader users.
  - One series, so there's no legend. The line uses the app accent at 2px with a 10% wash, and the grid is hairline, following the dataviz rules.
- **Lookahead noise.** When the opponent's likely replies are fewer than `laCols` (a near-certain double Protect, for example), the lookahead spends the unused column budget on extra seeds per cell, up to 4. The cost stays the same and the remaining cells are less noisy. A review grade once hinged on a single two-turn sample.
- **Brought Pokémon.** For the reviewed (or benchmarked) side, "brought" comes from the whole game, since a player knows their own 4. Before this fix, a switch to a Pokémon that hadn't appeared yet was impossible for the engine.

## Fair play

`src/engine/fairplay.ts`, `decisions.ts` and `spread-evidence.ts`, the page in `web/fair.js`, the study in `scripts/fairplay/`. What it found and how often it's wrong: [BENCHMARKS.md](BENCHMARKS.md#fair-play).

The question is whether somebody had an engine's help in a match. The method follows Ken Regan's for chess.

- **Playing well isn't evidence.** Some positions play themselves, and strong people find strong moves. So the check has two models of how likely each legal play is in a position: one fitted to people in tournaments and at the top of the ladder, one to engines. A play counts for an engine only as far as engines make it more often than people do there. One that everybody finds counts for nothing.
  - Both models weigh the same facts about each legal play: what it gives up, whether it's the engine's pick, how much the engine mixes it in, how likely a person is to play it (Dragonite's model of human play), and what kind of play it is (switch, Protect, Mega Evolution, leaving a Choice lock).
- **What the engine model learns from.** Four sources of equal weight each: Dragonite, Tyranitar, Salamence, and simulated matches of somebody following Stockvish. A fifth, as heavy as one engine, is all outside bots with open sheets together. Followers are in because copying advice is the case the check is for. The outside bots count as one because most play like average people, and at full weight they blur the picture ([the comparison](BENCHMARKS.md#bots-we-didnt-write)).
- **It looks for part-time help.** Somebody with an engine at hand needn't ask it every turn. So the evidence of a play isn't "engine or person?" but "a person, or a person who asks an engine on a quarter of their turns?". A human play then says little against help, and an engine's play much for it. A turn also counts more (0.4 to 1.6 times) where people typically give up more, since that's where help pays. This goes by the position alone, never by what was played ([what it gains](BENCHMARKS.md#who-asks-only-on-the-big-decisions)).
- **How unusual, not how guilty.** The human model also says what evidence a person would give by luck in the same positions, and how much people differ from each other in style. The score is how many standard deviations a player is away from that. "One strong player in N" is never put rarer than the number of people it was checked on. How much people differ in style is set at the cautious end of what fits, so that a long honest record doesn't add up to a flag.
- **It never says "cheated".** The page says how unusual the play is, how likely it would have noticed somebody following Stockvish (or another engine) with that many turns, and how many more matches would tell. While it would miss more than 1 in 10 people who follow Stockvish on every turn, it says "too few turns to tell", unless the score is over 2.33. Under eight turns it says so whatever the score.
  - Checks on named people stay on the device. Nothing is saved or sent.
- **What the player could know.** Open sheets show all but the stat points, and those come out over a match: from how much a hit took, and who moved first.
  - `spread-evidence.ts` reads the same facts. For each Pokémon it weighs the spreads people run by how well they explain every hit and every order seen so far, both teams at once, since a big hit may mean a strong attacker or a frail target.
  - Each decision is judged with what had been seen by then, earlier games of the match included. The player's own points come from the whole match: they knew them all along.
  - The engine looks twice, once with the likeliest points and once with drawn ones. A play that is only good against one spread isn't "the engine's move". In fact only the player's own points differ between the two looks: the Engine's worker doesn't read the opponent's from a sheet ([more](#their-stat-points)). Everything here was fitted and tested that way, so it stays until the next refit.
- **Choice items.** Taking a Pokémon out to choose its move again is a normal human plan, so leaving a lock is one of the facts both models weigh, and the page marks it.
- **Only clear turns count.** If a Pokémon never got to act, or several choices fit the log (Follow Me drew the move, Encore changed it), the turn is left out. Adding up the chances of several plays would count against the player.
- **A cap.** No turn counts for more than 8 to 1 either way, since a rebuilt position can be wrong.
- **Every legal play gets a value,** not only those the search would look at and the one played. Otherwise having a value gives away which one it was, and the check would find "engines" everywhere.
- **Time isn't used.** A log shows only when both players were done, so it's the slower one's time, and anyone with help can wait.
- **Champions Reg M-C and M-D with open sheets only.** That's what was measured. The list is in the model file (`formats`), and the Fair Play service in `fairplay/` follows the same one. With closed sheets honest people are flagged too often.

## Player review

`src/engine/profile.ts` and `POST /api/jobs/player-review`.

- **Input.** A Showdown username, a regulation and a game count (3 to 20). The server asks Showdown's replay search for the player's most recent public games in that format and runs the game review on each, from the player's side. Games that fail to load or parse are listed as skipped instead of failing the whole job.
- **Accuracy** is turn-weighted over every graded turn of every game, not an average of per-game scores, so a 4-turn game doesn't count as much as a 15-turn one.
- **Mistake patterns.** Each unmarked play that cost something, Miss, Mistake and Blunder is classified by comparing the played play with the engine's best, Pokémon by Pokémon:

  | Pattern | Played vs engine |
  |---|---|
  | Protected when attacking was better | Protect-type move vs anything else |
  | Didn't Protect when it was needed | the reverse |
  | Switched out when staying in was better | switch vs a move |
  | Stayed in when a switch was better | the reverse |
  | Right move, wrong target | same move (or a switch to a different Pokémon), different target |
  | Mega Evolution / Tera timing | same move, Mega/Tera differs |
  | Picked a weaker move | any other difference |

  Patterns are ranked by total cost (position points given up), not by count: one 15-point blunder matters more than three 1-point slips.
- **Why labels and not actions.** The review already stores the played and engine labels, and the labels carry everything the patterns need. Parsing them (`parseLabel`) keeps the profile independent of the simulator's choice format. `test/profile.ts` pins the label format.
- **History.** Each player review's accuracy is kept in the browser's localStorage (last 12 per player), and the next review of that player in the same regulation shows the trend. Nothing is stored on the server.
- **Cost.** A review is one search per turn. On `fast` that's roughly a minute per game on a 4-core laptop, so the default is 5 games and the job shows progress per game.

## Showdown player (`choose.ts`)

`src/engine/choose.ts` exports `bestChoice(format, logLines, request, { ms })`. It answers a Showdown `|request|` with a choice string, so the app's search can play real games, for example in the shared arena against the engine (`engine/tools/sd_arena.js`).

- **Position.** The log so far goes through the replay parser, so live play and replay import share one code path. Mid-turn (forced switches), a synthetic `|turn|` line makes the parser snapshot the current state. Our side's HP, status, actives and brought 4 are then overwritten from the request, which is the ground truth.
- **Our sets** come from the request. It shows real stats but not the spread, so nature and stat points are fitted: for each nature, the smallest SP (Champions) or EVs per stat that reproduce the shown stat. This is exact on the test teams.
- **Opponent:** closed sheets: what the log revealed, plus usage stats.
- **Team preview:** the app's bring-4 analysis (the pick with the largest mix), sent as `team <leads><back>` in request order.
- **Forced switches:** each assignment of healthy benched Pokémon is scored with the static evaluation and the best is sent. That takes milliseconds, not a full search.
- **Revival Blessing:** the same evaluation picks which fallen teammate comes back at half HP.
- **Switch numbers.** The search's own team order differs from Showdown's, so a `switch N` is remapped through the play's label ("switch to X") to X's index in the request. Move slots and targets carry over unchanged, because the sets and positions come from the same request and log.
- **Think time:** `ms` picks the preset: under 2.5 s fast, under 8 s normal, otherwise deep. The search isn't time-bounded.
- **Self-test:** `npm run choose-selftest -- --games 2` plays full games in Showdown's simulator against its random player, and fails on any rejected choice.

## Benchmark and tuning

- **Why a benchmark.** There is no ground truth for "best move" in doubles, but agreement with top-rated players over many positions is a useful, cheap signal. It found three real problems on its first run: Protect bias, switches cut by screening, and a Floette set-inference bug.
- **How it's run.** `scripts/benchmark.ts` reuses the replay importer (`replay-board.ts`), so it exercises the same code path as the app. It runs under closed sheets: the engine knows only what the player knew at that turn.
- **Weights.** Tunable weights live in `src/engine/tuning.ts`, and `VGC_TUNE` overrides them for A/B runs.
- **Rule for weight changes.** A change ships only if the benchmark doesn't get worse on the same replay set. Log every run in [BENCHMARKS.md](BENCHMARKS.md).

## Testing

- `npm test` runs these tests:
  - `test/lists.ts`: tournament lists, tuned sets, and sets guessed from teams alike.
  - `test/closed.ts`: drawn teams for closed sheets, and the engine's answers for them as one.
  - `test/preview.ts`: team preview by quick games: the 90 picks, their weights and rates, open and closed sheets.
  - `test/finder-web.cjs` (part of `npm run test:web`): the finder on the built site with default settings, as a visitor finds it, failing on any error shown. On 23 December a data refresh made the pool 1 over a multiple of 20, the damage table's last block had one Pokémon, and doubles can't start with one. The other tests only used the quickest setting. `calcBattle()` now stands a plain partner beside a lone Pokémon.
  - `test/replay.ts`: the replay parser, against an anonymized fixture log.
  - `test/team-image.ts`: teams from pictures, on the text the reader really gave for ten screenshots in eight languages, against what a person sees in them.
  - `test/meta.ts`: the forecast's file agrees with the blind test's own output, holds no player names, and every team to test against is whole and legal. `test/meta.cjs` (in `test:ui` and `test:web`) clicks through the tab and tests a pick.
  - `test/profile.ts`: play-label parsing and mistake classification for the player review.
  - `test/effects.ts`: effects are applied and enforced, Perish Song faints, Yawn puts to sleep.
  - `test/think.cjs` (browser): the slider, the early answer and its updates, Stop, a board that changes meanwhile.
  - `test/fairplay.ts`: the fair play check gives the same numbers as the study's Python, counts only clear turns, and is told of Choice locks. `test/spread-evidence.ts`: in random games with known points, every hit and order read from the log is possible with the true ones. It checks what is typed in by hand the same way, first turns and Mega Evolutions included. `test/points.cjs` (browser) goes through a set of two made-up games. `test/fair.cjs` (browser) checks a made-up game with the real engine.
  - `test/revive.ts`: Revival Blessing on the board, in real games (also with nobody left on the bench) and in the replay reader, and that it works once. `test/revive.cjs` does it in the browser.
  - `test/smoke.ts`: stats, sets, preview, and open and closed move search.
- `npm run test:ui` (`test/ui.cjs`) drives the real UI in Chromium against its own server on a spare port, using fixtures (`test/fixtures/`), so it needs no network once stats are cached. It covers:
  - open sheets → preview → board → damage panel → Encore → best move
  - replay import → turn 9 → best move with the replay comparison
  - the Team Finder
- `test/picture.cjs` (part of `test:ui` and `test:web`) draws a team screen and imports it by file, post link and paste. `test/serve.cjs` starts the app for both browser tests.
- `test/watch.ts` plays 24 whole games in the simulator and shows each turn to the match tracker as the screen would; its board has to agree with the simulator's. `test/watch-text.ts` does the same with the game's messages, written out in nine languages with misread letters and some missing, and has to get every stat change right when they're read exactly. `test/watch-end.ts` plays games to the end and checks who won. `test/watch.cjs` (part of `test:ui` and `test:web`) draws a match, records it as a video file, and also plays it in a stand-in for YouTube's player that is really captured and cropped. The two parts run side by side, each in its own browser; `--one-by-one` runs them in turn on a busy computer.
- `npm run test:web` runs the same browser test against the static web build (`node test/ui.cjs --site <dir>`), with a plain static file server in place of the app's server.
- Playwright isn't a dependency, to keep `npm install` small. The test skips if it's missing.

## Teams from pictures

"From a picture" reads Pokémon Champions' team screen, the picture players post when they share a team.

- **The layout does the work.** The screen is the same in every language and on every device: six purple panels with the text in fixed places. `web/team-image.js` finds the panels by colour, checks they form the game's 2 × 3 grid, and cuts out each line. The text reader only ever sees one clean line, which is why a small general reader (Tesseract) is enough.
- **The names do the rest.** What's read is close, not exact. `src/data/team-image.ts` compares it with every name it could be: first which Pokémon the whole panel fits (the name can be a nickname, and regional forms share a name, so ability, moves and type icons vote too), then only that Pokémon's abilities and moves.
- **Colours are evidence.** Type icons tell Arcanine from Hisuian Arcanine and settle close calls between moves.
- **The Stats tab checks itself.** Each stat is shown as its final value and its points, and most sets spend 66 points. Every nature is tried against all the numbers, so one misread digit, or nature marks too small to see, doesn't matter.
- **Say what's unsure.** A wrong move you're not told about is worse than a question, so anything below a clear match is listed with what was read. Blurry pictures are refused.
- **Private and offline.** The picture is read in the page and never leaves it; the API only gets text. The reader's files (14 MB, of which one language uses about 5) are in `web/ocr/`, loaded on first use, and kept out of the offline precache.
- **Post links** go to fxtwitter.com's public API, because X itself doesn't let a page read a post. Only the post's number is sent, and the page says so.
- **Names** come from PokéAPI's tables. The game can differ (Italian Zap Cannon is "Elettrocannone" on screen); such names go in `ON_SCREEN` in `scripts/build-names.ts`.

How well it reads: 56 team screens in 98 pictures from public posts were all found, with nothing else taken for one. In the 34 teams whose Pokémon and items were also published as text, all 408 agreed, and on the clean screenshots every move agreed with its type icon. The matcher was adjusted on those pictures, so five teams it had never seen were then checked by eye: four full-size ones were right in every field, and one 768-pixel thumbnail had one wrong move of 24, which it flagged (its Stats tab led to trying every nature). Simplified Chinese is untested on a real picture.

## Watching a match

The Watch tab puts an eval bar under a video. Four parts, each only knowing its own job:

1. **`web/battle-image.js` reads one frame.** The battle screen's layout is fixed, so colours alone say whether it's there, how full each HP bar is, each status, and who has fainted (5 to 20 ms, cheap enough for a playing video). Only then does the text reader get the names, numbers and conditions (about 0.3 s).
2. **`src/engine/watch.ts` follows the match.** It turns readings into a board, counts turns, and notices a new game or another match. The number and the bar check each other, so "100" read as "700" is still 100. The icons at the edges aren't in the team sheet's order, so whose icon is whose is worked out as Pokémon come and go.
3. **`src/engine/battle-text.ts` reads what the game writes** and says what happened (below).
4. **`web/watch.js` is the page:** the video, the shared tab, the engine and the history.

Choices:

- **A paused picture is still looked at once a second.** After a jump the new picture can come long after the new time; stopping once all was read left the page on the old turn for good.
- **Judge when players choose.** The screen has to hold still, and two readings a moment apart have to agree before a turn counts. Mid-turn screens are skipped.
- **Both sides are asked.** The engine judges the position as the left player and as the right, each knowing only their own bench, and the bar is the average. It answers after 1.5 s, then looks deeper (4 s, 9 s) while the turn stands.
- **A bar that lies flat.** The game puts one player left and one right, so left is blue and right is red, in the video, the bar and the teams under it.
- **YouTube needs a shared tab.** Browsers don't let a page read an embedded player. Sharing the tab and cropping to the player (Region Capture in Chrome and Edge) does it with one click. The app doesn't download videos.
- **Starting never waits on the browser.** Cropping, or the first picture, can stall while nothing on the page moves. So the page uses the player's place on the page until the crop arrives, tries without a crop after 2.5 seconds with no picture, and after 5 says so and offers the button again.
- **Only the whole player is read.** Scrolled partly out of sight, its picture is cut and every place on it would be wrong, so reading waits. The bar keeps saying what it said and the hint stands below it, because the buttons under a large video can't be reached without scrolling.
- **Private.** Frames are read on the device and never stored or sent.
- **Captured colours are a little off.** Chromium mixes up two video colour standards when it captures a tab: a yellow of 245, 234, 160 arrives as 247, 232, 159. The colour tests are set so real frames read the same with and without that.
- **Ask rather than guess.** A name that fits nobody (a nickname, or a hard one to read) gets the question "Who is …?". Matching more loosely isn't safe: "Fluffy" is as close to Flaaffy as a badly read name is to the right one.
- **It's an estimate, and says so.** What the video skips is missing. Two things are filled in when nobody read about them: Intimidate, and a Mega Evolution. A Pokémon with its Mega Stone is taken to have used it by its second turn out (89 times of 89 in the simulated games), or a turn later if the turn was read without a word of it.

### What the game writes

A turn's messages say what the screen of choice doesn't: stat changes, used-up items, moves, abilities, who is taunted.

- **Finding a line is cheap.** The message is always white, starts at the same place and has one or two lines; an ability's banner sits at the edge of its Pokémon's side. So every look (about three a second) checks those places for white strokes, and only a new line goes to the text reader. Two lines are compared a few letters at a time, because "Sp. Atk fell!" and "Sp. Def fell!" are nearly the same picture.
- **Whole messages, not keywords.** Every message in nine languages is a template with gaps. The Pokémon's names are found first, then the template that fits best with a few letters wrong, then the stat, move or item in its gap. The games' own wording comes with the pokemon-showdown package, so nothing had to be translated by hand. Messages that change nothing are templates too, so that they aren't taken for ones they resemble.
- **Which side:** "The opposing Sneasler" is on the right, on broadcasts too.
- **A line is dropped rather than guessed.** Two-letter stat names in Japanese and Chinese differ by one letter, so a misread one is left out.
- **Everything goes in with the next screen.** The page collects lines and sends them with the next reading, so the tracker stays a plain function of the state, the reading and the lines. Moving the video throws the lines away. When a turn is seen twice, the time more was read counts.
- **A turn that changed nothing still counts** if moves were read. Before, two Protects and two misses looked like no turn at all.
- **Closed sheets learn.** Moves, items and abilities shown go into the set guess and stay for the whole match. A Pokémon that used two different moves in a row isn't given a Choice item.
- **The leads' own Intimidate** is left to the engine on turn 1, which plays out their arrival itself, and is counted from turn 2.


How well it reads: of 2,341 still pictures of battle videos, 26 show a message in English, Japanese or Korean. 25 were found and read well enough to understand, the last was caught fading in, and nearly all still worked at 640 pixels wide. Four other pictures were taken for a message and read as nonsense, which fits no template. The left side's ability banner hasn't been seen on a real picture yet, so its place is the right one's, mirrored. What the messages are worth to the bar is in [BENCHMARKS.md](BENCHMARKS.md#watching-what-the-messages-are-worth).

On 14 real frames from broadcasts and watched battles (English, Spanish and Japanese), every HP and status was right, and every name but one or two Japanese ones was matched. A player 720 pixels wide was still enough. Of 12 real broadcast team sheets in the current style, all species, moves, abilities and natures that could be checked were right, with a couple of items flagged or missing. Live YouTube playback hasn't been tried from the development machine, which can't play it; a stand-in player was captured instead.

### The story of a match

`src/engine/watch-story.ts` says what each Pokémon did in a turn and why things changed; `web/watch.js` picks the turns worth telling.

- **A turning point is a swing of the bar** of 12 points or more between two turns, at most three a match. It goes by the bar, not by the marks: a critical hit or a good read turns a match without anyone playing badly, and the page says so ("Neither play was a mistake").
- **What happened, most important first:** faints with what caused them, Mega Evolutions, then crits, misses, turns lost to flinching or sleep, weather and the like. Each is put for or against a side, and those that explain the swing come first.
- **A target is worked out, not read.** The game never writes whom a move was aimed at. It's known when one Pokémon alone was hurt, fainted or protected right after; otherwise it stays unknown.
- **Marked from what was seen.** With a target or a partner's play missing, several plays fit. Each counts by how likely people are to play it, and the mark is given only if 80% of that agrees. Over 60 top games that marks 86% of plays with targets known as often as a video tells them, 99.5% of them the same as with the full play known.
- **Plays the engine left out are asked about.** Which play was made is known only after the turn was judged. If the engine has no value for it, the table says "Thinking…" and the page asks when it has time, with the same time to think, and keeps the verdict on the position.
- **Not Mega Evolving is a play of its own.** The tracker knows who Mega Evolved in a turn (1,066 moves of 1,066 in the simulated games), so a move without it is never marked as the one with it.
- **Rushed turns are judged again.** A video moves on faster than the engine thinks, so while the picture is idle the page goes back to turns it only had a moment for. A turn is also judged again when a play shows a move the guessed set didn't have.
- **Both sides, the same marks.** Each side's play is marked from its own seat, knowing only its own bench.
- **Every look asks again** for the plays it was asked about before, also when the look before was cut short, since each look ranks the plays anew.

### Correcting a turn

The viewer can put right what was misread (`web/watch-fix.js` is the form, `src/engine/watch-fix.ts` what it does).

- **What was read is kept, and played again.** Each turn keeps the readings and lines it came from. A correction is stored with them, and everything from there on is worked out again by the same tracker. So a wrong HP also puts right the turn it made up, and a Pokémon wrongly taken for fainted no longer starts a "new game" when it comes back.
- **A correction outlives the screen it's about.** The screen goes on showing what was misread. So a correction holds as long as the reading stays the same, even into the next turn, and ends when it changes. The cost: if the wrong number happens to be the right one a turn later, it's taken for the old mistake.
- **"This wasn't a new turn"** treats that screen like the pause in which a replacement is chosen: what was read of it stays, and the turn goes on.
- **A play filled in counts like one that was read.** It goes into the guessed set, a Choice lock and the like, and is marked. It comes after the lines that were read, so no faint is put down to it by mistake.
- **A wrong name is wrong everywhere.** Saying who it really is goes back to the first turn of the game in which that name was read.
- **Only positions that changed are judged again,** with a quick look at each before a deep one at the turn on show.
- **Undo, always.** One press takes back the last correction, and a turn's own form takes back all of its own.
- **Tested by breaking games.** `test/watch-fix.ts` misreads one thing in a simulated game, corrects it, and compares every later turn with the game as it was.

### How a game ended

A game's last turn has no screen of choice after it, so nothing is read there but the game's messages (`finish()` in `src/engine/watch.ts`).

- **Faints decide.** Players bring four, so a side with four down has lost. After every new line the page asks the tracker whether that's so.
- **Never the wrong side.** Over 90 simulated games 89 winners were known. With lines misread or missing and no team sheets it was 161 of 180, and none was wrong. The rest are left open, and the page asks.
- **What the messages can't tell is asked.** "The battle has ended due to a forfeit" names nobody, and "Misty won the battle!" names a player: that counts only if "Misty sent out …" was read before, which says whose name it is. If both sides' last Pokémon go down in one turn, the page asks too. So it does when the next game starts or the video runs out with no end read.
- **The end is a step of its own** after the last turn, like a reading without a picture. So the last turn gets its story and its marks from the same code as the others, and the end is worked out again with the rest after a correction.
- **It gives way.** If the same game goes on after all, the end is taken back and its messages count for the turn that's coming. What the viewer said is different: only another game's screen ends that.
- **An engine sure of the win isn't a win.** Until the game is over the bar stops at 99%.
- **The score** goes by team, not by side, since players can sit the other way round in the next game. It says "in the games watched", because the page may have joined late.

### Hits and turn orders off the screen

With both teams' sheets, a watched match gives away stat points as a replay does ([Their stat points](#their-stat-points)). `src/engine/watch-hits.ts` turns each turn into the same `Sight`s that people type in on the Battle Assistant.

- **HP shows only between turns.** So a turn has two HP numbers for each Pokémon, and the game's lines between them. A hit counts only if it, alone or with one other, explains what its target lost. For that, every Pokémon's turn must have been read, no other attack can have hit the target, and sandstorm, burns, Leftovers and the like must be known exactly. If an attack could have been aimed two ways, both have to give the same answer.
- **Struck twice, only the sum is known.** It still says something, so it's one fact about three Pokémon (`Sight` kind `double`, `Fact.c`): the chance of the HP left after both, going through every HP the first hit can have left. Spreads that come to the same attack, or the same defenses and HP, are taken together (`Trio`); all combinations of three Pokémon's spreads would be too many. Left out: Focus Sash or Sturdy at full HP, items and abilities that a first hit sets off (`BETWEEN`), moves whose power goes by the target's HP, and three hits or more.
- **When in doubt, nothing.** A wrong fact does more harm than ten right ones do good. A turn whose weather, terrain, screens or Trick Room don't end up as the next screen shows them is left out. So is a Pokémon that may have Mega Evolved unread. Moves that swap items or abilities end the reading for that game.
- **Turn orders are easier.** They come from the order of the lines: moves of the same priority, two switches, two Mega Evolutions.
- **Both sides are unknown.** Someone who plays knows their own points. Someone who watches knows neither side's, so `/api/match-points` works out both (`both`). If the players sit the other way round in the next game, its sights are turned round (`flipped`).
- **The bar uses what was known when the turn began:** the match's earlier games, and this game up to that turn. Using only earlier games was no steadier ([measured](BENCHMARKS.md#stat-points-off-a-watched-match)). `vgc.watchPoints` is the tick box. Marks follow the bar, since both come from the same answer.
- **A correction by the viewer** works the sights out again with the rest of the turn.
- **Reading hits checks the tracker.** A hit no spread can explain means something was followed wrong. That found three old mistakes: a Pokémon that came in and fainted in one turn was taken for its partner, a Mega Evolved Salamence was still credited with Intimidate, and "X sent out Rillaboom!" could mean the wrong side's.
- **One play left.** The engine gives no value when a side has only one legal play. The bar then goes by the other side's answer.

## Sharing, comparing, notes

- **Replay links.** `#game=<replay id>/<side>/<turn>` opens a public (or private, with its password suffix) Showdown replay from that side at that turn, with the board filled. Only the id travels, so the link is short; it needs the replay to stay on Showdown's server. Pasted logs have no id and get no link (Share position still works for their boards).
- **Position links.** `#pos=` + base64url of the deflate-compressed JSON `{v: 1, format, sheets, my, opp | species + hints, board}`. The board is the page's own board object, so a link restores exactly what was on screen. A typical link is about 1.7 KB, well within what browsers and chat apps accept. Opening one replaces the current pastes (saved teams are untouched), then clears the hash so a reload doesn't bring it back over later edits. Nothing goes to a server: the web build has none, and the link only needs the page.
- **Compare engines.** The Rust worker (slot 0) and the TS move job run at once, after the quick human-policy call the TS search uses as a prior. Plays are matched by their labels, so "both #3" means the other engine ranks the same play third. The two scales differ (win chance vs position score), so the card compares orderings, not numbers.
- **Opponent notes.** Keyed by regulation plus the opponent's six base species, sorted. A team with a different Mega or set still matches, which is the point for closed sheets. Notes open by themselves when the team has some.

## Their stat points

Best-of-three on open sheets: what the games so far give away about the opponent's points. `web/points.js`, `POST /api/match-points`, `src/engine/match-points.ts`, on top of `spread-evidence.ts` (the fair play check's reader, [above](#fair-play)).

- **Two sources, one method.** A saved replay brings its whole log. For games on a console or cartridge there is no log, so hits and turn orders are typed in, each with the board as it was right before (`Sight`). Both become the same facts and are weighed together.
- **Your own points count.** They're known if your team has them, which makes every hit tell more about theirs. Points equal to the usual ones for the set count as unknown: the app fills those in itself when a sheet has none.
- **On the first turn** the board leaves Intimidate and weather to the engine. The reader lets the leads set them off, then puts what was entered on top.
- **What can't be is left out, out loud.** If no usual spread comes near a hit, something on the board is likely wrong (a Mega not ticked, old weather), and a wrong fact does more harm than ten right ones do good. The page says what to check.
- **Ranges, not one answer.** The page shows where 90% of the weight lies, two points wider on both sides, since real spreads are often a little off the usual ones. Only stats that the match has narrowed by a fifth or more of the scale are listed. How often the ranges are right is written under the table ([measured](BENCHMARKS.md#stat-points-in-the-battle-assistant)).
- **Up to three spreads for the engines** (`fewSpreads()`): the ones with the fewest points between them and all that's likely, each with the weight of what it stands for. A Pokémon without a single fact keeps the usual points.
  - **Best move:** Dragonite and Salamence play them as often as they're likely ([what it's worth](BENCHMARKS.md#what-the-engine-does-with-them)).
  - **Team preview** plays its quick games against eight teams that share the spreads out by weight (`likelyTeams()`).
  - **Damage, speeds and the built-in search** take one: the spread in the middle. It was a little nearer the truth than the likeliest one.
- **How they reach the engine.** The Engine's worker reads species, item, ability, moves and nature from the opponent's sheet, but not the points, and draws those from usage. Its position format does take weighted sets for each Pokémon, so `spreads-worker.ts` puts a few lines around the worker that fill them in when a question has `spreads`. Without `spreads` the worker is as it was, and a worker that reads `spreads` itself isn't wrapped twice.
  - Until 26 December the learned points went into the sheet's text, where Dragonite and Salamence ignored them. Only the damage numbers, the speeds, the quick games and the built-in search used them. `test/spreads-worker.ts` now checks that a different spread gives a different answer.
  - **Game reviews don't send them.** The marks are fitted to the engine's answers without them. The Watch tab does, because its bar and its marks come from one answer.
- **One sitting.** Only games within three hours of each other count, as for the score. Another player may bring the same six with other points.
- **Open sheets only.** On closed ones the item and nature are guesses too, and a wrong Choice Scarf would be read as Speed.
- **Storage:** `vgc.oppSeen` holds the last 12 games over all opponents (logs without the chat, or what was typed in), beside the notes and not in them, so `vgc.oppNotes` stays small. Deleting a game from the notes deletes it here. `vgc.usePoints` is the tick box.

## Who really wins

The Tournament teams card starts with the ten Pokémon whose teams did best and worst in the regulation, from the same ratings the finder uses. Usage says what's popular; this says what wins. Each has its worth in points per match, the share of matches its teams won, and how many teams that rests on. It says that good players' favourites look a little better than they are.

## Game log, worst-case reply, Test my team

- **Game log.** Opponent notes entries hold `games: [{at, source, vs, result, theirLead, theirBrought, myLead, myBrought, theirSets}]` (last 30). `theirSets` is what each of their Pokémon showed (moves, item, ability), from the replay's last turn or the board's known fields. The notes list it merged across games ("Seen:", up to four moves, the latest item and ability). On closed sheets it goes to `/api/likely-sets` as `known` for that team, so game 2 of a set starts from what game 1 showed; item hints typed into the closed-sheet form still win over it. The board keeps `leads` from turn 1 (set by "Start with this", replay import, or changing positions on turn 1), because by the end of a game the actives aren't the leads. "Brought" on the board is what the opponent showed: on the field, fainted, or damaged. A replay gives both exactly. Team preview shows their most common lead that's on this team. The quick-games preview goes further and counts the games in their likely picks (below); without it, "Start with this" uses that common lead.
- **Learning from earlier games** (`src/engine/opp-history.ts`, `learnPicks()`; `body.seen` of `/api/quick-preview`). The chance of each of their 90 plans is the model of what people bring, plus a share for each logged game: half to that exact pick, the rest to plans with the same four or the same lead. The model counts as 1. A game of the same set they won counts 1.5, one they lost 0.32, any other game against this team 0.12 ([measurements](BENCHMARKS.md#what-earlier-games-say)).
  - Adding shares, not multiplying odds: a plan the model thinks unlikely still gets its due once it was seen, and it predicted better.
  - "Same set" means played in the last three hours. The log can't say who plays a team, and the same six twice in three hours is almost always the same person. Replays carry their own time, so an old one imported today counts as old.
  - The result decides how much a game says, so log it ("I won" / "I lost").
  - **Next game** (`afterLog()`, `setScore()`). Logging a game offers the next preview, with the score worked out from the logged games of this sitting: a set ends at two wins, and the next game starts a new one. Pressing it on an old replay counts from when that game was played, so reviewing a set later works too.
    - Your last pick (`body.last`) plays every round of the quick games, so its win chance is as well measured as the best one's. It's shown even when it isn't among the six best.
    - The app doesn't say "keep it" or "change it". In 376 later games of real sets, winners who kept their lead won 47% of the next game and those who changed it 50%; after a loss, 56% and 51%. All of that is within the noise.
    - One game on the board is one entry in the log: a second press corrects its result.
  - The model's odds are also flattened (to the power 0.6), with or without earlier games: it was too sure of itself.
- **Worst-case reply.** `RankedAction.worstReply` is the opponent column behind `worst`, from the one-turn table or, for plays scored two turns deep, the lookahead's. The TS card names it when it costs the top play 3+ points (`.risk`), and the Worst case cells show it on hover.
- **Test my team** (`testTeam()`, `POST /api/jobs/test-team`). It reuses `findTeams()` with `opts.mine`. Your exact sets join the pool after the metagame is drawn, so they're never in it. The team plays every metagame team (not just the first `simMeta`) with twice the games per matchup. Threats come from the pool's one-on-one table (damage and speed). For each metagame Pokémon: which of your six lose to it (m < −0.3) and which beat it (m > 0.3). They're ranked by (losers − answers) × √(share of metagame teams), and only shown when it beats more of yours than it loses to.
- **Swaps.** Newcomers are drawn by usage and how often they're seen with the other five, across all six places. A short race picks three (different newcomers), which then play new games against the same metagame: your sets plus the newcomer's best measured set that doesn't hold an item of yours. With tournament records, swaps are ranked by the change in the expected win rate. Only swaps that did better are listed, with how far luck could move the change in the simulated games. The fast score used to choose them, with the same problem as in the finder. A team over the finder's own limits (three Mega Stones, say) can still be tested; its swaps just add no more.
- **Set tweaks.** Every other set, item or attack people run on your Pokémon plays a short race, on top of what it was worth in other teams (`tuned-sets.ts`). Up to three, two per Pokémon at most, then play new games with the same luck as your team. Your nature, stat points and ability stay. The damage-and-speed table used to choose them, and it couldn't value status moves, so those were never tried. It still does for formats without quick games: the three most common other items, and each attack swapped for one of the five most common it doesn't run, scored by a `tweak:` pool entry's matchup row.
- **Same luck for every version.** When testing, game g against metagame team o uses the same seed (for the preview pick and the battle) for your team, each swap and each tweak, and a version's change is the mean paired difference over those games only. A version that changes one attack plays out the same as yours until that attack matters, so its difference is mostly the change, not the dice. Before, a swap's delta compared win rates over different games.
- **Beat their team** (`findTeams(…, {target})`). The opponent's exact sets join the pool as `target:` entries, which no found team may use. The search is the same, but every test game is against it: one game per metagame team becomes that many games against this one.
- **Species Clause by Pokédex number.** `legalTeam()` also compares dex numbers, so Basculegion and Basculegion-F (different base names in the pool) can't share a team. Before this, an event team's Basculegion-F could join a team that already had Basculegion.

## Analysis board (play a turn)

- **What it does.** `src/engine/play.ts`. `turnOptions()` lists both sides' legal plays (the search's `jointActions` + `describeAction` on world 0). `playTurn()` builds the same battle as the search (world 0: on closed sheets their likeliest sets, with what they've revealed), makes both choices, and reads the battle back onto a copy of the board. That covers HP, status, boosts, slots, Mega / Tera, items used up, choice lock, the board's effects (Encore, Substitute, Perish Song, Taunt, Disable, Yawn, Leech Seed, Salt Cure, Throat Chop, recharge, charging), weather / terrain (ids, as the selects use them), Trick Room, Gravity and screens, with turns left as Showdown counts them. On closed sheets it also records the moves, items and abilities their Pokémon showed.
- **Switch decisions are the user's.** U-turn, Parting Shot or Eject Button mid-turn, and KO replacements at the end, stop the turn with the options for whoever must pick (`pending`, with `endOfTurn`). The page asks, then plays the same turn again with the same seed and one more entry in `switches`. The switches then happen inside that battle, so Intimidate and other switch-in effects trigger in order, as in a game. The first version rebuilt the board with the replacement already in, and lost its Intimidate.
- **Revival Blessing is a switch request that isn't one.** Showdown asks its user for a "switch" to a *fainted* teammate, on the bench or beside it, even with nobody left standing on the bench. `forcedSwitchChoices()` reads the slot condition (`isReviving`) and offers the fallen instead of the bench. The heuristic player judges each at the half HP it will have, the page asks "You bring back", and `choose.ts` answers the same request in real games (the request marks the user `reviving`). The move works once a game, so the board remembers it (`revivalUsed`, a box on the Pokémon that has the move): set by a played turn, a replay or Watch, and given to the engine as 0 PP. Before, the app offered to switch in a healthy Pokémon, which Showdown refuses, so its lookahead broke on these turns. The heuristic now also ranks the move highly when someone is down; it sat at the bottom, so the search could drop it unseen.
- **Reading slots.** Showdown clears `isActive` when a Pokémon faints, so the slot comes from `side.active.indexOf(p)`. Otherwise KO'd slots read as empty and nothing asks for a replacement.
- **Luck.** "Play this turn" uses seed 1, so the same plays give the same turn. "Same plays, other luck" undoes and replays with the next seed.
- **Practice mode.** "Engine picks (hidden until played)" draws their reply at random from a model of their play. That's the Rust build's model of how people play (op `policy`, merged onto our labels like the Best move card) when it's there; otherwise Stockvish's fast search and its mix of replies. Drawing from the distribution rather than taking the top play keeps the opponent human-like and not predictable. The pick holds through the turn's switch stages and "other luck" rerolls; the next turn draws again. Their switch-ins are the heuristic player's (`policyChoice()`: the least threatened, most threatening replacement), returned as `pending.suggested` and also preselected for both sides in normal mode.
- **Grade my play (coach).** With the box ticked, the page ranks the board before the turn (`rankBoard()`, the same as puzzles: Rust `best` with top 60, or the TS job) while the turn plays. The play you made is then graded against it with the game review's own rules (`POST /api/grade`). Plays outside the ranking aren't graded, and the result says which play the engine wanted. A running accuracy (the review's credit per grade) covers the game since the board started; Back takes that turn's grade off too.
- **History.** Each played turn pushes the previous board (JSON) onto `S.boardHistory`; Back pops it. A new board from preview, a replay or a shared link clears the history.
- **Defaults.** When Best move has run on this exact board (`S.lastPlays.key` is the engine board's JSON), the selects start on the engine's pick and its likeliest reply: Stockvish's top opponent play, or the Rust card's human-play model.

## Puzzles, speed tiers, team comparison

- **Game plan.** Built in the page from what team preview already computed (either engine): the recommended pick, plan B (the next pick in the mix with a different lead, when the mix has one), their likeliest leads (plus the ones from your game log), and `/api/speed-tiers` for your bring and their six. Per Pokémon of theirs: your two best answers from the one-on-one table (m > 0.3, with the move and expected damage), its hits of 50%+ on what you bring, and which of yours it outspeeds or ties. Rows are ordered by danger (big hits minus answers). It costs no extra search, so it's instant after preview. Printing hides everything else with a `print-plan` body class and prints black on white; "Copy as text" uses the rendered text, for a notes app or a team sheet.

- **Puzzles.** A random top-rated replay (`/api/replays`, then `/api/import-replay`), from the winner's side, on a turn where every active Pokémon's choice is in the log. The engine picked in the top bar ranks the board (`rankBoard()`: Rust `best` with top 60, or the TS job). The options are the engine's pick, the real play, and then the strongest plays among the top 15 that differ most from those already chosen. Otherwise most options are one Pokémon's moves with the partner's fixed. A random game's replay view stays closed so the spoiler isn't on screen. Scores are kept in localStorage (`vgc.puzzles`).
- **Daily puzzle.** The game and turn come from a seeded random stream on the UTC date + regulation. It picks among the top-rated list's games uploaded before today (sorted by id), so new games during the day don't move the pick. The options' order uses the same stream, but the options themselves come from the engine's ranking, which isn't deterministic, so two people can see slightly different choices for the same turn. One answer a day counts toward the score; `vgc.dailyPuzzles` keeps `{date: {points, replay, turn}}` for the streak (consecutive UTC days, ending today or yesterday).
- **Speed tiers** (`src/engine/speed.ts`, `POST /api/speed-tiers`). Speeds come from `calcBattle()`, which Mega Evolves stone holders, so the stat is the Mega's. A second pass without the stone gives the Speed before Mega Evolving. Choice Scarf is applied by hand (the out-of-battle stat doesn't). Lists shorter than four are padded with copies, because team preview needs a few Pokémon per side. Tailwind and Trick Room are views on the page, not recalculations.
- **Team comparison.** Both teams go through `testTeam()`. The metagame is drawn before the tested team joins the pool, from the same seed, so both play identical teams and the matchups line up by species.
