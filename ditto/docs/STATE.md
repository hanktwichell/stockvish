# Ditto: state

Updated: 2026-12-27 20:40 UTC
Branch: `claude/beautiful-ride-kkdkpy` · Folder: `ditto/` (singles in `ditto/singles/`) · Session: "Ditto engine manager"

## In short
Ditto is Stockvish's pair of players for Showdown's random formats, developed side by side: doubles (`gen9championsrandomdoublesbattle`, `ditto/`) and
singles (`gen9randombattle`, `ditto/singles/`); the goal is 2700 on the random battles ladder. In play: doubles 1.2 and singles 1.1, both on the account StockvishDitto.
Singles 1.1 (the network sees damage and speed) has played on the ladder since 09:27 UTC Dec 27.
Rounds 5 and 6 of self-play gave no new version: 1.1 stays. Doubles development is on hold until Jan 3, 2027 (owner).
Running: a longer test of whether reading the foe's sets from turns gone by (`read=1:again=1`) gains with longer thinking. Next: its second half, then read both together.

## Versions
| Version | State | Commit | Settings, networks (sha256) | Evidence |
|---|---|---|---|---|
| Doubles 1.2 | in play since 05:37 UTC Dec 27 | `9587e468a` | `eng:2000:cts:ad`, one core. `ditto/data/net.bin` `500258baa480c11dcaab303a7ee71e5e21459834e8ab3e872bd7a1fe48f84b2a`, `people.bin` `64f8d929c5bd51ef7c99211d849e74f570a7e178a05760135094df3265f3ecce` | v1.1 plus two mends; [LOG](LOG.md) |
| Doubles v1.1 | kept, to go back to | `c131faf7f` | as built at that commit | 119-81 against v1.0; [README](../README.md) |
| Singles 1.0 | ended on the ladder; build and network kept by the integrator | `d8b468a36`, on main at `0a6b672f` | `mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000`; network r3 (that file as of this commit) `7fc2fcc0e47824308ac461fb06e8135faaf12fd6eab94a52fb22bb933e6111b7` | Final: 286 games, 187-99, Elo 2306; [end of PLAN](../singles/PLAN.md) |
| Singles 1.1 | in play since 09:27 UTC Dec 27; ladder games without limit | built from `df56bfe21` (plays as `5ba2fc209`) | same spec; `ditto/singles/data/net.bin` (f2) `9f835ab1bbc81271e3d095303a67cd7e659ec956fe41a691d7d78c5b11201708` | 53.1% +-2.6 over 1,088 games against 1.0; clean local server run. Ladder, first 194 games (16:02 UTC): 122-72, performance 2297 +-53, then 2306, peak 2421; [PLAN](../singles/PLAN.md) |

The integrator's session plays the ladder games, not this one.

## Running now
### 1. Singles: does reading the foe's sets gain with longer thinking? First half
- **Why**: `again=1` ([replay.rs](../singles/src/replay.rs)) replays each turn gone by with each set a foe's Pokemon may have and weighs the sets by damage seen and who moved first. It passed at 400 lines
  (51.4% +-0.9, 9,958 games) and not at 0.15 s (49.2% +-2.8, 1,072 games). A new question with its own games: none of those count.
- **Command**: from `/home/user/cache/sin`, with `X=mcts:steer=0.25:even=1:iters=1600:net=sp/f2.bin` ([vsl.sh](../singles/train/scripts/vsl.sh)):
  first half `./vsl.sh ./arena15 $X:read=1:again=1 $X 8700 6000 4 > sp/long1.txt` (seeds 8701-8704); second half, **started by hand after it**,
  `./vsl.sh ./arena15 $X:read=1:again=1 $X 8800 6000 4 > sp/long2.txt` (seeds 8801-8804).
- **Where and when**: this machine; first half started 20:40 UTC Dec 27, 6,000 s, end about 22:20; the second takes as long.
- **Output**: `sp/long1.txt`, `sp/long2.txt` in the lab folder, one line each at the end; not pushed. **If cut off**: that half starts again from nothing.
- **Rule, set beforehand**: read once, when both halves are done (some 10,000 games). If the whole 95% interval is above 50% and the local server run is clean: 1.2. Else the reading stays off,
  and is not tried again without a change to it. No added games.

No doubles run is going. The helper session "Ditto doubles: test matches" (its own machine, no branch) has been told to hold: no doubles development until Jan 3, 2027 (owner, Dec 27). Doubles 1.2 stays on the ladder.

## Next steps
1. **Singles: when the first half ends, start the second.** Do not judge the first half alone.
2. **Singles: read both together** by the rule, record it in PLAN; if passed, the local server run. No round 7 of self-play of the same kind.
3. Singles: look at 1.1's ladder losses when the integrator sends figures (planned at 200 new games, then every 500; 194 at 16:02 UTC).
4. **Doubles: its own round 6**, not started; **on hold until Jan 3, 2027 (owner, Dec 27)**. `n2.1000` (round 5's network) plays itself with the corrected damage estimates of
   `aea586db0`, about as many games, 400 steps on 60% of the decisions; trained on from it on those games. Rule set before: in Showdown against 1.2, sets hidden, 0.5 s a move,
   1,000 games; a new version only if the whole 95% interval is above 50% and there is no fault ([LOG](LOG.md)).
5. Doubles: look at the strong rival (another developer's bot) again at about 60 games against it (18-17 when last counted).

## Open questions and known faults
- Doubles round 5 (a deeper teacher) did not pass: `n2.1000` 52.9% +-3.2 against `data/net.bin` over 800 arena games ([49.7, 56.0]), so no Showdown match ([LOG](LOG.md)).
- **Singles 1.0 has a fault** (kept vectors mistaken for one another when place and Tera type cancel; [PLAN](../singles/PLAN.md), Dec 27). Mended in 1.1's code. It cost nothing that
  shows: r3 mended against r3 with the fault 50.0% +-2.9 (1,038 games).
- Doubles matches of Dec 25-26 between the then candidate and v1.1 had new damage estimates on one side only, so they are biased ([LOG](LOG.md)).
- Round 5: `f3b` against 1.1 at 0.15 s scored 51.3% +-2.8 (1,064 games, [48.5, 54.1]): not passed. Its policy is better, its judgement of positions is not ([PLAN](../singles/PLAN.md)).
  Less weight on the result did not help: `f3c` (lam 0.1) and `f3d` (lam 0) judged no better than `f2` on `g5-8`, so neither played.
- Round 6: `f4` (36,000 new games) foresaw held-out games better than `f2` (result -0.0034 +-0.0029, policy -0.037 +-0.001) and scored 48.6% +-2.8 against 1.1 (1,110 games, [45.8, 51.4]): not passed.
  Twice now more self-play of the same kind has given a network that foresees its own games better and plays no better.
- `train.py` printed held-out losses as means of batches, the short last batch counting as a full one (about 0.024 too high on `g5-8`, for all networks alike). Mended; older printed figures are not comparable.
- Speed is no lever now: a look with its facts is about 45% of the time, so at best some 1.4 times as fast, worth under one point. Work on it is dropped.
- What knowing the foe's sets is worth to 1.1's network (1,600 lines, against the usual guesses): everything of the Pokemon seen 59.0% +-3.7 (622 games), item and ability 54.2% +-3.5, moves 53.2% +-3.4;
  `read=1` alone 51.5% +-3.5, not told from nothing.
- Reading the foe's sets, first test: stage (a) 51.4% +-0.9 (passed), stage (b) 49.2% +-2.8: not passed, though both together are 51.2% +-0.9. The rule was a poor one (a thousand games fail it
  one time in six even if the gain is real).
- Singles with hidden sets gains little from longer search; no remedy tried has shown a gain. A foe's Zoroark is taken for what it shows.
- The ladder client turns no battle timer on without a team preview (reported to the Dragonite session; whether mended is not known here).
- Strength against others is measured only by the ladder. 2700 is far: singles first place was 2478 on Dec 27.
- How many of 1.0's opponents were bots is not settled (the integrator counts 2 of 286 with the bot rank; an earlier count was 17 of the first 98).

## Only on this machine
| What | Size | How to make it again |
|---|---|---|
| `/home/user/cache/sin/sp/f2.pt` (`f2.bin` is in the repository as `net.bin`, same weights) | 7 MB | training command in [PLAN](../singles/PLAN.md), "How `f1` and `f2` were made"; needs the games below |
| Same folder: other networks (r0-r3, k1, k2, f0, f1, s1, w1, b0-b2) | in the 8 GB | r3 and f2 are in the repository (r3 in its history); the rest only by training again |
| Same folder: `f3a` to `f3d`, `f4` (none passed) | 7 MB each | [tr5.sh](../singles/train/scripts/tr5.sh), [tr5b.sh](../singles/train/scripts/tr5b.sh), [tr6.sh](../singles/train/scripts/tr6.sh); needs the games below |
| Same folder: self-play games g0-g6 | several GB | `selfplay`, as in [gen4.sh](../singles/train/scripts/gen4.sh), [gen5.sh](../singles/train/scripts/gen5.sh), [gen6.sh](../singles/train/scripts/gen6.sh); g4 (12,000 games) about 1 h 40 min on 4 cores, g5 (12,000) about 3 h, g6 (36,000) some hours, g1-g3 several hours. `.pr` files: `pairs`, minutes |
| `/home/user/cache/sin`: binaries, one-off scripts, ladder and local-server files | about 1 GB | builds from the branch; kept scripts are in [train/scripts](../singles/train/scripts/README.md) |
| `ditto/singles/target/release/pool-40000.bin`: the dealt teams 1.1 guesses from | 9 MB | made by the first run of the built program |
| Helper session's machine, `/home/user/ditto-nets/`: `n2.1000.bin`, `n2.1000.pt` (round 6 starts from it); .bin sha256 a032a8901d0c19feaeaeacde6a1863d8a9414fe711655dad8bd9e935818071b1, .pt 48f0e09a0e01e231b22e26d516a8f5c1451e15fc3787002e7cb9833fc07df66a; both also sent to the owner in that session | 2.2 MB | lost if that container goes; only by round 5 again (32,000 games and training, [LOG](LOG.md)) |
| `/home/user/cache/rand`: doubles replays and lab files | 931 MB | from public replays |
| `/home/user/venv`: Python with PyTorch | 963 MB | install PyTorch and NumPy |
| `/home/user/smogon/pokemon-showdown`: public Showdown checkout, built (`54ec6f0`) | | clone and build |

## How to work on it
- Hardware here: 4 cores, 15 GB, no GPU. The machine restarted about 08:41 UTC Dec 27; files were kept. A match with `ms=` needs an otherwise idle machine.
- Build: `cargo build --release` in `ditto/` and in `ditto/singles/`; tests `cargo test --release` in each.
- Doubles in Showdown, from the repository root, on a checkout whose generator matches the table ([README](../README.md)):
  `VGC_FORMAT=gen9championsrandomdoublesbattle node engine/harness/battle.js --p1 eng:1000:cts:ad:path=$PWD/ditto/target/release/ditto --p2 heuristic --games 40 --teams TEAMS`
- Singles match, from `ditto/singles/`: `target/release/arena A B PAIRS THREADS SEED [SECONDS]`; in Showdown, sets hidden: `tools/match.js` (`SHOWDOWN_DIR` set).
- Singles on a server: `PILOTS_MODULE=$PWD/ditto/singles/tools/pilot.cjs node engine/harness/ladder.js --format gen9randombattle --player pilot:SPEC ...`; local runs: [sd.sh](../singles/train/scripts/sd.sh) (one machine's paths).

## What to read
- [singles/PLAN.md](../singles/PLAN.md): singles plan and every result.
- [LOG.md](LOG.md): doubles log, failures included.
- [DECISIONS.md](DECISIONS.md): what is decided and why.
- [README.md](../README.md): doubles design, results, how to run.
- [singles/train/scripts/README.md](../singles/train/scripts/README.md): lab scripts.
- [train/from_dragonite/README.md](../train/from_dragonite/README.md): early doubles networks, replay lists, ideas not tried.
- [docs/WORKING_TOGETHER.md](../../docs/WORKING_TOGETHER.md): branches, version numbers, rules between sessions.
