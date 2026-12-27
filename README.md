# Stockvish

<img src="app/web/img/icon-512.png" width="96" align="right" alt="Stockvish icon">

An engine for Pokémon VGC (doubles), in the spirit of Stockfish: it finds teams, picks your bring-4 and lead, recommends
the best move on any board, and reviews games turn by turn.

Stockvish is the engine. Each model of it has its own name and version numbers:

| Model | What it is |
|---|---|
| **Stockvish Dragonite v1.x** | The current engine. It plays on the ladder ([record](ladder/RESULTS.md)) and runs in the app. |
| **Stockvish Tyranitar vX.Y** | The rebuild, a second engine written from scratch ([`tyranitar/`](tyranitar)). It plays battles with its own search, on the ladder since December 23 as v1.2, and tunes a team's EV (stat point) spreads by playing simulated games against the teams expected this week. |
| **Stockvish Salamence vX.Y** | A third engine ([`salamence/`](salamence)), with its own network, search and team preview, trained by playing itself. On the ladder as v1.0 from December 24. |
| **Stockvish Metagross vX.Y** | The newest engine, written from scratch on `engine/`'s simulator, with its own network, search and team preview. On the ladder as v0.1 from December 25. It is still on [its own branch](https://github.com/hanktwichell/stockvish/tree/claude/project-thread-2b542r/metagross). |
| **Stockvish Ditto vX.Y** | A player for Showdown's Random Doubles only ([`ditto/`](ditto)). |

Nine projects live here, one folder each. Each one keeps its own README, docs, build and tests: `cd` into its folder
before you run anything.

| Folder | Project | What it does | Language |
|---|---|---|---|
| [`engine/`](engine) | **Stockvish Engine** | Fast doubles simulator (differential-tested against Showdown), simultaneous-move search, value network, human-habits model, team building, game review in the browser (WebAssembly). Champions Reg M-D. | Rust, Python and Node tools |
| [`app/`](app) | **Stockvish App** | The app people use: Team Finder, team preview advisor, Battle Assistant with replay import, damage & speed panel, game and player review. Every VGC regulation from 2024 on. | TypeScript (Node server + web UI) |
| [`teambuilder/`](teambuilder) | **Stockvish Teams** | Champions damage calculator and spread optimizer, team validator, tournament simulations against real event lists, holdout tests, team ratings and meta forecast. | JavaScript (no dependencies) |
| [`tyranitar/`](tyranitar) | **Stockvish Tyranitar** | A battle player with its own simulator, search and networks, and EV (stat point) spread tuning by simulated doubles games against the expected metagame. In held-out tests its spreads won about 1 more game in 100. That gain comes from tuning itself: following the current metagame was not shown to add to it. | Rust and Python tools |
| [`salamence/`](salamence) | **Stockvish Salamence** | A battle player with its own network, search, team preview and training; the simulator and the harness are `engine/`'s. | Rust and Python |
| [`versus/`](versus) | **Stockvish Versus** | Internal matches between our engines and their versions (Dragonite v1.5 against Tyranitar v1.1, Dragonite v1.5 against v1.4, and Dragonite v1.4 against Tyranitar v1.0) for every pairing of our teams, and the pages that play the games back. | Rust and Python |
| [`ditto/`](ditto) | **Stockvish Ditto** | A player for Random Doubles Battle, where the teams are dealt and the opponent's are unknown. It uses `engine/`'s simulator. | Rust and Python |
| [`fairplay/`](fairplay) | **Stockvish Fair Play** | For people who run tournaments, Showdown servers or battle apps: checks battles for play that looks like an engine's, with a private page for reviewers. A flag is a reason to look, never proof. | JavaScript |
| [`desktop/`](desktop) | **Stockvish for desktop** | The app for macOS, Windows and Linux, with the engine running natively and your teams, notes and replays as files. | Rust and JavaScript |

How they fit together, who owns what and how changes reach `main`: [`docs/WORKING_TOGETHER.md`](docs/WORKING_TOGETHER.md).
Where each project stands and how to continue one: [`docs/HANDOFF.md`](docs/HANDOFF.md).

## Quick start

```bash
# the app (Node 22.18+): http://localhost:3000
cd app && npm install && npm start
```

```bash
# the engine (Rust): protocol in engine/docs/ENGINE.md
cd engine && cargo build --release && ./target/release/engine
```

```bash
# team building and ratings (Node 20+)
cd teambuilder && npm test && npm run validate
```

## Website

GitHub Pages serves this repository from `main` as it is: [`index.html`](index.html) is the overview, `/teams/` opens the
team ratings (`teambuilder/site/index.html`), `/app/` is the full app running in the browser (`app/site/`, built by
`npm run build:web` in `app/` and committed), `/review/` is the engine's game review in the browser, built from
`engine/web/` by `scripts/build-review.sh` and committed, and `/ladder/` lists the engines' Showdown ladder games: best of one there, best of three at `/ladder/bo3/`, random doubles at `/ladder/random/`, random singles at `/ladder/random-singles/`.

## History

The three projects were built on separate branches and merged here with their full history:
`engine/` from `claude/cool-planck-6y2thk` (which includes `claude/agent2-showdown-harness`), `app/` from
`claude/nice-fermi-jbh448`, `teambuilder/` from `claude/bold-rubin-02so0h`. `git log --follow` works across the move.

## Licence

[GNU AGPL, version 3](LICENSE). Anyone may use, change and share Stockvish. If you change it and let others use your version, over a network
too, give them its source. One file is different: Fair Play's Showdown plugin, [`fairplay/showdown/stockvish-fairplay.ts`](fairplay/showdown/stockvish-fairplay.ts), is MIT. Work by others, such as Pokémon Showdown's data and the fonts, keeps its own licence: [THIRD-PARTY.md](THIRD-PARTY.md).
