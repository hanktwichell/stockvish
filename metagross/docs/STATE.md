# Metagross: state

Updated: 2027-01-02 08:44 UTC
Branch: `claude/nice-allen-92zq92` · Folder: `metagross/` · Session: title not given

## In short
Metagross is a fourth engine for Champions VGC doubles (Reg M-D), written from scratch; it shares only the simulator and the match tools.
**v0.6** (v0.5.1 with a network trained on 900,000 games; opponent memory with their turn 1s, closed sheets) plays the normal ladder since 08:37 UTC Jan 2 and v0.2 best of three; it has not passed its final test (`FINAL_TEST.md`), so there
is no v1.0. Opponent memory helps against Salamence v1.1, v1.2 and v1.3 (+8 to +9 points each); done.
Memory on open sheets: not shown. A better-weighed team preview: not shown. Expecting people's choices: not shown.
Teaching the network the search's own judgement: no gain. A larger network does not learn it either. The parts of the memory apart: nothing to change.
v0.4 on the ladder, about 250 games each: 151-99, 110-140, 138-113, 135-116, and 100-89 cut short. v0.5 plays the same teams in the same order, and three closed matches in Versus (Dragonite v1.17, Salamence v1.7, Tyranitar v1.14; no AMX). Ladder: Team S 129-121 (v0.4 151-99), Team A 128-122 (v0.4 110-140, stronger opponents), Mega Tyranitar Sand 57-39, cut short (v0.4 100-89). Versus: 42.3%, 35.3%, 43.8%, on average +3.9 ± 1.6 points on v0.4.
**v0.5.1** (v0.5 with memory of turn 1) passed the integrator's checks; first round, Team S: 136-114, performance 2060 ± 45 (v0.5 1959, v0.4 2083), 65-87 against the bot it was built for (v0.5 28-56, v0.4 67-41); Versus +1.2 ± 1.6 on v0.5. The integrator posts results on PR 3 (read them with `gh api`; no events arrive here).
**v0.5** (`nets/q128.bin`, a network of a new design, v0.3's settings) passed its tests and the integrator's checks. Its gain with AMX, which the ladder machine has, is small. Evidence and its weak spots: `results/v05/README.md`.
v0.3 has a rare Imprison fault (illegal answers), mended in v0.4.

## Versions
Network n122 = `nets/metagross.bin`, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`.

| Version | State | Commit | Settings, network | Evidence |
|---|---|---|---|---|
| v0.1 | replaced | `5950260a2` | n76 (that commit's `nets/metagross.bin`, sha256 `18508c494433755a99973e457ae4f0a5ce013b2ee6aebaf871a540ab0df0ea2c`) | first ladder test; `LOG.md` Dec 25 and Dec 26 |
| v0.2 | in play in best of three; replaced by v0.3 on the normal ladder | `7c52c5f27` | n122, likeliest move (floor=1), 2 s a move, no memory | first round 147-103 with Team S; `LOG.md`. Has the Commander fault (below) |
| v0.3 | replaced by v0.4 at 16:55 UTC Dec 30 | `54f7c92e6` | n122; closed sheets only: `MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1`, harness `mem=FILE:bk:own:`, its own memory file, starting empty; best of three stays on v0.2 | memory results below; [PR 3 comment](https://github.com/hanktwichell/stockvish/pull/3#issuecomment-8112121566) |
| v0.4 | replaced by v0.5 at 04:29 UTC Jan 1 | `ef59aac25` | v0.3's with `:pk=0.5` added to `MG_SET` (file `nets/picks.json`); closed sheets only; v0.3's memory file carries on | no harm shown: +0.8 [-4.4, +6.1] against v0.3 (`../results/ladder-model/README.md`); [PR 3 comment](https://github.com/hanktwichell/stockvish/pull/3#issuecomment-8227263681) |
| v0.5 | replaced by v0.5.1 at 18:44 UTC Jan 1 | `0d18ce284` | `nets/q128.bin`; closed sheets only: v0.3's `MG_SET`, no `pk`; the memory file carries on | 52.5% ± 1.3 against n122 at equal time without AMX, 51.0% ± 1.3 with; full time +5.2 [-0.1, +10.5] against v0.3 (`../results/v05/README.md`) |
| v0.5.1 | replaced by v0.6 at 08:37 UTC Jan 2 | `8b60c72b8` | v0.5's with `:open=1` added to `MG_SET` and player line `mem=FILE:bk:own:op:`; closed sheets only | +3.8 [-0.1, +7.8] against Salamence v1.3 on the same pairs, 51.9% ± 3.0 against v0.5 (`../exp/open/README.md`); [PR 3 comment](https://github.com/hanktwichell/stockvish/pull/3#issuecomment-8287644197) |
| v0.6 | in play on the normal ladder since 08:37 UTC Jan 2 | `5a9042b77` | v0.5.1's with `nets/q900.bin`; code unchanged; closed sheets only | 51.2% ± 0.9 against v0.5's network; full time +5.2 [+0.4, +9.9] against Salamence v1.3 (`../results/v06/README.md`); [PR 3 comment](https://github.com/hanktwichell/stockvish/pull/3#issuecomment-8298101332) |
| v1.0 | does not exist | - | passing `FINAL_TEST.md`, never run | - |

v0.x are ladder builds. "A candidate, not a version" in `../README.md` means the final test has not been passed.

v0.3 on the normal ladder (integrator, [PR 3](https://github.com/hanktwichell/stockvish/pull/3)): Team S 141-109 against stronger opponents than v0.2
met, +122 ± 74 rating points over v0.2; Team A Fake Out 130-120, -17 ± 80; Raichu-Y + Staraptor 136-114; Team A 154-97 (performance 1944; Team S 2083). Round 5 (Mega Salamence + Kingambit + Arcanine-Hisui) since 19:18 UTC Dec 29. It runs in Dragonite
v1.9's ladder program. The integrator reports a standing rule from the owner: a tested new version replaces the old one on its ladder without a separate
question; post commit, player line, settings and files on PR 3, and test with AMX (the ladder's machine has it since Dec 31) and without (Versus).

## Running now
Nothing. v0.6 is on the ladder, as the owner asked. Due on PR 3: its three Versus matches (13:00 to 14:00 UTC Jan 2) and its first ladder round, Team S, 250 games.
Next, not started: how v0.5.1 still loses to ladder bot `22b3cbbcee` (65-87; 71-27 against everyone else that round), from `ladder/logs` on main.

**How v0.5 came about** (user, Dec 30: go on after v0.4). The swap test named our network, value and first guesses together, as the gap to the newest engines ([`../exp/swap/README.md`](../exp/swap/README.md)).
Self-play on a larger scale: one round of 300,000 games, 50.3% ± 1.3, dropped ([`../exp/scale/README.md`](../exp/scale/README.md)). Both engines' networks on the same positions: at our size our value is as good as Salamence's, its wide network's is clearly better.
A network of double width and n122 trained on: both no better on unseen games, dropped. On Metagross's own games Salamence's wide network still judges better (-0.0111 ± 0.0035), so our network misses something.
The new design (`train/pairs.py`, `src/pairs.rs`) on 600,000 games is the first since n122 that plays better: 52.4% ± 1.3 at equal steps, 52.7% ± 1.8 at equal time once in 8-bit numbers.
User, Dec 31: "keep going until v0.5 is on the ladder": done. Also gained for v0.5: judging without matrix tiles 1.7 times as fast (`tile.rs`, `Mat::go`).

**Learning from ladder games** is finished ([`../exp/ladder/README.md`](../exp/ladder/README.md)): `nets/ladder.bin` failed its repeat and is off; the preview model (`pk=0.5`) is v0.4.

**Finished Dec 29-30:** the parts of the memory apart, nothing to change (`../results/memory/README.md`); a larger network taught the search's values, no closer to them, dropped; the network taught by the search's values, 50.3% ± 1.3, dropped (`../exp/distil/README.md`); expecting people's choices (`people=`), +1.6 ± 2.3 against ladder-like opponents, not shown, off (`../exp/people/README.md`); a better-weighed team preview (`share=1`), 50.4% ± 1.0 over 8,000 games, not shown, off (`../exp/preview/README.md`); memory on open sheets, not shown (-1.3 [-6.2, +3.5]); self-play from lost positions, dropped (`../exp/hard/README.md`).

## Next steps
1. The tests of `open=1`, then the answer on PR 3.
2. Finish round 3; `q900` at 0.3451 or lower plays `q128` (rule in `../exp/scale/README.md`), passed it becomes v0.6.
   Read the integrator's v0.5 results on PR 3.
3. Smaller: a longer match against Salamence v1.3 (does it catch up as it learns us?); re-measure `blind=0.3` at full time (the integrator's suggestion).

Waiting on others: the Commander patch (the owner of `engine/`); the exploiter limit (below, the owner).
The integrator is reached through pull request 3.

## Where the evidence stands
**Memory, closed sheets** (details and cautions in `../results/memory/README.md` and `../analysis/ladderbot/README.md`):

| Test | Result |
|---|---|
| Tyranitar v1.8, full time, returning teams | +7.1 [+1.7, +12.4], 233 shared pairs (under 600 games an arm) |
| Salamence v1.1, the same | **+9.3 [+3.8, +14.8]**, 300 shared pairs |
| Salamence v1.2 (remembers us), the same | **+8.3 [+3.1, +13.6]**, 300 shared pairs: 41.2% without, 49.5% with |
| Salamence v1.3 (remembers us), the same | **+8.5 [+3.2, +13.8]**, 300 shared pairs: 37.2% without, 45.7% with |
| Salamence v1.3, **open sheets** | -1.3 [-6.2, +3.5], 300 shared pairs: not shown |
| Dragonite v1.8, closed sheets | +1.1 [-4.4, +6.7], 263 shared pairs: not shown |
| Mirror on the strong ladder bot's teams, full time, with memory | 67.0% [63.5, 70.5], 300 pairs |
| Players never met | 51.2% [48.5, 53.8], 600 pairs, 400 steps: no harm seen |

**Against the v1.0 bar** (dev teams, full time): Dragonite 56.9% closed, 61.1% open; Tyranitar 60.0% closed, 61.8% open; Salamence v1.1 about
level (about 50.1% closed, 47 to 52% open): the main obstacle.

## Open questions and known faults
- **Bar 2 is not met**: the exploiter scores 57.5% ± 1.9, the limit is 55%. It comes from the owner's choice of likeliest-move play. The owner has
  to decide before the test starts: keep the play and change the limit, or a mix.
- `FINAL_TEST.md` is out of date and must be updated before a freeze: likeliest-move play, and the newest opponents on `main`
  (Salamence v1.4, Dragonite v1.9, Tyranitar v1.10 or v1.11). Changes are logged in `LOG.md`.
- Memory will help little in the final test: 125 teams, and memory is cleared every 50 pairs.
- v0.2 has the Commander fault (an illegal "pass" for a Tatsugiri whose Dondozo has left). Fixed in `54f7c92e6`; the shared tracker's repair is
  `../patches/engine-harness-commander.patch`, sent and waiting.
- With closed sheets the harness reads some moves at 2.1 to 2.2 s; the engine itself answers within 2 s (`LOG.md`, Dec 26).
- The belief is overconfident (items given 0.98 are true 81% of the time); honest chances did not win more games.
- No route to a stronger network is shown yet: larger networks, more inputs and two other kinds of self-play gave no gain (`LOG.md`).
- `nets/metagross.txt` quotes Dragonite closed as 58.8% (400 games); the later two-seed figure is 56.9% (800).
- `../../docs/WORKING_TOGETHER.md` (the integrator's) still names branch `claude/project-thread-2b542r`. All its commits are in
  `claude/nice-allen-92zq92` (checked Dec 27); work goes on here only.

## Only on this machine
| What | Size, how to make again |
|---|---|
| Match memory files (in the match output folders) | rebuilt only by replaying; the players in them are engines |
| `/home/user/w`: Showdown (`sd`), `book`, worktrees `d18`, `t18`, `s11`, `s12`, `s13` | about 5 minutes with `versus/setup.sh` |
| `/home/user/w/msrc` (worktree at `e635cc4bd`, used for the finished Tyranitar arm) | `git worktree add` at that commit, then build |
| `/home/user/w/ladderbot` | records already pushed |

Not on this machine and not in the repository: self-play games, training checkpoints beyond `nets/`, and `data/train_teams.txt`. `LOG.md` puts
them in the project's shared folder `/mnt/project-files/metagross/`, which is not mounted here; whether they still exist is not known.
`data/train_teams.txt` can be made again: `python3 exp/hard/teams.py data/train_teams.txt`.
Some swarm records exist only on their `claude/project-thread-*` branches (named in `LOG.md`).

## How to work on it
Needs x86 with AMX (`../match/mg.sh` refuses without it); used so far: 4 vCPUs, 16 GB, no GPU. Never run anything heavy beside a timed match.

- Build, in `metagross/`: `RUSTFLAGS="-C target-cpu=native" cargo build --release`.
- Opponents and Showdown, from the repository root:
  `bash versus/setup.sh /home/user/w d18=47d7aeb9d6e9f3bd6d0701ad46b700f07f3ea6a4 t18=dd98905115b9f663da342480fec3a6573dbe7c02 s11=58886938b`.
  If it fails at its last line (no engine argument): `npm ci` in `engine/harness`, and in `engine/`
  `node tools/held_book.js ../versus/results/teams.txt W/book/book.json` (`../analysis/README.md`).
- A match, in `metagross/`: `bash match/mg.sh /home/user/w mg d18 PAIRS OUT` (settings in the script's head). About 35 minutes for 1,200 quick
  games at 400 steps a move; full time against Salamence, about 250 games an hour.

## Rules the project keeps
- No conclusion from fewer than 600 games; 95% ranges over pairs.
- Edit only `metagross/`. A change in `engine/` goes to its owner as a patch.
- Each ladder build needs its own passed tests and the integrator's checks (standing rule above).

## What to read
- [`LOG.md`](LOG.md): every experiment, failures included.
- [`DECISIONS.md`](DECISIONS.md): what was decided, why, what was rejected.
- [`FINAL_TEST.md`](FINAL_TEST.md): the bar for v1.0 (out of date, see above).
- [`../results/memory/README.md`](../results/memory/README.md): memory against the release engines.
- [`../analysis/ladderbot/README.md`](../analysis/ladderbot/README.md): the strong ladder bot, returning opponents, strangers.
- [`../analysis/README.md`](../analysis/README.md): where we lose to Salamence; what closed sheets cost.
- [`../README.md`](../README.md): the source layout.
