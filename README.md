# Stockvish

<img src="app/web/img/icon-512.png" width="96" align="right" alt="Stockvish icon">

An engine for Pokémon VGC (doubles), in the spirit of Stockfish: it finds teams, picks your bring-4 and lead, recommends
the best move on any board, and reviews games turn by turn.

Three projects live here, one folder each. Each one keeps its own README, docs, build and tests: `cd` into its folder
before you run anything.

| Folder | Project | What it does | Language |
|---|---|---|---|
| [`engine/`](engine) | **Stockvish Engine** | Fast doubles simulator (differential-tested against Showdown), simultaneous-move search, value network, human-habits model, team building, game review in the browser (WebAssembly). Champions Reg M-D. | Rust, Python and Node tools |
| [`app/`](app) | **Stockvish App** | The app people use: Team Finder, team preview advisor, Battle Assistant with replay import, damage & speed panel, game and player review. Every VGC regulation from 2024 on. | TypeScript (Node server + web UI) |
| [`teambuilder/`](teambuilder) | **Stockvish Teams** | Champions damage calculator and spread optimizer, team validator, tournament simulations against real event lists, holdout tests, team ratings and meta forecast. | JavaScript (no dependencies) |

How the three fit together, who owns what and how changes reach `main`: [`docs/WORKING_TOGETHER.md`](docs/WORKING_TOGETHER.md).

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

The project site is published with GitHub Pages from `site/` by `.github/workflows/pages.yml`: an overview, the team
ratings from `teambuilder/` and the engine's in-browser game review from `engine/web/`.

## History

The three projects were built on separate branches and merged here with their full history:
`engine/` from `claude/cool-planck-6y2thk` (which includes `claude/agent2-showdown-harness`), `app/` from
`claude/nice-fermi-jbh448`, `teambuilder/` from `claude/bold-rubin-02so0h`. `git log --follow` works across the move.
