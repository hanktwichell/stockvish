# Dragonite: state

Updated: 2026-12-27 07:59 UTC
Branch: `claude/cool-planck-6y2thk` · Folder: `engine/` (also `dragonite/`, a dropped candidate, kept) · Session: the Dragonite engine session

## In short
Dragonite is Stockvish's main engine for VGC doubles: a Rust simulator and search (`src/`), and a Node harness that plays on Showdown (`harness/`). **v1.9** is frozen and on the ladder; v1.10 to v1.12 are candidates, all about
team preview. The owner's standing request (Dec 27): keep developing to v1.15, one tested improvement a version. Next step: read the six-setting preview comparison below, then settle and freeze v1.10 and ask the owner whether it may play.

## Versions
| Version | State | Commit | Settings | Evidence |
|---|---|---|---|---|
| 1.8 | frozen, played | 47d7aeb9d | [STATUS.md](STATUS.md) | 165-86 with Team S and Dragonite spreads |
| 1.9 | **frozen, on the ladder** (normal and best of three) | 1d1c9eba4 | spec below; best of three as v1.8's with v1.9's paths, `mw=0.9/4/0.35`, its own memory, no `by=`, Team A greedy | 159-91 with the new Team S; [STATUS.md](STATUS.md) |
| 1.10 | candidate (`VERSION` says so), on this branch | not frozen | v1.9's + `lk=0.45/data/candidates/salamence_net.bin:um:book=data/candidates/book_martyrs.jsonl`; the Commander fix is always on | the look about +1.0 ±0.6 as met (simulated), the book +3.4 ±1.6 for The Martyrs; six games on real Showdown without a fault |
| 1.11 | candidate | not frozen | `lk=0.55/data/candidates/look_v111.bin` instead of Salamence's net | ladder games it hadn't seen: 1.70% of who won explained against 1.19%; simulated -0.0 ±1.8 as met: no clear harm |
| 1.12 | candidate | not frozen | `rc=3:pm=0,0,1@data/candidates/salamence_net.bin` instead of `rc=6:rh=...`; `lk=` share 0.3 of look_v111 | ladder games: 1.97% against 1.05%; simulated check running |

v1.9's normal-ladder spec: `eng:2000:cts:pv=8000:rc=6:rh=data/candidates/human_policy_v14.json:mr=4/0.5/1:mw=0.9/8@0.8:by=dragonite:w=data/candidates/vnet_v16.json:h=data/candidates/human_policy_v16.json:ad:mem=FILE:pick=max:style=cautious:te=5:op:hb:tp:own:rp=data/candidates/reply_v17.json:ag=1`

Network files, first 12 of their sha256: vnet_v16 da48a0769028, human_policy_v16 572db7915790, human_policy_v14 39af4e4c13bb, reply_v17 465da912f76a, salamence_net 718ef566b22b, look_v111 0b7b59f8078d. All in `data/candidates/`.

## Running now
1. **Six ways of team preview, simulated** (this machine, since 06:21 UTC Dec 27, about 5 minutes a pairing; 21 of 24 at 08:00). v1.9's preview; v1.10's look; v1.12's race; v1.12's race with 0.3 of look_v111; the book; the book with look_v111 mixed in (`tools/look/book.py`).
   - `previewduel TEAM.txt FOES.txt try=base try=lk=0.45/NET try=rc=3+pm=0,0,1@NET try=rc=3+pm=0,0,1@NET+lk=0.3/LOOK try=book=BOOK try=book=MIXED leads=tools/swarm/now/previews.json out=OUT.jsonl player=$S opp=$S rh=HUMAN_V14 games=128 race=32000 n=24 seed=61`, built from bb7778d0b.
     TEAM: "The Martyrs + Staraptor + Regidrago; Dragonite members" from `data/teams_dragonite_compare.txt`. FOES: `tools/swarm/now/f*.txt` joined as `tools/swarm/book.sh` does. `$S` and the two `VGC_` variables: see `tools/swarm/book.sh`.
   - Rule: points of win chance over v1.9's preview, opponents weighted by how often they are met. The book and the look go into v1.10 unless worse than nothing beyond the error; v1.12 needs only to do no clear harm, as its case is the ladder games.
     With 24 pairings the error is several points, so a small gain won't show.
   - Not pushed until it ends; it resumes from OUT.jsonl with the same command.
2. **Book pages with the opponents' picks against that team of ours** (cloud helper "swarm 6"): The Martyrs f14, then new Team S f04, f14, f16. `PREVIEWS=tools/swarm/now/previews-martyrs.json SEEDS="6301 6302 6303" G=400 tools/swarm/book.sh DIR data/teams_dragonite_compare.txt 'The Martyrs + Staraptor + Regidrago; Dragonite members' f14`; Team S with `previews-team-s.json`, `G=600`.
   They replace those pages in the books. It sends its result as a message to this session, so a successor has to run them again (about 10 minutes a page, 20 a check seed, on 4 cores).
3. **New Team S's book checked again, then extended** (cloud helper "swarm 7"): `SEEDS="6104 6105 6106 6107"` on `data/candidates/book_team_s.jsonl` (first check: +2.1 ±2.5). Rule set beforehand: does dropping f03, f05, f07 and f08, the pages that looked bad on the first three seeds, gain on the new ones? Pages that lose over all seven
   seeds go. Then f13, f15, f17 to f24 with `previews-team-s.json`, seeds 6201 to 6203.
4. **The ladder** (the integrator runs the bots; results in main's `ladder/games.json`): v1.9 with The Martyrs + Staraptor + Regidrago for 250 games (owner's yes), 21-22 after 43: 12-20 against one regular's team (f14), 9-2 otherwise. v1.9 on best of three with Team A, to compare with v1.8's 407-238. After The Martyrs: v1.9 with Team S and Dragonite spreads, cautious (`d-00`),
   which against v1.8's 165-86 shows engine and memory apart from the team.
5. **The Teams session** searches changes to The Martyrs + Staraptor + Regidrago (agreed Dec 27); the new Team S is this session's.

## Next steps
1. Read run 1. Put the corrected pages (runs 2 and 3) into `book_martyrs.jsonl` and `book_team_s.jsonl`.
2. v1.10: both full test suites, `VERSION` in `src/bin/engine.rs`, commit, then **ask the owner** whether it may play. After a yes, send the integrator the commit, the exact spec and the results; the integrator freezes it.
3. v1.11 and v1.12, the same way. For v1.12 also: how many games its race fits in 8 seconds, and games through the harness on a real Showdown.
4. v1.13: retune the new Team S against `tools/swarm/now` with `previews-team-s.json` (`tools/swarm/tune.sh`), checked on lists it hasn't seen (`teambuilder/meta/tour-field-4` on `claude/bold-rubin-02so0h`). A retuned team is proposed only when a second run on new games agrees.
5. v1.14: best of three, what game 1 showed used in preview and book for games 2 and 3. v1.15: the time per move and everything above retuned together. The full table: [STATUS.md](STATUS.md), "The way to v1.15".
6. Which part of Salamence v1.4 beats v1.9 (62.8% closed, 59.5% open sheets): swap its preview or its moves into Dragonite, one at a time. Promised to the Versus session.
7. Older, low priority: the remaining tuned-spread teams on the ladder, the best style per team, publishing the review page.

Waits on the owner: any new version, and any team with changed items, moves or members, before it plays on the ladder.

## Open questions and known faults
- Simulated win rates are too high for the ladder and don't rank our versions there; games between our engines don't either. Compare ladder rounds with `tools/ladder_fit.py`, and preview ideas with `lookcheck` and `tools/look/weigh.py` on real games.
- The f14 team (Basculegion, Delphox, Kingambit, Salamence, Sneasler, Sylveon) beats most of our bots. v1.9 rates The Martyrs' matchup at 40 to 54% itself.
- `info oppbring`, the engine's printed guess at what they bring, is the people model's alone. The search does use the memory of that opponent beside it.
- The limit at which a book page steps aside (0.2 of a four) is a choice, not fitted.

## Only on this machine
Nothing here is needed to continue; all of it can be made again.
- The tables of who won in 16,265 ladder games by nine ways of playing the race: `tools/look/README.md`, about 4 minutes a way.
- The mixed book: `tools/look/book.py`, minutes.
- A Showdown checkout with the Champions format (needed by the harness tests, `SHOWDOWN_DIR`): see [PLAYING.md](PLAYING.md).
- The swap test's script (next step 6), which wraps the Versus session's match runner.
- The bots' live opponent memory is on the integrator's machine, never in the repository.

## How to work on it
- Rust: `cd engine && cargo build --release`, `cargo test --release`. Harness: `cd engine/harness && SHOWDOWN_DIR=... node --test test/*.test.js`. Both suites must pass before a hand-over; run them side by side, some minutes. 4 cores are enough.
- A binary for a match against another version comes from plain `cargo build --release`; the quicker builds in `tools/swarm/` search about a quarter less in the same time.
- Previews and searches are timed by the clock: nothing heavy beside them.
- One game on a real Showdown server, from `engine/`: `node tools/sd_arena.js --p1 "harness:SPEC" --p2 heuristic --team1 FILE --teams FILE --fixed --games N --logs DIR`.
- Helper machines: [../tools/swarm/README.md](../tools/swarm/README.md).

## What to read
- [STATUS.md](STATUS.md): what each version is and what it was worth; the plan to v1.15.
- [DECISIONS.md](DECISIONS.md): what was decided and why.
- [ENGINE.md](ENGINE.md): the log, every experiment with its numbers, the newest entries at the end.
- [DESIGN.md](DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md): how the engine works. [LADDER.md](LADDER.md), [TEAMS.md](TEAMS.md), [STYLES.md](STYLES.md): ladder rounds, teams, styles.
- [../tools/look/README.md](../tools/look/README.md): the preview network and how preview is judged on real games.
- [../../docs/WORKING_TOGETHER.md](../../docs/WORKING_TOGETHER.md): who owns what, version numbers, how work reaches `main`.
