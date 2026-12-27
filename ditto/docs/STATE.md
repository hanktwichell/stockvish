# Ditto: state

Updated: 2026-12-27 08:00 UTC
Branch: `claude/beautiful-ride-kkdkpy` · Folder: `ditto/` (singles in `ditto/singles/`) · Session: "Ditto engine manager"

## In short
Ditto is Stockvish's pair of players for Showdown's random formats, developed side by side: doubles (`gen9championsrandomdoublesbattle`, `ditto/`) and
singles (`gen9randombattle`, `ditto/singles/`); the goal is 2700 on the random battles ladder. In play: doubles 1.2 and singles 1.0, both on the account StockvishDitto.
Being tried: a singles network with damage and speed facts (`f2`) for 1.1, and a doubles network from a fifth round of self-play.
Next: read both matches by the rules below.

## Versions
| Version | State | Commit | Settings, networks (sha256) | Evidence |
|---|---|---|---|---|
| Doubles 1.2 | in play since 05:37 UTC Dec 27 | `9587e468a` | `eng:2000:cts:ad`, one core. `ditto/data/net.bin` `500258baa480c11dcaab303a7ee71e5e21459834e8ab3e872bd7a1fe48f84b2a`, `people.bin` `64f8d929c5bd51ef7c99211d849e74f570a7e178a05760135094df3265f3ecce` | v1.1 plus two mends; [LOG](LOG.md) |
| Doubles v1.1 | kept, to go back to | `c131faf7f` | as built at that commit | 119-81 against v1.0; [README](../README.md) |
| Singles 1.0 | in play; ladder games without limit | `d8b468a36`, on main at `0a6b672f` | `mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000`; network r3 `7fc2fcc0e47824308ac461fb06e8135faaf12fd6eab94a52fb22bb933e6111b7` | Recorded as ditto-singles-1.0. First 100 games 79-20; 146-70 at 07:35 UTC Dec 27; [PLAN](../singles/PLAN.md) |
| Singles 1.1 | candidate, not passed | engine `9e74708a9` | `f2.bin` `9f835ab1bbc81271e3d095303a67cd7e659ec956fe41a691d7d78c5b11201708`, not in the repository | match 1 below |

The integrator's session plays the ladder games, not this one.

## Running now
### 1. Singles deciding match: `f2` against 1.0 as it plays
- **Command**: `cd /home/user/cache/sin; ./vs.sh ./arena13 mcts:steer=0.25:even=1:net=sp/f2.bin:ms=150 mcts:steer=0.25:even=1:net=sp/r3weak.bin:ms=150 8100 3000 4`
  ([vs.sh](../singles/train/scripts/vs.sh): four processes, seeds 8101-8104, each stops starting new pairs after 1,000 pairs or 3,000 s).
- **Built from**: the arena at `9e74708a9` plus a scratch switch, not committed: a network file with "weak" in its name uses 1.0's faulty key. So `r3weak.bin` (same bytes as r3) is 1.0 as it plays.
- **Where and when**: this machine, four cores; processes started 07:21:58 UTC Dec 27 (seen in `ps` at 07:59), end about 08:15.
- **Output**: one line at the end, in the session only; not a file, not pushed.
- **Rule, set beforehand**: singles 1.1 if the whole 95% interval is above 50% and a run on a local Showdown server is clean (18 games or so, three at once, 2 s a move:
  nothing refused, no fallback). Else 1.0 stays, and the mended key goes on with the next version.
- **If cut off**: starts again from nothing.

### 2. Doubles, training round 5
- **Where**: helper session "Ditto doubles: test matches", its own machine, no branch. The owner approved it in that session.
- **Self-play**: 32,000 games of `1c38369dd` with `data/net.bin`, 400 steps a searched turn, `full=0.3`, `other=data/people.bin`, 16 parts of 2,000, seeds 9101-9116,
  teams from seed 8801 (match teams seed 8802). Begun about 06:56 UTC Dec 27, about 2 to 2.25 h.
- **Training**: `big:64:2:2` from `data/net.bin`, `--td 0.8`, one game in 20 held out; the network with the lowest held-out sum of win-chance and policy loss.
- **Rule, set beforehand**: arena, sets open, 0.25 s a turn, 800 games against `data/net.bin`; if the whole 95% interval is above 50%, 600 games in Showdown, sets hidden,
  1 s a move, against v1.1; a new version only if that interval too is wholly above 50%. No added games.
- **Output**: nothing pushed. Its progress could not be checked from here. **If cut off**: not known to resume; begin again from the figures above.

## Next steps
1. **Singles: read match 1.** If passed: copy `f2.bin` to `ditto/singles/data/net.bin`, `ditto/singles/VERSION` to 1.1 (`tools/pilot.cjs` then gives ditto-singles-1.1),
   do the local server run, and send the integrator: commit, exact spec, match, fault-free run, one sentence for the owner, version. The local run needs a new build of
   `play`: the old one the scripts point to cannot read a network with the facts.
2. Singles: a new round of self-play with the facts network, since the saved games came from the older one.
3. Singles: make a look at a position cheaper (12.5 us against 4 on unrelated positions; about 1.7 times the time a move).
4. Singles: a fresh engine's first move after a reconnect takes long (16 s seen once on the ladder; a new engine deals its guesses first).
5. Singles: look at new ladder losses when the integrator sends figures (at 200 new games, then every 500).
6. **Doubles: read match 2** by its rule.
7. Doubles: the corrected damage estimates of `aea586db0` come back only with a network trained on them.
8. Doubles: look at the strong rival (another developer's bot) again at about 60 games against it (18-17 when last counted).

## Open questions and known faults
- **Singles 1.0 has a fault** (kept vectors mistaken for one another when place and Tera type cancel; [PLAN](../singles/PLAN.md), Dec 27). Mended in `net.rs` at `9e74708a9`, so a build of the
  branch's head is not 1.0 as it plays. PLAN planned a match of r3 mended against r3 as it is, to see what it costs: no result is recorded.
- Doubles matches of Dec 25-26 between the then candidate and v1.1 had new damage estimates on one side only, so they are biased ([LOG](LOG.md)).
- Singles with hidden sets gains little from longer search; no remedy tried has shown a gain. A foe's Zoroark is taken for what it shows.
- The ladder client turns no battle timer on without a team preview (reported to the Dragonite session; whether mended is not known here).
- Strength against others is measured only by the ladder. 2700 is far: singles first place was 2478 on Dec 27.

## Only on this machine
| What | Size | How to make it again |
|---|---|---|
| `/home/user/cache/sin/sp`: `f2.pt`, `f2.bin` (the ones that matter) | 7 MB each | `ditto/singles/train/train.py` with `--pair 32`: `f1` (one pass over rounds 2 and 3 from scratch), then two passes over rounds 1 to 4 ([PLAN](../singles/PLAN.md)). Exact command not saved; needs the games below |
| Same folder: other networks (r0-r3, k1, k2, f0, f1, s1, w1, b0-b2) | in the 8 GB | r3 is in the repository; the rest only by training again |
| Same folder: self-play games g0-g4 | several GB | `selfplay`, as in [gen4.sh](../singles/train/scripts/gen4.sh); g4 (12,000 games) about 1 h 40 min on 4 cores, g1-g3 several hours. `.pr` files: `pairs`, minutes |
| `/home/user/cache/sin`: binaries, one-off scripts, ladder and local-server files | about 1 GB | builds from the branch; kept scripts are in [train/scripts](../singles/train/scripts/README.md) |
| `/home/user/cache/rand`: doubles replays and lab files | 931 MB | from public replays |
| `/home/user/venv`: Python with PyTorch | 963 MB | install PyTorch and NumPy |
| `/home/user/smogon/pokemon-showdown`: public Showdown checkout, built (`54ec6f0`) | | clone and build |

## How to work on it
- Hardware here: 4 cores, 15 GB, no GPU. A match with `ms=` needs an otherwise idle machine.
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
