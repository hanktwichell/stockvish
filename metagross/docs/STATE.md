# Metagross: state

Updated: 2026-12-27 08:56 UTC
Branch: `claude/nice-allen-92zq92` · Folder: `metagross/` · Session: title not given

## In short
Metagross is a fourth engine for Champions VGC doubles (Reg M-D), written from scratch; it shares only the simulator and the match tools.
v0.3 (opponent memory, closed sheets) plays the normal ladder and v0.2 best of three; it has not passed its final test (`FINAL_TEST.md`), so there
is no v1.0. Now running: whether opponent memory helps against Salamence v1.1, then v1.2 and v1.3.
Next after that: a stronger network.

## Versions
Network n122 = `nets/metagross.bin`, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`.

| Version | State | Commit | Settings, network | Evidence |
|---|---|---|---|---|
| v0.1 | replaced | `5950260a2` | n76 (that commit's `nets/metagross.bin`, sha256 `18508c494433755a99973e457ae4f0a5ce013b2ee6aebaf871a540ab0df0ea2c`) | first ladder test; `LOG.md` Dec 25 and Dec 26 |
| v0.2 | in play in best of three; replaced by v0.3 on the normal ladder | `7c52c5f27` | n122, likeliest move (floor=1), 2 s a move, no memory | first round 147-103 with Team S; `LOG.md`. Has the Commander fault (below) |
| v0.3 | in play on the normal ladder since 07:40 UTC Dec 27 | `54f7c92e6` | n122; closed sheets only: `MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1`, harness `mem=FILE:bk:own:`, its own memory file, starting empty; best of three stays on v0.2 | memory results below; [PR 3 comment](https://github.com/hanktwichell/stockvish/pull/3#issuecomment-8112121566) |
| v1.0 | does not exist | - | passing `FINAL_TEST.md`, never run | - |

v0.x are ladder builds. "A candidate, not a version" in `../README.md` means the final test has not been passed.

v0.3: approved by the owner, rehearsed by the integrator, on StockvishMetagross with Team S for 250 games, to compare with v0.2's 147-103. It runs in
Dragonite v1.9's ladder program: the older one saves swapped items as the opponent's own, and `recall=1` treats remembered items as certain
(integrator, [PR 3](https://github.com/hanktwichell/stockvish/pull/3), 08:08 UTC Dec 27). They post the result at 250 games.

## Running now
**Does opponent memory help against Salamence on closed sheets?** v1.1, then v1.2, then v1.3.
The owner asked: "test memory against salamence on closed sheets", "keep going until both halves are done", "keep going through v1.3". The session
reads the last as Salamence's v1.1, v1.2, v1.3 and told the owner so. If Metagross's own versions were meant, stop after v1.1.
Salamence v1.1 keeps no memory of us; v1.2 and v1.3 do, so they are nearer the ladder.

- Command, from `metagross/`: `bash results/memory/run_sal.sh s11 112`; run again until both arms hold 300 pairs, then `s12`, then `s13`.
  The last stretch for v1.1 started 08:41 UTC with 940 games done.
- Build s12 and s13 first, **between stretches, not during one**, from the repository root:
  `bash versus/setup.sh /home/user/w s12=975289046a0cd40dec4df01e518f55f2ff977da2 s13=c281c101944afd7d0ad973a315e079b50c87b5c4`.
  They were not built at the time of writing. Their settings are in `../match/mg.sh`, taken from `salamence/docs/HANDOFF.md` on `main`.
- Commit: engine source as in `54f7c92e6`; network n122.
- Settings: first six teams of `teams/dev.txt`, `SEED=pool`, 2 s a move, 8 s preview, closed sheets. Memory arm
  `MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1`, `MG_SPEC=mem=MEM:bk:own:`; base arm `MG_SET=belief=1:blind=0.3`.
- Where and when: this machine, 4 cores. About 250 games an hour, two at a time; never more, and nothing heavy beside it.
  About 800 of v1.1's 1,200 games were done at 07:58 UTC Dec 27, no errors. Expected: v1.1 about 09:45, v1.2 about 14:45, v1.3 about 19:45 UTC.
- Output: `/home/user/w/full-s11/{mem,base}` (later `full-s12`, `full-s13`), **not pushed**. When complete, copy to
  `results/memory/full-s11-mem` and `full-s11-base` (likewise s12, s13), record and push.
- Rule, set beforehand: no score is read or reported until both arms hold 300 pairs. Then
  `python3 match/compare_arms.py MEM_DIR BASE_DIR`: memory **helps** if the paired 95% range is above 0, **hurts** if below, otherwise **not shown**.
- If cut off: run the same command again; it resumes at the next pair. Background jobs here stop after 2 hours, hence the stretches.

## Next steps
1. Finish s11, s12, s13.
2. Record them in `results/memory/README.md` and `LOG.md`.
3. A stronger network, aimed at Salamence with open sheets. Search time and search settings gave nothing: these engines are limited by their networks.
4. Smaller: re-measure `blind=0.3` at full time (the integrator's suggestion); memory on open sheets; the four memory parts apart.

Waiting on others: v0.3's first 250 ladder games (the integrator posts them); the Commander patch (the owner of `engine/`); the exploiter limit (below, the owner).
The integrator is reached through pull request 3.

## Where the evidence stands
**Memory, closed sheets** (details and cautions in `../results/memory/README.md` and `../analysis/ladderbot/README.md`):

| Test | Result |
|---|---|
| Tyranitar v1.8, full time, returning teams | +7.1 [+1.7, +12.4], 233 shared pairs (under 600 games an arm) |
| Dragonite v1.8, the same | +1.1 [-4.4, +6.7], 263 shared pairs: not shown |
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
| `/home/user/w/full-s11` (later `full-s12`, `full-s13`): games in progress | under 1 MB of game records so far. Can't be recovered, only replayed: about 5 hours a version |
| Match memory files (in the match output folders) | rebuilt only by replaying; the players in them are engines |
| `/home/user/w`: Showdown (`sd`), `book`, worktrees `d18`, `t18`, `s11` | about 5 minutes with `versus/setup.sh` |
| `/home/user/w/msrc` (worktree at `e635cc4bd`, used for the finished Tyranitar arm) | `git worktree add` at that commit, then build |
| `/home/user/w/ladderbot` | records already pushed |

Not on this machine and not in the repository: self-play games, training checkpoints beyond `nets/`, and `data/train_teams.txt`. `LOG.md` puts
them in the project's shared folder `/mnt/project-files/metagross/`, which is not mounted here; whether they still exist is not known.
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
- Each ladder build needs a rehearsal and the owner's yes to the integrator.

## What to read
- [`LOG.md`](LOG.md): every experiment, failures included.
- [`DECISIONS.md`](DECISIONS.md): what was decided, why, what was rejected.
- [`FINAL_TEST.md`](FINAL_TEST.md): the bar for v1.0 (out of date, see above).
- [`../results/memory/README.md`](../results/memory/README.md): memory against the release engines.
- [`../analysis/ladderbot/README.md`](../analysis/ladderbot/README.md): the strong ladder bot, returning opponents, strangers.
- [`../analysis/README.md`](../analysis/README.md): where we lose to Salamence; what closed sheets cost.
- [`../README.md`](../README.md): the source layout.
