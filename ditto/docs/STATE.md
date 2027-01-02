# Ditto: state

Updated: 2027-01-02 20:01 UTC
Branch: `claude/beautiful-ride-kkdkpy` · Folder: `ditto/` (singles in `ditto/singles/`) · Session: "Ditto engine manager"

## In short
Ditto is Stockvish's pair of players for Showdown's random formats, developed side by side: doubles (`gen9championsrandomdoublesbattle`, `ditto/`) and
singles (`gen9randombattle`, `ditto/singles/`); the goal is 2700 on the random battles ladder. In play: doubles 1.2 and singles 1.7.2, both on the account StockvishDitto.
Singles 1.7.2 has played on the ladder since 19:41 UTC Jan 2. 1.7 and 1.7.1 together: 269 games, 202-67, about 2296 +-50 (1.6's last: 2337 +-28).
Doubles development is on hold until Jan 3, 2027 (owner).
A rebuild of the singles engine, **Stockvish Zoroark** (goal 2800, owner, Jan 1), has its own session ("Stockvish Engine - Zoroark", branch `claude/stockvish-zoroark`, folder `zoroark/`), started by this one. Ditto singles goes on here.
1.7 is 1.6 + `mates=1` + the model of people at half strength. Running: a match for a mend of wrong guesses between formes that share a level, to become 1.7.3.

## Versions
| Version | State | Commit | Settings, networks (sha256) | Evidence |
|---|---|---|---|---|
| Doubles 1.2 | in play since 05:37 UTC Dec 27 | `9587e468a` | `eng:2000:cts:ad`, one core. `ditto/data/net.bin` `500258baa480c11dcaab303a7ee71e5e21459834e8ab3e872bd7a1fe48f84b2a`, `people.bin` `64f8d929c5bd51ef7c99211d849e74f570a7e178a05760135094df3265f3ecce` | v1.1 plus two mends; [LOG](LOG.md) |
| Doubles v1.1 | kept, to go back to | `c131faf7f` | as built at that commit | 119-81 against v1.0; [README](../README.md) |
| Singles 1.0 to 1.5 | ended on the ladder | 1.3 `476681597`, 1.4 `e76db8861`, 1.5 `37f5c79c8` | full rows (settings, hashes, evidence) in this file at `05b9a1172` and in [PLAN](../singles/PLAN.md) | ladder: 1.0 2306, 1.1 2287 +-30, 1.2 2232 +-42, 1.3 2332 +-28 (peak 2514), 1.4 2329 +-34, 1.5 2324 +-27 |
| Tried, not released (`h6`, `roll`, `h9`, `own.5`, model at `habit=1`) | failed their matches | | rows at `05b9a1172`; [PLAN](../singles/PLAN.md) | 49.2%, 40.4%, 49.9%, 49.2%, 46.9% against the version of the day |
| Singles 1.6 | ended; the one to go back to | `f31f1b824`; on main at `29e0938c9` | `mcts:steer=0.25:even=1:read=0.3:again=1:net=ditto/singles/data/net.bin:ms=2000`; `net.bin` (`m67`) `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907` | ladder, final: 592-246 in 838 games, performance 2337 +-28, peak 2496 |
| Singles 1.7 | ended on the ladder at 17:28 UTC Jan 2 | `d309d69de`; on main at `430854e15` | `mcts:steer=0.25:even=1:read=0.3:again=1:net=ditto/singles/data/net.bin:mates=1:folk=ditto/singles/data/folk.net:habit=0.5:rated=2300:ms=2000`; `net.bin` (`m67`, as 1.6) `2724e4c00684bdd19436779ba67d6e8efc6e2147373fe65d1022f5634a6e7907`; `folk.net` `3d8a0cf989cb4c1f86690251bdf017cadd2bb964c1e8da54bce9665812ea5360` | against people rated 2100+: +0.112 +-0.079 points a choice over 1.6 (13,065 choices; same games as the full-strength run, so not a second proof); against 1.6 at 0.6 s: 49.3% +-2.5 (1,256 games), level, a small loss not ruled out; local server: 18 games, 1,425 choices, none refused; `cargo test` passes. **A gain in games is not shown** ; ladder: 159-53 in 212 games, performance 2311 +-56, mean opponent 2104 |
| Singles 1.7.1 | ended on the ladder at 19:41 UTC Jan 2 | `b7fb773ff` | 1.7's spec and data files, new build (the Regenerator fault mended in `world.rs`) | `check_world`, 12,282 positions: wrong HP 480 before, 158 after; against 1.7: 50.5% +-2.9 (912 games), no gain claimed; `cargo test` clean; local server: 18 games, 1,258 choices, none refused or left to chance, six engines killed and replaced ; ladder: 43-14 in 57 games, 2237 +-106 |
| Singles 1.7.2 | in play since 19:41 UTC Jan 2 | `ca4569762`; on main at `bd1e70f14` | 1.7.1's settings and data files, new build (seven facts of rebuilt positions mended in `world.rs`) | against 1.7.1: 49.5% +-2.8 (1,020 games), passed its rule, no gain claimed; `cargo test` clean; local server: 18 games, 1,040 choices, none left to chance, six engines killed and replaced, 1 refused (a switch while trapped by Arena Trap) |
| Singles 1.7.3 | candidate; match running | `13787865e` (mend in `8935e1c97`) | 1.7.2's settings and data files; guesses keep to the forme shown (`guess.rs`, `unlike`) | `dealt.rs`: of 233,282 real Pokemon 1,055 showed something no dealt set has (99.5% fit); no gain claimed |

The integrator's session plays the ladder games, not this one.

## Running now
### 1. Singles: the match for the forme mend (`fm1.sh`)
- **Why**: the trapped-for-certain case was answered: positions are right (`settle()` applies trapping), the guess was wrong. Foe's sets were looked up by base species and level, so formes sharing a level mixed (Dugtrio got Alolan abilities, often no Arena Trap; also Exeggutor, Tauros, Rotom, Arceus, Ogerpon masks and others; some 3% of Pokemon, one team in six).
- **Command**: `bash ditto/singles/train/scripts/fm1.sh` ([fm1.sh](../singles/train/scripts/fm1.sh)): the mend against 1.7.2, 800 lines each, only games with such a Pokemon, seeds 22001-22004, one run of 6,600 s. Test build `arena25` ([fm1.patch](../singles/train/scripts/fm1.patch)).
- **Where and when**: this machine, four cores (nothing heavy beside it); started 19:33 UTC Jan 2, over about 21:25.
- **Output**: `sp/fm1.out` (ends "stopped: match over") in the lab folder, not pushed. **If cut off**: run it again from the start.
- **Rule, before its games** ([PLAN](../singles/PLAN.md), last section): taken unless the whole 95% range is below 50%; no gain claimed unless wholly above. Then `cargo test` and a clean local server run: **1.7.3**.

- **Ladder rule for 1.7**, set before: at 500 games (1.7 and its 1.7.x releases together) 1.6 goes back if the top of the performance range is below 2337. At 269 games the top is just above it. The integrator sends the figures at about 500.
- **Reading the foe's choices with the model of people is not built**: the foe's hidden sets are worth about 1.5 bits and about 9 points in all, and choices recover hundredths of a bit.
- **Next lever: none chosen.** Zoroark withdrew (20:00 UTC Jan 2) `room`'s figures, the 35.1% match of played-out choices and "wrong guesses of the sets are the cause": its rebuilt games kept no log. Guessing sets better is no longer thought a large lever, and played-out choices by searching players are open again.
  Zoroark repeats `room` (some 3 h) and the match (4 to 8 h) since 20:00; Ditto's choice waits on those. Ditto's own programs were checked and are not affected ([PLAN](../singles/PLAN.md), last section).

No doubles run is going. The helper session "Ditto doubles: test matches" (its own machine, no branch) has been told to hold: no doubles development until Jan 3, 2027 (owner, Dec 27). Doubles 1.2 stays on the ladder.

## Next steps
1. **Singles: read `fm1`** by its rule, then `cargo test` and the local server run, 1.7.3 to the integrator.
2. **Singles: apply the ladder rule** when the integrator sends 1.7's figures at about 500 games.
3. **Singles: choose the next lever** once Zoroark's repeats of `room` and the played-out match are read.
4. **Check whether the doubles engine has the same Regenerator fault, and the same mix-up of formes** (reading only until doubles resumes on Jan 3).
5. Doubles: `ditto/tools/same_answers.py` is on this branch but not on main; it goes along with the next doubles merge.
6. **Doubles: its own round 6**, not started; **on hold until Jan 3, 2027 (owner, Dec 27); may resume that day**. `n2.1000` (round 5's network) plays itself with the corrected damage estimates of
   `aea586db0`, about as many games, 400 steps on 60% of the decisions; trained on from it on those games. Rule set before: in Showdown against 1.2, sets hidden, 0.5 s a move,
   1,000 games; a new version only if the whole 95% interval is above 50% and there is no fault ([LOG](LOG.md)).
7. Doubles: look at the strong rival (another developer's bot) again at about 60 games against it (18-17 when last counted).

## Open questions and known faults
- **Answered**: 1.7.2's local run saw 40% given to switching while trapped (Arena Trap). The positions are right; guesses of the foe's sets mixed formes that share a level. Mended in `guess.rs`, not yet released (`fm1`).
- `h5` closed only an eighth of the gap to the search (103 squared points): on positions of `around` it is 7.2 points off the 100-line figures (`h3` 8.1). On `truth`'s positions 400 lines are 2.6 from 4,000, yet the search is some 13 off the truth ([PLAN](../singles/PLAN.md)).
- `h6` judged positions better than `h5` by both measures and did not play better (49.2% +-2.7). Likely `quick` games teach whole positions, not moves.
- Games played on by the policy alone misjudge moves (`roll`: 40.4% +-3.3), though their results come near the searched games' truth for a position as a whole (`truth3`). So `deeds`' readings, that neither the better judge nor more lines choose better included, are not to be relied on; only searched games and matches are.
- Time of a line: some 200 us, the network 170. The matrix routine now uses AVX-512 where present: 15 to 20% less a look, the same figures to the last bit, `cargo test` passes; no lever by itself.
- `h7` (40,000 more games between searching players) failed the judge; with `h4` that is twice: more games of this kind teach the network of this size nothing that shows.
- `h8` (128 wide, 3 layers) judges positions no better than `m67` (distance -1.0 +-6.5) and its policy is much better (-0.0198 +-0.0016); whether that wins games has not been matched; `h9`, trained on from it, is better on all three measures and played level (49.9% +-2.1), and 51.0% +-1.8 at equal lines: judgement as now measured is worth little in play against ourselves.
- Against people's real replies (`replies`, first run), being foreseen costs nothing that shows: people do not punish the likeliest choice.
- Nobody has modelled people yet: on 40,000 positions of people's games the policy loss is `people-h1` 1.5091, `m67` 1.5048, `h9` 1.5026 (within +-0.015), so the "people" foe of `replies` was no better a model of people than our own policy. Whether a real model of people helps is open; building it is Zoroark's work, not Ditto's ([PLAN](../singles/PLAN.md)). Zoroark's second model brought +0.256 +-0.120 points a choice over 1.6 by its account, below its bar of 0.3: no large lever, kept there as a small gain; no test of it by Ditto is needed.
- `own.5`: +0.1 points a choice by the replays did not outweigh what it may cost against ourselves (49.2% +-2.1, not told from nothing either way).
- No correction by kind of choice: fitted on `rep2` it brought +0.021 +-0.019 points a choice on `rep1` (0.1 asked); the leanings are real but too small to change choices.
- On the ladder machine the AVX-512 matrix routine brings no more lines (ratios 1.00 and 0.95).
- Round 8: `h4` failed the judge (result loss less `h3` -0.0006 +-0.0019, policy +0.0070 +-0.0012 on the four held-out files): no match. File by file against `h1` the policy still improves on the newest games, the judgement of positions does not ([PLAN](../singles/PLAN.md)).
- Ditto's own win estimate is honest against people (result less estimate -0.4 +-2.7 points, 1,265 ladder games of 1.1 to 1.3, [ladder_bias.py](../singles/train/scripts/ladder_bias.py)), and no kind of position stands out as misjudged; only the opponent's strength matters
  (+15 +-8 below 2100, -13 +-6 at 2400 and above). So there is no single kind of position to mend. This cannot show better choices that were missed.
- 1.3 ended at 2332 +-28 over 670 ladder games, above 1.1 (2287 +-30) and 1.2 (2232 +-42); its peak of 2514 is the highest of any version. 2700 is not near.
- 1.3's bad run of 18-32 on the ladder was followed by 98-89: chance, by all signs ([PLAN](../singles/PLAN.md)).
- `h2` (128 wide, 3 layers) failed its rule: result loss less `h1` -0.0001 +-0.0023 (policy -0.0113 +-0.0007) at some twice the cost. Size is not the lever with these games.
- `read=1` trusts the foe to choose as the engine does: on 19,545 people's replays (`read_people`) trust 1 is worse than none (+0.0106 +-0.0066 bits) and 0.3 best (-0.0067 +-0.0019). Small: it does not explain 1.2's ladder figures. `again=1` does not lean on how people choose.
- 1.2 on the ladder was 55 +-52 below 1.1 (other times, other opponents: a hint, not proof). At about the ladder's depth 1.3 then scored 53.5% +-3.2 against 1.1 (828 games, [50.3, 56.7]; two runs 56.9% and 50.0%, as far apart as chance does one time in thirty or so).
- The ladder's machine gives under half the lines of this one (1.3: 5,184 at 2 s there, 0.24 of 1.2's; here 0.18 at 0.3 s, so the match charged `h1` more than the ladder does). A network twice as dear as `h1` has some 2,500 there, below the 4,000 `regret` tried.
- Doubles round 5 (a deeper teacher) did not pass: `n2.1000` 52.9% +-3.2 against `data/net.bin` over 800 arena games ([49.7, 56.0]), so no Showdown match ([LOG](LOG.md)).
- **Singles 1.0 has a fault** (kept vectors mistaken for one another when place and Tera type cancel; [PLAN](../singles/PLAN.md), Dec 27). Mended in 1.1's code. It cost nothing that
  shows: r3 mended against r3 with the fault 50.0% +-2.9 (1,038 games).
- Doubles matches of Dec 25-26 between the then candidate and v1.1 had new damage estimates on one side only, so they are biased ([LOG](LOG.md)).
- Round 5: `f3b` against 1.1 at 0.15 s scored 51.3% +-2.8 (1,064 games, [48.5, 54.1]): not passed. Its policy is better, its judgement of positions is not ([PLAN](../singles/PLAN.md)).
  Less weight on the result did not help: `f3c` (lam 0.1) and `f3d` (lam 0) judged no better than `f2` on `g5-8`, so neither played.
- Round 6: `f4` (36,000 new games) foresaw held-out games better than `f2` (result -0.0034 +-0.0029, policy -0.037 +-0.001) and scored 48.6% +-2.8 against 1.1 (1,110 games, [45.8, 51.4]): not passed.
  Twice now more self-play of the same kind has given a network that foresees its own games better and plays no better.
- `train.py` printed held-out losses as means of batches, the short last batch counting as a full one (about 0.024 too high on `g5-8`, for all networks alike). Mended; older printed figures are not comparable.
- Speed: no lever for the small network (a look was about 45% of the time). For `h1`, AVX-512 arithmetic was tried: same figures, 268 ms a choice against 264, so it was taken out; the products are under half of the time and the rest is spread thin.
- What knowing the foe's sets is worth to 1.1's network (1,600 lines, against the usual guesses): everything of the Pokemon seen 59.0% +-3.7 (622 games), item and ability 54.2% +-3.5, moves 53.2% +-3.4;
  `read=1` alone 51.5% +-3.5, not told from nothing.
- Reading the foe's sets passed on its second test (1,600 lines: 51.3% +-0.8, about 9 rating points). Its first test failed at 0.15 s (49.2% +-2.8 over 1,072 games) under a rule that a thousand games
  fail one time in six even if the gain is real.
- People's ladder positions show no kind of position that `f2` misjudges, only that it is too sure for games between players who err more ([PLAN](../singles/PLAN.md); a coarse test). Long ladder games are no special weakness of 1.1.
- Search settings are settled for now: in `regret2` no `steer`'s range was wholly below 0.25's, so it stays; at most about 0.04 points a choice was to be had. 4,000 lines choose almost as well as 32,000 (0.03 +-0.06 points a choice).
- Singles with hidden sets gains little from longer search. A foe's Zoroark is taken for what it shows.
- The ladder client turns no battle timer on without a team preview (reported to the Dragonite session; whether mended is not known here).
- Strength against others is measured only by the ladder. 2700 is far: singles first place was 2478 on Dec 27.
- How many of 1.0's opponents were bots is not settled (the integrator counts 2 of 286 with the bot rank; an earlier count was 17 of the first 98).

## Only on this machine
| What | Size | How to make it again |
|---|---|---|
| (Not only here: `m67.pt`, `h9.pt`, `h9.bin` are pushed to `ditto/singles/data/seed/`, for Zoroark to start from) | 16 MB | |
| `/home/user/cache/sin`: `games.jsonl` and the people's policy `sp/people-h1.bin` (used by `replies`); `sp/rep1.*`, `sp/rep2.*`, `games15.jsonl`, `sp/eq9*.out`, `sp/mo1.out`, `sp/ma1.out`, `arena20`, `sp/rep*.kinds`, `sp/kinds.out`, `sp/rep3*`, `replies3`, `sp/sd21.out`, `sp/mf1.out`, `sp/mf2.out`, `sp/sd22.out`, `arena23`, `sp/rg1.out`, `sp/sd23.out`, `arena24`, `sp/rp1.out`, `sp/sd24.out`, `arena25`, `sp/fm1.out` (being made), the replay files `games*.jsonl` (the test build's patch is in the repository since `8e0b4931e`), `play21`, `arena22`, `kinds1` | not measured | replays are public; [PLAN](../singles/PLAN.md); `rep1`: two hours on 4 cores, `rep2`: three, `eq9`: two runs of 1 h 50 min |
| `/home/user/cache/sin/sp/f2.pt` (`f2.bin` is `net.bin` as of `1149bb506`, same weights) | 7 MB | training command in [PLAN](../singles/PLAN.md), "How `f1` and `f2` were made"; needs the games below |
| Same folder: other networks (r0-r3, k1, k2, f0, f1, s1, w1, b0-b2) | in the 8 GB | r3 and f2 are in the repository's history; the rest only by training again |
| Same folder: `f3a` to `f3d`, `f4` (none passed) | 7 MB each | [tr5.sh](../singles/train/scripts/tr5.sh), [tr5b.sh](../singles/train/scripts/tr5b.sh), [tr6.sh](../singles/train/scripts/tr6.sh); needs the games below |
| Same folder: self-play games g0-g8, and `a1-NN` (32 files of positions, four to five hours on 4 cores) | several GB | `selfplay`, as in [gen4.sh](../singles/train/scripts/gen4.sh), [gen5.sh](../singles/train/scripts/gen5.sh), [gen6.sh](../singles/train/scripts/gen6.sh), [gen7.sh](../singles/train/scripts/gen7.sh), [gen8.sh](../singles/train/scripts/gen8.sh); g4 (12,000 games) about 1 h 40 min on 4 cores, g5 (12,000) about 3 h, g6 (36,000) some hours, g1-g3 several hours. `.pr` files: `pairs`, minutes |
| `/home/user/cache/sin`: binaries, one-off scripts, ladder and local-server files | about 1 GB | builds from the branch; kept scripts are in [train/scripts](../singles/train/scripts/README.md) |
| `ditto/singles/target/release/pool-40000.bin`: the dealt teams 1.1 guesses from | 9 MB | made by the first run of the built program |
| Helper session's machine, `/home/user/ditto-nets/`: `n2.1000.bin`, `n2.1000.pt` (round 6 starts from it); .bin sha256 a032a8901d0c19feaeaeacde6a1863d8a9414fe711655dad8bd9e935818071b1, .pt 48f0e09a0e01e231b22e26d516a8f5c1451e15fc3787002e7cb9833fc07df66a; both also sent to the owner in that session | 2.2 MB | lost if that container goes; only by round 5 again (32,000 games and training, [LOG](LOG.md)) |
| `/home/user/cache/sin/sp/h2.pt`, `.bin`: not taken on | 6 MB each | [trh2.sh](../singles/train/scripts/trh2.sh), about 3 h on 4 cores; needs the games above |
| `/home/user/cache/sin/sp/h3.pt` (`h3.bin` is in the repository as `net.bin`, same weights); `h1.pt` (`h1.bin` is `net.bin` as of `476681597`) | 4 MB each | [trh3.sh](../singles/train/scripts/trh3.sh), about 25 min on 4 cores; needs the games above |
| `/home/user/cache/sin/sp/truth1.txt`, `.bin`, `.pr`: the positions `h5` is judged on; `h4` | small | `truth1` as in [PLAN](../singles/PLAN.md) and `pairs`; 6,300 s on 4 cores |
| `/home/user/cache/sin/sp/h5.pt` (`h5.bin`, `h5.keep.bin` are in the repository as `net.bin`) | 4 MB | `then5.sh` again, or the training step alone, about 1 hour, from `h3.pt` and the positions |
| `/home/user/cache/sin/sp/truth2.txt`, `.bin`; `truth3.*` | small | the commands in [PLAN](../singles/PLAN.md); about two hours and one hour on 4 cores |
| `/home/user/cache/sin/sp/q1-NN` (32 files of policy-only games) | several GB | `gen_quick.sh 01 32`, about 3 h 25 min on 4 cores |
| `/home/user/cache/sin/sp/h6.keep.bin` (= `h6.bin`), `h6.pt`: not taken on | 4 MB each | the training step of `then6.sh`, about an hour, from `h5.pt` and the games |
| `/home/user/cache/sin/deeds1.txt`, `.res` | small | `deeds1.sh 7000 20261`, two hours on 4 cores |
| `/home/user/cache/sin/mr1.out`, `arena17`, `play17` | small | `mr1.sh` again (some 2 h to the same stop); the binaries build from the branch |
| `/home/user/cache/sin/sp/g9-NN` (80 files of round 9) | 1.7 GB | `gen9.sh 01 80`, some 11 hours on 4 cores |
| `/home/user/cache/sin/sp/h7.*` (failed), `m67.pt` (`m67.bin` is in the repository as `net.bin`); `h8.*` (failed the judge); `h9.*`, `m89.*`, `n17.keep.bin` as they come | 4 MB a network of 1.6's size, more for the larger | `h7`: the training step of `then7.sh`; `m67`: `mean.py m67 h6 h7`; `h8`, `h9`: the training steps of `then8.sh`, `then9.sh`, some hours each |
| `/home/user/cache/rand`: doubles replays and lab files | 931 MB | from public replays |
| `/home/user/venv`: Python with PyTorch | 963 MB | install PyTorch and NumPy |
| `/home/user/smogon/pokemon-showdown`: public Showdown checkout, built (`54ec6f0`) | | clone and build |

## How to work on it
- Hardware here: 4 cores, 15 GB, no GPU. The machine restarted about 08:41 UTC Dec 27, 11:41 UTC Jan 1 and 17:49 UTC Jan 1 (down from 16:13); files were kept, running programs were not. A match with `ms=` needs an otherwise idle machine.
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
