# Integrator (ladder and website): state

Updated: 2026-12-27 22:45 UTC
Branch: `main` (also pushed to `claude/gifted-goldberg-pftqj9`) · Folders: `ladder/`, `scripts/`, `docs/`, `review/`, `teams/`, `README.md`, `index.html`, `.github/` · Session: the integrator

## In short
This session tests each project's branch, merges it into `main` (which is served as the website), and keeps every bot playing on Pokémon Showdown day and night. Six bot accounts are playing.
The App's Play tab and Tyranitar v1.12 went live at about 14:30 UTC. Dragonite v1.12 passed its tests and plays right after The Martyrs' round. The "combined bot" passed its test narrowly but lost to the new Tyranitar v1.12 in a test that favours v1.12; it is repeated on newer games in a day or two.

## Versions in play
"Normal" is the Reg M-D best-of-one ladder; "Bo3" is Reg M-D best of three (one match at a time). Counts are from about 13:20 UTC; live ones are on the [ladder page](https://hanktwichell.github.io/stockvish/ladder/) and in `ladder/games.json`.

| Account | Normal ladder | Bo3 |
|---|---|---|
| StockvishDragonite | Dragonite v1.14.1 (`669ed34fa`), round 2, Team S with Dragonite spreads (`d-00`), cautious, since 10:26 UTC Dec 30, 250 games; then `x-garchompz-floette`, `x-team-a-fake-out` | v1.14.1, greedy, new Team S since 02:47 UTC Dec 29 (`setup/switch/d1141-bo3-*`). Before: v1.13 43-14, v1.9 103-47 matches with it |
| StockvishTyranitar | **Tyranitar v1.13** (`b259b8a74`) since 02:19 UTC Dec 30, round 2, Mega Floette + Mega Garchomp-Z with its own spreads, 250 games since 21:32 UTC. Round 1 (Team S, `t-00.txt`): 148-102. Before: v1.12 (`fb5280ef8`) | v1.13, Team S with Tyranitar's spreads, `TYR_LADDER=open`, since 02:18 UTC Dec 30 |
| StockvishSalamence | **v1.4 (`a2f16218e`) and v1.6 (`8b0896f8a`) side by side**, Team S Snow, 250 games each, since 01:34 UTC Dec 30 (see below). Waiting meanwhile: v1.6's round 2, Team A Fake Out (since 22:58 UTC Dec 29). Before: v1.6 with Team S Snow (170-80); v1.4 (`a2f16218e`) | v1.6, Mega Tyranitar Sand (`setup/teamfiles/team-10.txt`), new memory of its own, since 07:46 UTC Dec 29. Before: v1.2 (`975289046`), 583-417 matches |
| StockvishMetagross | **Metagross v0.4** (`ef59aac25`) since 16:55 UTC Dec 30, round 1, Team S Snow, 250 games; then Team A, `x-forge-floette-kingambit`, `x-garchompz-floette`, team-10, team-03; goes on with v0.3's memory file. Before: v0.3 (`54f7c92e6`) | v0.2 (`7c52c5f27`), Team S (v0.4 was not tested on open sheets) |
| StockvishDitto | Random doubles: Ditto v1.2 (`9587e468a`) | Random battle singles: Ditto singles v1.5 (`37f5c79c8`) since 03:11 UTC Dec 30, v1.4 (`e76db8861`) from 06:19 UTC Dec 29, v1.3 (`476681597`) from 09:38 UTC Dec 28, v1.2 (`1149bb506`) from 00:33 UTC Dec 28, v1.1 (`df56bfe21`) from 09:27 UTC Dec 27, v1.0 (`0a6b672f`) before; no limit |
| Stockvishy | Since 19:16 UTC Dec 29 (the owner: "yes, start stockvishy with those three teams"): Dragonite v1.14.1, cautious, with d-09 (Mega Salamence + Kingambit + Arcanine-Hisui, Dragonite spreads), team-01 (Team A) and x-match-basculegion, 250 games each, dealt together (arms `vishy1`-`vishy3`, `vishy.sh`, `vishy.json`; `side` in `versions.json`), reading the shared memory. When all 750 are played it stops; what follows is a question for the owner. | none |
| Stockvish Bot | Dragonite v1.15 (`30ceec1c2`), round 2, Team S with Dragonite spreads (`d-00`), cautious, 250 games since 20:27 UTC Dec 30 (`ace.sh stockvishbot`, CONC=3); then `x-garchompz-floette`, `x-team-a-fake-out`, team-01. Round 1 (new Team S): 176-74 | none |
| Stockvish 1.0 | Idle until it has Showdown's bot rank | none |

Exact settings of each: `scripts/ladder/setup/` (refreshed at every results save).

## Running now
All on this session's machine. Raw games are only there; results are pushed at every save (about every 10 minutes).

- **Ladder rounds**, 250 games each, one team and play style at a time (`ace.sh`). The order is in `scripts/ladder/setup/ace-queue.json`. They are cut off safely: counts come from the game files.
  - Dragonite: v1.12 (`c4dcef458`) with Team S + Basculegion + Regidrago, cautious, 250 games since 18:47 UTC; then **v1.13** (`c3614310b`) with the same team, 250 games (owner's yes, Dec 27, 20:13 UTC; `setup/switch/d113-setup.js`, Salamence v1.4 chooses the moves through `setup/engines/salamence-v1.4-mover.sh`); then v1.9 goes on with Team S and Dragonite's spreads. `ace-next.js` makes the changes between rounds. v1.9 finished The Martyrs at 130-120, against 159-91 with the new Team S. At the end, split v1.12's round into games with and without the opening book, and against the f14 team (Basculegion, Delphox, Kingambit, Salamence, Sneasler, Sylveon).
  - Tyranitar v1.12: this team against v1.11's 80-65 and v1.10's 100-69 with it, then Team S against v1.9's 175-75.
  - Salamence: whichever of v1.3 and v1.4 did better goes on with Team A Fake Out; v1.4 if it is close.
  - Metagross v0.3: Team S against v0.2's 147-103.
  - How to compare: `scripts/ladder/perfrel.py` (each round against Dragonite v1.5 in the same hours), because the shown ratings of the whole pool drift. A 250-game round has a 95% range of about ± 50 Elo by itself and ± 75 as a difference.
  - Leave out of comparisons the games cut by the machine's restart at 04:19 UTC on Dec 27: 2734949764, 2734950506, 2734950353; Bo3 2734949555, 2734950000, 2734949509, 2734949968, 2734950173.
- **Ditto singles**: Its folder uses the ladder client (`engine/harness`) of `f23a0d0a3`, not the one on Ditto's branch: that one is older and doesn't start the battle timer without a team preview.
- **Combined-bot test**, second part: would a bot that pools the moves of Dragonite, Tyranitar, Salamence and Metagross play better than the best one alone?
  - First part (2,000 positions from recent ladder games, 1,459 of them could be judged; 500 ms an engine): the average of the engines' move probabilities did better than every single engine, but over the best one, Tyranitar v1.11, only by 0.38 ± 0.46 points of win chance a turn. That is not above zero for certain. Over Salamence with four times the time: 0.81 ± 0.60. The majority vote was 0.24 ± 0.47 behind the average.
  - Second part (3,867 new positions, 2,856 judged): the average beat Tyranitar v1.11 by 0.45 ± 0.31 and Tyranitar v1.11 with four times the time by 0.46 ± 0.36, so it met the rule set beforehand.
  - Third part, the same positions with Tyranitar v1.12: the average lost to v1.12 alone by 0.62 ± 0.31, so it isn't recommended. But v1.12 had learned from ladder games of those days, which favours it.
  - Next: once about 700 normal-ladder games have been played after v1.12 was frozen (Dec 27; `fb5280ef8`), repeat with those only (`council/ask2.js`, `ask3.js`, `rows3.js`, `part3.sh`). Same rule: the average must beat v1.12 alone.
  - The input positions and the answers are only on this machine; if they are lost, start again from the ladder games.
- **Matches between engines** are the Versus project's; see `versus/docs/STATE.md`.
- **Site refresher**: another session that updates the site's figures and pushes to `main` too. That is why `sync-main.sh` runs every minute here.

- **Salamence v1.5 doesn't go on the ladder** (its session's decision, Dec 27, 22:44 UTC). The owner's yes was for the version with the wide preview network, which this machine can't run in time (no AMX: 0 to 17 preview searches against v1.4's 45 to 55). Without that network it won 51.1 ± 1.5% of 3,600 simulator games against v1.4, short of its rule (clear of 50%). v1.4 finishes its 250 games with Team S Snow, then goes on with Team A Fake Out. A preview this machine can afford is being worked on for the next version; try every new Salamence here for preview searches before a switch.
- **Results, 22:30 UTC:** Salamence v1.3 finished at 155-95 with Team S Snow, Metagross v0.3 at 141-109 (`ladder_fit.py`: +122 ± 74 over v0.2). Dragonite v1.12 stood at 45-39: 19-29 against the f14 team, 26-10 against the rest; no technical fault found.

- **Finished by 04:43 UTC Dec 28:** Salamence v1.4, Team S Snow 158-92 (`ladder_fit.py`: +18 ± 66 over v1.3). Tyranitar v1.12, Team A-Volcarona 130-120 (−17 ± 75 against v1.11).
  Dragonite v1.12, new Team S 144-106: −102 ± 79 against v1.9 with the same team (159-91). It went 58-74 against the f14 six and 86-32 against the rest; v1.9 41-35 and 118-56. The opening book chose every recorded f14 preview, so this doesn't show whether the book is the cause; its session is asked to test that.
- **Finished 06:26 UTC Dec 28:** Metagross v0.3, Team A Fake Out 130-120: −17 ± 80 against v0.2 (134-116). Next, by itself: Mega Raichu-Y + Mega Staraptor.
- **Finished 09:33 UTC Dec 28:** Tyranitar v1.12, Team S with its spreads 158-92: −76 ± 96 against v1.9 (175-75). Next, by itself: Team A (run5 built-02).
- **Ditto singles 1.3** (`476681597`) merged; on the ladder since 09:38 UTC Dec 28 (`setup/switch/singles13-switch.sh`). 1.3 searches about a quarter of 1.2's lines on this machine (0.18 in its match, so the match allows for it). Performance on the ladder: 1.0 2120 ± 48, 1.1 2287 ± 30, 1.2 2232 ± 42 (182-118, final). Next figures to its session at 200 games of 1.3, then every 500.
- **Finished 11:50 UTC Dec 28:** Salamence v1.4, Team A Fake Out 145-105: +37 ± 67 against Metagross v0.3 with it, −182 ± 88 against its own Team S Snow round (158-92). Next, by itself: Mega Raichu-Y + Mega Staraptor.
- **Finished 17:52 UTC Dec 28:** Metagross v0.3, Mega Raichu-Y + Mega Staraptor 136-114: −240 ± 92 against its own Team S round (141-109), −59 ± 70 against its Team A Fake Out round (130-120). Posted on pull request 3.
- **Finished 01:50 UTC Dec 29:** Tyranitar v1.12, Team A (run5 built-02) 155-95: −114 ± 96 against v1.10 with it (152-99), −105 ± 72 against its own Team S round (158-92). Sent to its session. Next: Mega Floette Goodstuff (Kingambit), Tyranitar spreads (`t-forge-floette-kingambit.txt`), round 4 since 01:54 UTC.
- **Salamence v1.6 (`8b0896f8a`) is ready but waits for the owner's yes**, which its session is asking for. Timed on the ladder machine at 13:20 UTC Dec 28 (`pv=7200`, 6 recorded previews, 8 runs each): the wide preview network was used in 47 of 48, median 39 searches (12-63), at most 7.4 s. Still to do here before a switch: its tests and practice games. It would start on Team S Snow.
- **Salamence v1.7 is in development.** Its commit `240eefb29` (wide network everywhere, 8-bit weights) was only timed here: median 32 preview searches (25-41) at `pv=7200`, longest 7.34 s. Not for the ladder.
- **Ditto singles 1.3 at 242 games** (17:06 UTC Dec 28): 126-116, performance 2293 ± 49, peak 2514 (our highest in singles). Level with 1.1 (2287 ± 30). It lost 27 of games 201-240; no technical fault found. Next figures to its session at 500 games.
- Tyranitar's new team (N2) failed its check (+0.9 ± 3.3 over Team S, 1,600 games), as did its first v1.13 candidate; nothing to schedule. Its next engine version keeps the number v1.13 and the approval.
- Dragonite v1.13.1 (one opening-book page) was withdrawn by its session on Dec 28: v1.13 plays its rounds unchanged.
- **Dragonite v1.14.1 (`669ed34fa`, merged at `12320b50c`) plays 250 normal-ladder games with the new Team S after v1.13's round** (the owner, Dec 28, 23:58 UTC: "yes, play v1.14.1 after v1.13 with the shared memory"); the queue makes the change by itself. It then goes on with v1.9's remaining teams (d-00 first); v1.9 doesn't come back. It won 564-436 against v1.13 without AMX, previews capped at 35 searches. Here (Dec 28): tests pass; practice 8-0 without a fault, previews 29-69 searches (median 41.5). Its mover is Salamence v1.6 + `engine/patches/salamence_v16_look.patch`, built in `$S/mover-1.6look` (the folder has to stay). Set up with `$S/d1141-setup.js` on Dec 28, 23:59 UTC; it reads the live shared memory, as v1.13 does. When it starts, tell its session, with the searches per preview of the first games. Not for best of three. Two-dot version numbers needed a fix in `record.js`, `record-bo3.js` and `combo-count.js` (done), and `v114.1.json` links to `v1141.json` for `ace-next.js`.
- **Salamence v1.6 (`8b0896f8a`) takes v1.4's place after v1.4's round** (the owner, Dec 29, 00:03 UTC: "yes, replace v1.4 with v1.6 on the ladder"), first with Team S Snow. Queued on Dec 29 (`$S/sal16-setup.js`); merged on main. Checked here: crate tests pass; 18 previews at pv=7200 all `judge both`, 30-65 searches, at most 7.3 s; practice 10-0 without a fault. When it starts, tell its session; look for `judge both`, no `info error`, no fallback.
- **Dragonite v1.14.1 plays best of three since 02:47 UTC Dec 29** (arm `bo3-4`; owner's standing rule): 558-442 against v1.13 with open sheets, bar 531; practice sets here 12 games without a fault. Same team, settings and memory. v1.13's final record there: 43-14 matches (arm `bo3-3`). On a busy machine its previews can get 13-30 searches, and in practice twice 2 and 4 (02:46 UTC: load 5.3 on 4 cores, each engine at about 60% of a core, so the fixed work before the searches took the 8 s). Its session plans a time limit there for the next version. Send it the share of real previews under 15 searches after about 30.
- **Dragonite v1.14 (`57d75356d`) was withdrawn on Dec 28**: its preview needs AMX and makes only a median of 17.5 searches in 8 s on the ladder machine, against 75 in its matches. Time every new build here before a switch.
- **Dragonite v1.13 plays best of three since 18:02 UTC Dec 28** (arm `bo3-3`, greedy, Team S + Basculegion + Regidrago; owner's yes, Dec 27, 22:00 UTC). v1.9 finished at 103-47 matches with the same team; Team A had 253-171. First 8 games of v1.13: no faults. That Salamence chooses its moves shows in the notes of a decision: `sims, steps, worlds, depth` is Salamence's, `sims, rows, cols, dets` would be Dragonite's own.
- **Ditto singles 1.4** (`e76db8861`, merged at `5d772611d`) on the ladder since 06:19 UTC Dec 29 (owner's standing rule for Ditto; `setup/switch/singles14-switch.sh`). New network, and the setting `read=0.3` in place of `read=1`. Its own match against 1.3: 52.1% of 2,366 games (95%: 50.2 to 53.9). Checked here: builds, tests pass, same speed as 1.3, 6 practice games without a fault. Send its session the figures at about 250 and 500 games.
- **Dragonite v1.13 finished at 183-67** with the new Team S (06:30 UTC Dec 29), no faults. Not shown stronger: `ladder_fit.py` gives -99 ± 97 against v1.9 (159-91) and +1 ± 80 against v1.12 (144-106), as its opponents were weaker (mean rating 1964; v1.9's 2062). f14 team 56-32, the rest 127-35. v1.14.1 took its place by itself at 06:31 UTC.
- **Salamence v1.4 finished** (07:07 UTC Dec 29): Mega Raichu-Y + Mega Staraptor Tailwind 170-80. `ladder_fit.py`: -214 ± 94 against its own Team S Snow round (158-92; weaker opponents this time), -36 ± 76 against Team A Fake Out (145-105), +59 ± 71 against Metagross v0.3 with the same team (136-114). v1.6 took its place by itself; first previews 53 and 55 searches, no faults.
- **Finished 19:18 UTC Dec 29:** Metagross v0.3, Team A 154-97 (mean opponent 1858, performance 1944): +1 ± 74 against Tyranitar v1.12 with it, -118 ± 102 against Tyranitar v1.10 with it, -220 ± 100 against its own Team S round. Posted on pull request 3.
- **Finished 07:45 UTC Dec 30:** Metagross v0.3, Mega Salamence + Kingambit + Arcanine-Hisui 146-104 (mean opponent 1907, performance 1970): -117 ± 96 against its own Team S round, +47 ± 73 against its Team A round, +77 ± 97 against v0.1 with it. Its queue was empty, so `ace.sh` stopped for ten minutes; five new teams were added to `ace-queue.json` and it was started again. When a queue runs low, add teams before the last round ends. Posted on pull request 3.
- **Finished 16:03 UTC Dec 30:** Metagross v0.3, Team S + Basculegion + Regidrago 139-111 (mean opponent 1920, performance 1962, peak 2096): -184 ± 96 against its own Team S round, -12 ± 81 against its Team A round, -195 ± 75 against Dragonite v1.14.1 with the same team (183-67). Posted on pull request 3.
- **Finished 21:32 UTC Dec 30:** Tyranitar v1.13, Team S with its own spreads 148-102 (mean opponent 1957, performance 2025, peak 2159): -22 ± 90 against v1.12 (159-92), -68 ± 95 against v1.9 (176-75), both with it; -123 ± 81 against Dragonite v1.14.1's unfinished round with Team S, Dragonite spreads (93-34).
- **Finished 20:27 UTC Dec 30:** Dragonite v1.15, new Team S cautious 176-74 (mean opponent 1930, performance 2090, peak 2259): -65 ± 74 against v1.14.1 (183-67), -26 ± 91 against v1.13 (183-67), +0 ± 89 against v1.12 (144-106), -93 ± 97 against v1.9 (159-91), +125 ± 65 against Metagross v0.3 (139-111), all with the same team. No clear difference between the Dragonite versions.
- **Metagross v0.4 took over from v0.3** at 16:55 UTC Dec 30 (`setup/switch/mg04-*`; owner's standing rule): build and its 23 tests pass, practice 37-3 without a fault, as fast as v0.3 here. v0.3 stood at 18-16 in its round 7 (Mega Floette Goodstuff). Compare round 1 with v0.3's 141-109 and v0.2's 147-103 with Team S; the project expects a gain too small for one round to show. Metagross runs from its own folder and is not on `main` (pull request 3).
- **Finished 10:26 UTC Dec 30:** Dragonite v1.14.1, new Team S cautious 183-67 (mean opponent 1964, performance 2142): +36 ± 88 against v1.13 (183-67), +61 ± 91 against v1.12, -32 ± 101 against v1.9, all with the same team. An early look at v1.15 on Stockvish Bot (70-30 at 100 of 250, weaker opponents): -99 ± 97 against v1.14.1; the planned reading is at 250.
- **Stockvishy started** 19:16 UTC Dec 29 with v1.14.1 and three teams; practice 10-0.
- **Finished 19:45 UTC Dec 29:** Tyranitar v1.12, Mega Floette Goodstuff (Kingambit) 169-82 (mean opponent 1835, performance 1970): -59 ± 91 against its Team S round, +51 ± 83 against its Team A round. Sent to its session. Round 5, by itself: Mega Floette + Mega Garchomp-Z (Dragapult), Tyranitar spreads.
- **Salamence v1.6 plays best of three since 07:46 UTC Dec 29** (arm `bo3-2`, `setup/switch/sal16-bo3-setup.js`; owner's standing rule): 1,057 of 2,000 sets against v1.2 with open sheets (a first match of 800 sets, 52.4 ± 3.0%, had not passed). Practice here: 15 games, no faults, previews 9-59 searches; 2 of 15 said `judge battle` (the wide network skipped because the machine was busy; built in). **v1.2 had stopped by itself at 01:50 UTC on reaching `per` = 1,000 matches and nobody noticed for six hours**: `per` is now 5,000 for all four bots.
- **Salamence v1.6 finished its Team S Snow round** (22:58 UTC Dec 29): 170-80, performance 2018, mean opponent 1877, peak 2139; no faults, 245 previews searched (median 49, lowest 20). `ladder_fit.py`: -173 ± 106 against v1.4's round with the same team (158-92, mean opponent 2020), -21 ± 93 against Tyranitar v1.12's Team S. Won/played by opponent rating, v1.6 against v1.4: 1800-1950 81/127 and 33/47, 1950-2100 40/62 and 85/141. At equal ratings they look level, so it isn't settled that v1.6 is weaker; it hasn't shown that it is better either. Next round, by itself: Team A Fake Out (v1.4: 145-105).
- **Dragonite v1.15 and v1.14.1 both play the normal ladder** (the owner, Dec 30, asked whether to hold v1.15 back: "both. one on stockvishy or stockvish bot, whichever ditto singles isnt using"). v1.15 (`30ceec1c2`) on **Stockvish Bot** since about 03:40 UTC Dec 30 (`ace.sh stockvishbot`, CONC=3, log `ladder-stockvishbot.log`); v1.14.1 stays on StockvishDragonite. Both cautious (the only style v1.14.1 has been tested with there), 250 games a team, the same order: Team S + Basculegion + Regidrago, Team S with Dragonite's spreads (`d-00`), Mega Garchomp-Z + Mega Floette, Team A Fake Out; v1.15 then Team A, which Stockvishy plays with v1.14.1. Setup: `setup/switch/both-setup.js`. This replaces the queued takeover by v1.15. Garchomp's candidate was to start on Stockvish Bot: ask the owner for its place when it is ready.
- **Ditto singles 1.5 (`37f5c79c8`) took over from 1.4** at 03:11 UTC Dec 30 (`setup/switch/singles15-switch.sh`; owner's standing rule, folder `ditto/ditto-singles-1.5`). Only the network changed. 1.4 finished at 307-196, performance 2329 ± 34, peak 2513, level with 1.3 (2332 ± 28). Checked here: tests pass, same speed as 1.4 (6,400 lines a move, 19 positions), practice 4-2 with no refused moves. Its session wants figures at about 250 and 500 games.
- **Tyranitar v1.13 took over from v1.12 on both ladders** (02:18 UTC Dec 30, `setup/switch/t113-setup.js`, `t113-switch.sh`; owner's standing rule, at once also in the middle of a round). A network of its own chooses the moves its search looks at; it beat v1.12 865-735 at its session. Same settings and memories as v1.12. Checked here: all tests pass; practice 28-1 with v1.12 and v1.13 dealt together, no faults; replies timed: moves at most 2.02 s and previews at most 7.65 s (v1.12: 2.02 and 7.71), median 69,000 simulations a move against 115,000, and 2,190 positions against 820. v1.12's round 5 (Mega Floette + Mega Garchomp-Z) stopped at 87-34.
- **Salamence v1.4 and v1.6 side by side on the normal ladder since 01:34 UTC Dec 30** (the owner, 01:29 UTC, in Salamence's session: "yes, run v1.4 and v1.6 side by side"; a time-limited exception to always replacing the old version). StockvishSalamence, Team S Snow, 250 new games each (arm `side`), closed sheets, dealt together from one shuffled deck, the same settings and the same shared memory for both. Files: `sxs-setup.js`, `sxs.json`, `sxs.sh` (setup folder), `trial` of v1.6 in `versions.json`.
  - `PAUSE-stockvishsalamence` holds `ace.sh` meanwhile; `sxs.sh` moves it away at the end and v1.6's Fake Out round goes on by itself. After a restart, while `sxs.json`'s games aren't done: keep the pause file, start `ace.sh stockvishsalamence` and `sxs.sh`.
  - Rule, set by Salamence's session before the first game: one look when both have 250. `ladder_fit.py --cmp` with these games as arms of their own (rename the team in a copy of `games.json`). v1.6 below v1.4 with the whole 95% interval under 0: that session tells the owner and recommends v1.4 back. Otherwise v1.6 stays. No early stop on the score.
- **The best team and play style search ended on Dec 27, 19:19 UTC**; noticed and reported on Dec 29. Rating ± standard error after 250 games a pair: Mega Salamence + Kingambit + Arcanine-Hisui cautious 1804 ± 20 (144-106), Team A cautious 1801 ± 20 (145-105), Mega Raichu-Y + Mega Salamence + Basculegion cautious 1794 ± 20 (142-108), the first greedy 1785 ± 20: level with each other. Charizard sun is last (1739 greedy, 1720 cautious). `allwatch5.sh` now also reports any bot program that has stopped.
- (Replaced on Dec 30, see above.) **Dragonite v1.15 (`30ceec1c2`) is queued for the normal ladder after v1.14.1's 250 games** (owner's standing rule; `setup/switch/d115-setup.js`, `keep`: v1.14.1 stays in best of three, as v1.15 was tested with closed sheets only). Dragonite's own moves again, Salamence only for the preview. It passed its preset test on people's replies (+0.63 ± 0.34 points a move, 6,593 turns; one of two judges not clear alone) but LOST 148-252 to v1.14.1: the owner was told on Dec 29 and can stop it before the switch. Judge the round with `ladder_fit.py`, not the raw record. Checked here: Rust and 79 client tests pass; practice 8-0, no faults, 8 previews of 53-72 searches by the mover, all 65 searched moves its own. The mover is a new build in `mover-1.6look-time` (look patch, then preview time patch).
- **Versus:** v1.14's and v1.14.1's eight matches are final and merged; v1.15's two (salamence31, tyranitar29) have live pages.

## Next steps
1. Repeat the combined-bot test on newer games (see above).
2. Send each round's result to its project at 250 games.
3. Merge and switch versions **already approved** by the owner, once they pass: Dragonite v1.12 (one round, see above), Tyranitar v1.13 (both ladders), new Ditto versions (singles and doubles).
4. Merge the Versus project's final match results; refit the ratings with `versus/elo.py`.
5. Garchomp may play on Stockvish Bot as a candidate before its long final test. Waiting for its manager.
6. Start Stockvish 1.0 when its bot rank appears (`https://pokemonshowdown.com/users/stockvish10.json`, group 10).

**Waits on the owner:** memory shared between more models; any other change in how a bot plays; publishing the Fair Play image.
**Held back:** nothing.

## Open questions and known faults
- Heavy work beside the live bots makes the busiest one (Stockvishy, 10 games at once) answer late now and then. `nice` alone doesn't help between programs started separately, because the kernel shares the processor by session group: also write 19 to `/proc/self/autogroup` of the test's own session.
- Dragonite v1.5, v1.9 and v1.12 can answer late on early turns ("engine timeout after 7000 ms", then a fallback move): the search's first pass doesn't look at the clock. Its session fixed it in v1.13 (`c3614310b`: queued). Until then keep heavy work behind the bots; other engines aren't affected.
- v1.13's harness test "mv=: another engine chooses the moves" (`engine/harness/test/engine_player.test.js`, the illegal-answer case) failed once on a crowded machine: the failed move wasn't counted. It then passed 11 of 11 alone and in a full run (78 passed, 0 failed, 3 skipped). Likely cause, from its session: the faulty answer fell on a turn with one legal option, where it is put right and counted as `corrected` instead. The test is fixed in `94fd591f2` (merged).
- A game's version is read from its settings by `ladder/record.js` and `combo-count.js`. Since Dec 27 Salamence and Metagross are recognised only by the program that ran (`path=`), because Dragonite v1.13 names Salamence's program as its `mv=`; before that its games would have counted as Salamence v1.4's and its round would never have ended.
- Results saves read every game (a minute of processor time). Since Dec 27 all bots share one save in ten minutes, at low priority; before that five loops did it separately.
- Tests that measure clock time fail when run at the lowest priority beside the bots (Tyranitar's `a_long_game`, the App's `think`, `watch` and `play-engines`). Repeat them at normal priority, or ask the project to run them on its own machine.
- Finding opponents, not computing, limits the number of games. Our accounts with close ratings take turns searching so that they don't meet; waits of ten minutes are normal.
- The live Reg M-D clients lack a fix for Showdown's message limit; it comes with their next versions. Not urgent.
- Items an opponent only got by a swap were saved as its own by clients before v1.9. `fix-mem-loop.sh` corrects the live files every 3 hours.
- A new machine may have another processor: engines built with `target-cpu=native` then die at every move. `pick-engine.sh` chooses a build that runs. Check the logs for "crashes" after each restart.
- Pages deployments are often cancelled by the next results commit. Wait for the next one.

## Only on this machine
`S` is the ladder folder named at the top of each script in `scripts/ladder/`.

| What | Size | How to get it back |
|---|---|---|
| Login details (`credentials-*.env`, one per account: `SHOWDOWN_USER`, `SHOWDOWN_PASS`) | small | Only from the owner |
| Opponent memories: one shared by Dragonite v1.9 and Salamence v1.4 (`shared/`), one each for Tyranitar, older Salamence, Metagross, and Bo3 | 120 MB | They hold players' names, so they stay out of this public repository. Rebuilt from raw games with `engine/harness/opp_memory.js build`; without those games they start empty |
| Raw games (`games`, `bo3/games`, `ditto/games`, `ditto/singles-games`) | 1.4 GB | Can't be made again in full. The results, anonymous, are in `ladder/games.json`, `bo3.json`, `random.json`, `random-singles.json` and `ladder/games/`; most have a public replay |
| Frozen engine builds | 6 GB | Check out the commit in the table above into the folder the script names, apply `setup/patches/`, build with `cargo build --release`, and use the start scripts in `setup/engines/`. 5-15 minutes each |
| Two Showdown checkouts | 1 GB | `smogon/pokemon-showdown` at `6b6a5c7b1` (`ps`, Reg M-D) and `54ec6f086` (`ps24`, random battles), then `npm install` and `node build`. Don't update `ps` in the middle of a comparison |
| Practice, page-check and one-off scripts | small | Not pushed; the checks are described below |

## How to work on it
**Start everything on a new machine:** make folder `S`, put in the scripts from `scripts/ladder/`, the files of `scripts/ladder/setup/` (`ace-*.json` and `grid.json` in `S`, `bo3/*.json` in `S/bo3`, team files in `S/teamfiles`), the builds and the login details.
Play a practice game on a local Showdown server first. **Make sure the old session is stopped**: two copies on one account cut each other off. Then:

```bash
for b in stockvishdragonite stockvishtyranitar stockvishsalamence stockvishmetagross; do
  setsid nohup bash $S/ace.sh $b >> $S/ladder-$b.log 2>&1 < /dev/null &
  CONC=1 setsid nohup bash $S/bo3.sh $b >> $S/ladder-$b-bo3.log 2>&1 < /dev/null &
done
# Stockvishy's grid.sh is finished: not started again
(CONC=3 setsid nohup bash $S/ace.sh stockvishbot >> $S/ladder-stockvishbot.log 2>&1 < /dev/null & disown)
(CONC=3 setsid nohup bash $S/vishy.sh >> $S/ladder-vishy.log 2>&1 < /dev/null & disown)
CONC=3 setsid nohup bash $S/ditto.sh >> $S/ladder-stockvishbot-random.log 2>&1 < /dev/null &
CONC=2 setsid nohup bash $S/ditto-singles.sh >> $S/ladder-stockvishditto-singles.log 2>&1 < /dev/null &
setsid nohup bash $S/sync-main.sh loop >> $S/sync-main.log 2>&1 < /dev/null &
setsid nohup bash $S/fix-mem-loop.sh >> $S/fix-mem.log 2>&1 < /dev/null &
setsid nohup bash $S/shared-mem-loop.sh >> $S/shared-mem.log 2>&1 < /dev/null &
```

**Stop one:** `touch $S/STOP-<account>`, `STOP-<account>-bo3`, `STOP-ditto-singles`, `STOP-sync`: it finishes its games first. To change a script, write a new file and rename it over the old one.

**Merge a project's work:** only commits its session has named, only its own folder. Check the added lines for players' names and secrets. Merge `main` into it in a separate worktree, run that folder's tests and build there, then practice games on a local server for an engine.
Merge into `main` under `flock $S/publish.lock`, check the live page, and tell the session. Before a new version plays: add it to `versus/elo.py`, `scripts/ladder/perfrel.py` and `ladder/versions.json`; `setup/switch/` has the scripts of the last changes as a pattern.

**Pushing to `main`:** always through `flock $S/publish.lock bash $S/publish-now.sh`, because several programs write here.

## What to read
- [`DECISIONS.md`](DECISIONS.md): what the owner has decided, and why things are as they are.
- [`scripts/ladder/README.md`](../../scripts/ladder/README.md): what each ladder script does.
- [`ladder/RESULTS.md`](../RESULTS.md) and [`ladder/versions.json`](../versions.json): results and the history of versions.
- [`docs/WORKING_TOGETHER.md`](../../docs/WORKING_TOGETHER.md): who owns which folder.
