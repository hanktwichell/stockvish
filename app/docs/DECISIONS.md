# App: decisions

Only what [DESIGN.md](DESIGN.md), [BENCHMARKS.md](BENCHMARKS.md), [META.md](META.md), [ROADMAP.md](ROADMAP.md) and [README.md](../README.md) don't explain.
(Dragonite as the default engine, no player names in replay searches, what reviews do with learned stat points and what stays on the device in Watch are in
DESIGN.md.) Add new entries at the end; never rewrite one.

## 2026-12-24: replay data is fetched by format and time only
- **What:** collecting replays in bulk (the Fair Play study too) searches by format and time, never by player name; no player names go to outside services. The raw data stays out of the repository.
- **Why:** a search by name tells the service whom you're looking at (DESIGN.md, "Replay import"); the raw replays hold players' names and this repository is public.
- **Who:** session.

## 2026-12-24: RK9 is not scraped
- **What:** tournament data comes from the sources in META.md, not from RK9.
- **Why:** reason not given.
- **Who:** not recorded. (The date is that of the data scripts.)

## 2026-12-27: Play, a tab to play against engines and bots
- **What:** every engine version and bots with personalities (like chess.com's), on one difficulty scale.
- **Who:** owner.

## 2026-12-27: each Play engine is built from its own commit
- **What:** every version is its own program, harness, networks and settings from its commit in git, compiled to WebAssembly (`scripts/build-versions.ts`). A version that can't be built is left out, never faked. Budget 60 MB for all, hard limit 100 MB.
- **Why:** an engine you play against never has to be guessed at or imitated. Reason for the two size limits not given.
- **Rejected:** standing in for a version that can't be built.
- **Who:** session.

## 2026-12-27: a Play game is its record
- **What:** seed, teams and every choice are stored, and the battle is replayed from them (`src/play/types.ts`, `game.ts`).
- **Why:** reload and take-back cost nothing.
- **Who:** session.

## 2026-12-27: bots don't cheat
- **What:** a bot decides before the player's choice and never sees hidden information; it reads the game from its own side's log (`src/play/think.ts`).
- **Why:** reason not given.
- **Who:** session.

## 2026-12-27: what a Play rating is
- **What:** personality bots get measured ratings (`scripts/rate-bots.ts`); engine versions show their published Elo, marked as an estimate, and hold the scale.
- **Why:** the published Elo comes from the ladder and matches; in the browser an engine runs on one thread and looks at fewer positions, so it is only an estimate there.
- **Who:** session.

## 2026-12-27: Play engines are downloaded only when picked
- **What:** `web/engines` is never precached by the service worker; an engine is fetched when someone chooses that opponent.
- **Why:** the builds are large (21 MB for the 19 so far) and most visitors want one or none.
- **Who:** session.

## 2026-12-27: Play supports Reg M-D first
- **Why:** it is the regulation the engines are built for.
- **Who:** session.

## 2026-12-27: the team guide's writer and teams are copied into the app
- **What:** the guide writer and the 16 common teams from `teambuilder` are copied into `src/data/guide` by `npm run guide` (`build:web` runs it first).
- **Why:** the desktop app doesn't stage `teambuilder/src`.
- **Who:** session.

## 2026-12-27: "usually leads" and "specialist" wait for six matchups
- **What:** the team guide uses that wording only after six matchups.
- **Why:** reason not given.
- **Who:** session.

## 2026-12-27: the guide finds leads on request
- **What:** leads are found when asked for, not automatically.
- **Why:** reason not given.
- **Who:** session.

## 2026-12-27: the guide's damage counts only the two Pokémon that meet
- **Why:** reason not given.
- **Who:** session.

## 2026-12-27: stop improving the app after the current releases
- **What:** once the current tasks are released, only fixes, no new features, unless the owner asks.
- **Why:** reason not given.
- **Who:** owner.

## 2026-12-27: Play's characters are Gen 4 Pokémon trainers with official sprites
- **What:** the bots are Gen 4 trainers with Showdown's trainer sprites; engines show Platinum sprites from PokeAPI; both loaded by address. Two names changed: Artist Pascal (id `priya`) and Scientist Ilya (id `ilse`); ids are kept.
- **Why:** reason not given.
- **Rejected:** our own generated avatars (deleted, with `scripts/art/bots.py` that drew them).
- **Who:** owner (the characters and sprites). The reason for the two name changes was not given.

## 2026-12-27: Metagross 0.3 has no Play build
- **What:** Play offers Metagross 0.1 and 0.2 only.
- **Why:** 0.3 is listed as 0.2 plus an opponent memory, which the app doesn't use.
- **Who:** session.
