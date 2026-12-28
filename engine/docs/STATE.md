# Dragonite: state

Updated: 2026-12-28 16:20 UTC
Branch: `claude/cool-planck-6y2thk` · Folder: `engine/` (also `dragonite/`, a dropped candidate, kept) · Session: the Dragonite engine session

## In short
Dragonite is Stockvish's main engine for VGC doubles: a Rust simulator and search (`src/`), and a Node harness that plays on Showdown (`harness/`). **v1.9** is frozen and on the ladder; **v1.12** is frozen and has played its round (144-106, behind v1.9's 159-91); it holds what v1.10 and v1.11 found, all about
team preview. The owner's standing request (Dec 27): keep developing to v1.15, one tested improvement a version. **v1.13** is frozen and playing its 250 ladder games: Dragonite's preview, Salamence v1.4's moves. Next step: v1.14, best of three.

## Versions
| Version | State | Commit | Settings | Evidence |
|---|---|---|---|---|
| 1.8 | frozen, played | 47d7aeb9d | [STATUS.md](STATUS.md) | 165-86 with Team S and Dragonite spreads |
| 1.9 | **frozen, on the ladder** (normal and best of three) | 1d1c9eba4 | spec below; best of three as v1.8's with v1.9's paths, `mw=0.9/4/0.35`, its own memory, no `by=`, greedy; the new Team S replaces Team A (approved Dec 27) | 159-91 with the new Team S; [STATUS.md](STATUS.md) |
| 1.10 | not played by itself, part of 1.12 | - | v1.9's + `lk=0.45/data/candidates/salamence_net.bin:um:book=data/candidates/book_martyrs.jsonl`; the Commander fix is always on | the look about +1.0 ±0.6 as met (simulated), the book +3.4 ±1.6 for The Martyrs, +4.9 ±2.1 for the new Team S on new dice; six games on real Showdown without a fault |
| 1.11 | not played by itself, part of 1.12 | - | `lk=0.55/data/candidates/look_v111.bin` instead of Salamence's net | ladder games it hadn't seen: 1.70% of who won explained against 1.19%; simulated -0.0 ±1.8 as met: no clear harm |
| 1.12 | frozen, played: **144-106** with the new Team S, behind v1.9 | the commit titled "Dragonite v1.12" | `rc=3:pm=0,0,1@data/candidates/salamence_net.bin` instead of `rc=6:rh=...`; `lk=` share 0.3 of look_v111 | ladder games: 1.97% against 1.05%; simulated +2.0 ±1.7 as met; 12 games on real Showdown without a fault |
| 1.13 | **frozen, on the ladder** since Dec 28 04:43 UTC (250 games, owner's yes) | c3614310b, with Salamence v1.4's released binary (main's 8f15fcfae) | v1.12's + `bk:mv=SALAMENCE_BINARY:ms=...`, below | 120-80 against v1.12 and 50-50 against Salamence v1.4 at ladder settings; 24 games on real Showdown without a fault |

v1.9's normal-ladder spec: `eng:2000:cts:pv=8000:rc=6:rh=data/candidates/human_policy_v14.json:mr=4/0.5/1:mw=0.9/8@0.8:by=dragonite:w=data/candidates/vnet_v16.json:h=data/candidates/human_policy_v16.json:ad:mem=FILE:pick=max:style=cautious:te=5:op:hb:tp:own:rp=data/candidates/reply_v17.json:ag=1`

v1.13's: `eng:2000:cts:pv=8000:rc=3:pm=0,0,1@data/candidates/salamence_net.bin:lk=0.3/data/candidates/look_v111.bin:mr=4/0.5/1:mw=0.9/8@0.8:by=dragonite:w=data/candidates/vnet_v16.json:h=data/candidates/human_policy_v16.json:ad:mem=FILE:pick=max:style=cautious:te=5:op:hb:bk:tp:own:rp=data/candidates/reply_v17.json:ag=1:um:book=data/candidates/book_team_s.jsonl:mv=SALAMENCE_BINARY:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5`
(`mr=`, `te=`, `style=`, `rp=`, `ag=` and `hb` only count when Dragonite has to choose a move itself: the six styles are no longer different with this version.)

Network files, first 12 of their sha256: vnet_v16 da48a0769028, human_policy_v16 572db7915790, human_policy_v14 39af4e4c13bb, reply_v17 465da912f76a, salamence_net 718ef566b22b, look_v111 0b7b59f8078d. All in `data/candidates/`.

## Running now
0. **The v1.14 candidate beat v1.13 591-409 (59.1 ±3.0%)** over 1,000 games fixed beforehand (closed sheets, no book, 1 s a move, 4 s previews), no faults on either side. Not frozen yet: checks running since 16:20 UTC Dec 28: 400 games with open sheets (1 s, 4 s), 200 closed at ladder time (2 s, 8 s), then book and memory on, and real Showdown. Rule: frozen as v1.14 unless one of them is clearly lost or shows a fault. How to build its second engine: Salamence at 79534031b plus `engine/patches/salamence_v15_look.patch` (`git apply` at the root of that commit's checkout, `cargo build --release` in `salamence/`); needs harness option `mb` (3ff7af0e4). v1.13 on the ladder: 132-53 after 185 of its 250.
1. v1.14: the best-of-three book is **dropped**. Twelve pages made at 200 ms a move, then checked on new dice against v1.13's own preview (200 games each): another plan in 9 of 12, -0.8 ±2.6 points as met, +0.6 ±2.8 evenly. v1.13 at 3 s a move against itself at 2 s, 1,000 games: 506-494 (50.6 ±3.1%), **dropped**. v1.13 with Salamence v1.5 (79534031b, its new battle network) choosing the moves, against v1.13, 1,000 games fixed beforehand, 1 s a move: 516-484 (51.6 ±3.1%), no faults, **dropped**: no clear win. **The v1.14 candidate changes the preview only:** `pm=0,0,1@data/candidates/salamence_net_v15.bin` (Salamence v1.5's battle network plays the race) and `lk=0.45/data/candidates/look_v114.bin` (the look retrained on 19,511 ladder games) instead of `salamence_net.bin` and `0.3/look_v111.bin`; everything else, the book and Salamence v1.4's moves included, as v1.13. Share of who won explained: on 3,186 ladder games newer than look_v111, v1.13's mix 2.20%, the race by v1.5's network with look_v111 at 0.45 2.61% (+0.40 [+0.07, +0.78]); retraining, each of the last four days by networks that saw only the days before, takes the look alone from 0.88% (untrained) to 1.64%, best share 0.40. Against v1.13's preview, no book, 1 s a move, 4 s previews, 1,000 games: **484-516 (48.4 ±3.1%)**, no faults: not clearly behind, not proven better either, so **not frozen**; kept in reserve. v1.13's preview with Salamence v1.5's moves against Salamence v1.5 whole, so that only the previews differ, 1,000 games fixed beforehand: **439-561 (43.9 ±3.1%)**, no faults: v1.5's preview is clearly the better one between our engines, and most of its lead over v1.13. It values all 90 x 90 plans with its preview network, then searches the likeliest starts. Against real ladder games that network, untouched, explained less than ours (1.22% against 2.45%), and trained on our ladder games it is no better than the smaller ones trained the same way (unseen days: 1.64% against 1.64 to 1.76%). So the network isn't what to take. Its other half, a real search from each likely start, does: on 10,499 ladder games of the last four days two searches a start with its battle network explain 1.97% of who won against 1.55% for our race (+0.42 [+0.02, +0.84]); beside a look trained on ladder games 2.23% against 2.02% (+0.21 [-0.04, +0.49]). With its preview network, which the candidate uses: 2.09% (+0.54 [+0.12, +0.95]), beside the look 2.32% (+0.30 [+0.04, +0.58]). **New v1.14 candidate:** v1.5's preview with 0.3 of `look_v114` mixed in, and v1.5's moves, in Dragonite's harness with its book and memory (new option `mb`: the `mv=` engine chooses at preview too where the book has no page; the look is a local change to Salamence's preview.rs, `look=FILE`, `lshare=`, in cache/v14/src). Running since 14:58 UTC: against v1.13, no book, 1,000 games fixed beforehand (cache/v14/r.sh, resumes, about 80 minutes). **f14's remade page** (`data/candidates/book_team_s_f14.jsonl`, the other 23 as they were; ENGINE.md, Dec 28) is kept in reserve, not proposed. Best of three has no book. Remembering a set's leads is near its limit (ENGINE.md, Dec 24), so that isn't where v1.14 looks first.
   Finished: v1.13 against v1.9 in best-of-three sets, open sheets, memory on, 1 s a move, the eleven ladder teams: **160-80 (66.7 ±6.3%)**, no faults; by game 157-83, 149-91, 52-38, so no growing lead from what game 1 showed. The owner approved v1.13 for best of three (Dec 27): it takes over from v1.9, same new Team S, once v1.9 has played 150 matches with it. Spec: `eng:2000:ots:pv=8000:rc=3:pm=0,0,1@data/candidates/salamence_net.bin:lk=0.3/data/candidates/look_v111.bin:mr=4/0.5/1:mw=0.9/4/0.35:w=data/candidates/vnet_v16.json:h=data/candidates/human_policy_v16.json:ad:mem=FILE:pick=max:style=greedy:te=5:op:hb:bk:tp:own:rp=data/candidates/reply_v17.json:ag=1:mv=SALAMENCE_BINARY:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5` (no `um`, `by=` or `book=`; the match ran it at 1 s and 4 s).
   Finished: which team for best of three. Against the 38 sixes our bots met there, 800 games a team, open sheets: The Martyrs + Staraptor + Regidrago +6.5 ±4.3, Team A Fake Out +5.9 ±4.2 and the new Team S +5.2 ±4.2 over Team A. The owner chose the new Team S (Dec 27). Made again with a sound search (600 games a team, new dice): new Team S 74.3% (+4.2 ±4.9 over Team A), The Martyrs + Staraptor + Regidrago 74.8% (+4.7 ±5.0), Team A Fake Out 74.2% (+4.0 ±4.5), Team A 70.2%. Same order and size, but no longer beyond the error by itself; the switch stands, bo3-2's record decides.
2. **The ladder** (the integrator runs the bots; results in main's `ladder/games.json`): v1.12 with the new Team S, 250 games, started Dec 27 about 18:45 UTC, to compare with v1.9's 159-91 with the same team. **Finished 144-106**: f14 58-74 (44%; v1.9 41-35, 54%), everybody else 86-32 (73%; v1.9 118-56, 68%). The fit, allowing for opponents: v1.12 minus v1.9 -102 ±79. v1.13 started its 250 at 04:43 UTC Dec 28, same team and book: 102-42 after 144 games (f14 44-24, everybody else 58-18), 117-51 after 168. Along the way: after 84 games 45-39; the fit says -121 ±97 against v1.9, the integrator's `perfrel.py` level. 48 of the 84 are the f14 six: 19-29 there (v1.9 41-35, mostly another account), 26-10 against everybody else (v1.9 118-56). The account v1.12 mostly meets with it beat it 26-17; Team S with Salamence 1.3 and 1.4 and Metagross 0.3 took 209-152 from the same account and six, so either their moves or Team S suits it better; v1.13, with Salamence's moves and v1.12's team, will tell which. The Martyrs + Staraptor + Regidrago finished with v1.9 at 130-120 (52%). Best of three: the owner approved the new Team S in Team A's place (Dec 27); v1.9 and every setting stay, switched 21:29 UTC (arm `bo3-2`). Team A's final record with v1.9: 253-171 (59.7%); v1.8's 449-274 (62.1%).
   Queued: v1.13 with the new Team S, 250 games (owner's yes, Dec 27), then v1.9 with Team S and Dragonite spreads, cautious (`d-00`), against v1.8's 165-86.
3. **The Teams session** searches changes to The Martyrs + Staraptor + Regidrago (agreed Dec 27); the new Team S is this session's.

The owner wants this work in one session (Dec 27): no helper sessions.

## Next steps
1. When v1.13's round starts: check its first games (Salamence chooses the moves, `moverFailed` absent, book used), then compare its 250 with v1.12's and v1.9's 159-91.
2. v1.12 finished behind v1.9: v1.13's round shows whether the preview (shared with v1.12) or the moves (its own) are behind it. Look at v1.13 against v1.9 both on f14 and on the others.
3. The new Team S isn't retuned again (Dec 27); The Martyrs' retune is the Teams session's.
4. v1.14: best of three, what game 1 showed used in preview and book for games 2 and 3. v1.15: the time per move and everything above retuned together. The full table: [STATUS.md](STATUS.md), "The way to v1.15".
5. v1.9's one illegal answer (own Zoroark's disguise, says Salamence's session): the tracker fix 4723cdafb should cover it.
6. Older, low priority: the remaining tuned-spread teams on the ladder, the best style per team, publishing the review page.

Waits on the owner: any new version, and any team with changed items, moves or members, before it plays on the ladder.

## Open questions and known faults
- **Versus, v1.13 (Dec 28):** against Tyranitar v1.12 50.4 ±2.3% open, 52.3 ±2.0% closed (v1.12: 42.3, 43.3); against Salamence v1.5 45.3 ±2.0% open, 44.8 ±2.2% closed; Elo 1921 ±27 (v1.12 1854 ±25). v1.5's moves alone gave v1.13 only +1.6 ±3.1, and its own preview beat ours 561-439 with the same moves: that is where its lead comes from.
- **Open sheets are v1.9's weaker side against our other engines** (Versus, final Dec 27): against Metagross v0.2 44.2 ±2.4% with open sheets (2,025 games), 59.1 ±2.6% with closed ones (2,250); against Salamence v1.4 40.5% open, 37.2% closed. Best of three plays with open sheets, so look here for v1.14.
- Simulated win rates are too high for the ladder and don't rank our versions there. **Games between our engines do seem to** (corrected Dec 27): with the same team, Recommended S, `ladder_fit.py` puts Salamence v1.4 +148 ±92 and Metagross v0.3 +190 ±104 above Dragonite v1.8, as in Versus. Compare engines only with the same team. Compare ladder rounds with `tools/ladder_fit.py`, and preview ideas with `lookcheck` and `tools/look/weigh.py` on real games.
- The f14 team (Basculegion, Delphox, Kingambit, Salamence, Sneasler, Sylveon) beats most of our bots. v1.9 rates The Martyrs' matchup at 40 to 54% itself.
- `info oppbring`, the engine's printed guess at what they bring, is the people model's alone. The search does use the memory of that opponent beside it.
- The limit at which a book page steps aside (0.2 of a four) is a choice, not fitted.

## Only on this machine
Nothing here is needed to continue; all of it can be made again.
- The tables of who won in 16,265 ladder games by nine ways of playing the race: `tools/look/README.md`, about 4 minutes a way.
- The mixed book: `tools/look/book.py`, minutes.
- A Showdown checkout with the Champions format (needed by the harness tests, `SHOWDOWN_DIR`): [../README.md](../README.md).
- The swap test's script (next step 6), which wraps the Versus session's match runner.
- The bots' live opponent memory is on the integrator's machine, never in the repository.

## How to work on it
- Rust: `cd engine && cargo build --release`, `cargo test --release`. Harness: `cd engine/harness && SHOWDOWN_DIR=... node --test test/*.test.js`. Both suites must pass before a hand-over; run them side by side, some minutes. 4 cores are enough.
- A binary for a match against another version comes from plain `cargo build --release`; the quicker builds in `tools/swarm/` search about a quarter less in the same time.
- Previews and searches are timed by the clock: nothing heavy beside them.
- One game on a real Showdown server, from `engine/`: `node tools/sd_arena.js --p1 "harness:SPEC" --p2 heuristic --team1 FILE --teams FILE --fixed --games N --logs DIR`.
- Book, comparison and tuning jobs: [../tools/swarm/README.md](../tools/swarm/README.md).

## What to read
- [STATUS.md](STATUS.md): what each version is and what it was worth; the plan to v1.15.
- [DECISIONS.md](DECISIONS.md): what was decided and why.
- [ENGINE.md](ENGINE.md): the log, every experiment with its numbers, the newest entries at the end.
- [DESIGN.md](DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md): how the engine works. [LADDER.md](LADDER.md), [TEAMS.md](TEAMS.md), [STYLES.md](STYLES.md): ladder rounds, teams, styles.
- [../tools/look/README.md](../tools/look/README.md): the preview network and how preview is judged on real games.
- [../../docs/WORKING_TOGETHER.md](../../docs/WORKING_TOGETHER.md): who owns what, version numbers, how work reaches `main`.
