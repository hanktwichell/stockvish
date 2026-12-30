# Stockvish Fair Play

For people who run Pokémon VGC tournaments, Showdown servers or battle apps. It checks battles for play that looks more
like an engine's than a strong person's, and gives your reviewers a private page to look at the accounts that stand out.

**It never says that somebody cheated.** A high score is a reason for a person to look. Most flags are on honest
players when few people cheat, and it can't see help on a few turns. Read [what it can and can't do](#what-it-can-and-cant-do) first.

It runs on your own computer or server. Battles, names and results stay there.

## Try the demo

You need [Node](https://nodejs.org) 22.18 or newer (the "LTS" download) and [Git](https://git-scm.com). Then:

```bash
git clone --depth 1 https://github.com/hanktwichell/stockvish.git
cd stockvish/fairplay
npm run demo
```

The first start installs the detector, about two minutes. Then open the link it shows. Every player in the demo is made up.

## Set it up

| You run | Read |
|---|---|
| A tournament with replay links | [docs/SETUP.md](docs/SETUP.md), about 5 minutes |
| A Showdown server | [docs/SETUP.md](docs/SETUP.md), then [docs/SHOWDOWN.md](docs/SHOWDOWN.md): one file and one line |
| Another app or site | [docs/SETUP.md](docs/SETUP.md), then [docs/API.md](docs/API.md) |

Then, for whoever reviews: [docs/REVIEWING.md](docs/REVIEWING.md).

## What it can and can't do

- **It was measured only on Champions Reg M-C and M-D with open team sheets.** Everything else is listed as "not checked", which says nothing about the players.
- **Somebody who plays Stockvish's own move every turn** is noticed about 3 times in 4 after one match, and nearly always after three. That is simulated, and the best case.
- **Less than that is harder to see.** Help on only the hardest quarter of the turns: 27% after three matches, 78% after twelve. Stopping only the worst blunders rarely shows at all, and most bots go unnoticed.
- **It flags honest people.** 6 of 249 strong players passed the line over all their games. If 1 player in 100 copies every move, only about 3 flags in 10 are right after two or three matches. The dashboard always says how many honest players to expect among your flags.
- **It was measured on strong players.** How often it's wrong for beginners isn't known.

The method and all numbers: [app/docs/BENCHMARKS.md](../app/docs/BENCHMARKS.md#fair-play).

## For developers

`npm test` (or `npm test -- --quick` without the real engine), `npm run typecheck` (needs `npm ci` in `app/`). How it's built and why: [docs/DESIGN.md](docs/DESIGN.md). What was tried: [docs/TESTING.md](docs/TESTING.md). Next: [docs/ROADMAP.md](docs/ROADMAP.md).

## Licence

[GNU AGPL, version 3](../LICENSE). Anyone may use, change and share it. If you change it and let others use your version, over a network too, give
them its source: point the "Source code" link in `web/index.html` to yours.

One file is different: the Showdown plugin, `showdown/stockvish-fairplay.ts`, is under the MIT licence. It becomes part of somebody else's server, and
using it shouldn't change what they may do with that server.

The fonts and the packages it uses keep their own licences.
