# Tyranitar: state

Updated: 2027-01-01 21:04 UTC
Branch: `claude/bold-fermat-k1jrsz` · Folder: `tyranitar/` · Session: "Tyranitar" · GitHub says the repository moved to `hanktwichell/stockvish` (old address still pushes)

## In short
Tyranitar is the second engine, written from scratch; the owner's brief is strength through team-building stat-point spreads tuned to the
changing metagame, and to be stronger than Dragonite. **v1.14.0 is on both ladders since 2026-12-31 04:07 UTC** (refitted ladder predictors, sent
by an owner's exception), merged to `main`. **v1.15 is authorised and started**
(owner, about 18:00 Dec 31: beating Salamence v1.7).

## Versions
| Version | State | Commit | Settings, networks | Evidence |
|---|---|---|---|---|
| v1.14.0 | **live on both ladders** (best of three 04:07, normal 04:08 Dec 31); owner's exception. `S/te42` | `fa6ba893b`, merged to `main` as `7d2fe15bf` | v1.13's code with four refitted predictors; settings and memory files as v1.13 | 391-409 (48.9% ± 3.5) against v1.13: failed condition 1; rivals within the error |
| v1.13.0 | replaced by v1.14 on both ladders. `S/te41` | `b259b8a74` (`main`: `8c0ebfd11`) | v1.12 with `data/moves.net` embedded, `see=6`, `first=24` | 865-735 (54.1% ± 2.4, z 3.25) against v1.12 at 2 s |
| v1.12.0 | replaced on both ladders by v1.13 | `fb5280ef8` (`main`: `c4cf797ed`) | ladder settings below | [PLAYER.md](PLAYER.md), v1.12 |
| `cand13` | **failed and dropped**, not sent; the number v1.13 goes to the next engine version that passes | none (not pushed) | see [DECISIONS.md](DECISIONS.md) | 798-802 against v1.12 at 2 s a move |
| `cand14` | second v1.13 candidate, **failed and dropped** (03:13 Dec 29), not sent | none (not pushed) | v1.12 with the move search's trust 0.5 -> 1.5 | 763-837 (47.7% ± 2.4) against v1.12 at 2 s |

Ladder settings, v1.13 and v1.14 as v1.12 (`FILE` is the memory file, `.../` the build folder):
- Normal ladder: `eng:2000:cts:pv=7500:ad:mem=FILE:mw=0.9/4:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95`
- Best of three (open sheets): `eng:2000:ots:pv=7500:ad:mem=FILE:mw=0.9/4/0.35:own:op:tp:path=.../tyranitar-engine`, env `TYR_TRUST=0.9/0.02/0.05/0.95 TYR_TURN=0.95 TYR_LADDER=open`
- Teams (Integrator), v1.14 normal ladder, 250 games each: Team S (`t-00`), then `t-garchompz-floette`, `team-01`, `t-03`.

Network files, start of each sha256. **The branch's `tyranitar/data/` now holds `cand17`'s four refitted predictors** (`376dcc5e9`, not released);
v1.13.0 is `b259b8a74`. v1.13.0: `judge.net` 0c12c9cc8949, `brief.net` 1bf971739ac8, `value.net` a3f7e6e1ea54, `ladder.net` 01dfa0f797fa,
`ladder.picks` 0a6907721090, `open.net` b02574c922f6, `open.picks` e33c50cdfb17, `moves.net` 2c72c70def1c. `cand17`: `ladder.net` 68a03ee7a761,
`ladder.picks` 6e12217a8683, `open.net` 63b2a643b9a5, `open.picks` d9a990dfc576, the rest as v1.13.0.

## Running now
**v1.15, goal: beat Salamence v1.7** (side goal: learn new ladder opponents faster). v1.7 = `a8775b4bb`: v1.6 with Garchomp's `r8` as battle network
(`salamence/nets/v17-battle.bin`, sha256 `dcc70495`; 51.5% ± 0.65 over v1.6's network in their simulator).
- **Tried and dropped** (numbers in [DECISIONS.md](DECISIONS.md)): judge and move-network refits from their data (screens 48.6 and 48.2% ± 3.1 against v1.14: lower log
  loss again didn't win games); swap matches did not show the gap in the turns. v1.14 stays on both ladders.
- **Preview is NOT the main loss** (`S/w19/pre.sh`, ended 05:23: recorded fours and leads replayed, same player both sides, everything known, 100 ms a move; share
  won by Salamence's picks, our player / theirs): hidden **53.0 / 50.7 ± 2.1** (together 51.9 ± 1.5; match 54.6), open **50.0 / 50.0 ± 2.2** (match 53.4). None
  visible with open sheets, about 2 of 4.6 points with hidden. The match beyond the picks, +2.8 ± 2.4 hidden, +3.4 ± 2.5 open, is lost after preview: in the turns,
  or through what each remembers or guesses. The turn-1 win-chance hint was misleading. Caveat: fast games with everything known.
- **The combined player, the v1.15 candidate `S/cb18`: FAILED pass-rule part 1, dropped, not sent** (ended about 15:36 Jan 1; both engines' mixes averaged, Salamence
  v1.7's search inside the ladder program). Against v1.14, complete games at 2 s: **797.0 of 1,600 = 49.8% ± 2.5, z -0.15** (open 48.6%, hidden 51.0%, 800 each,
  0 faults). Not above half, so no 3,200 extension. The arena total (52.56% ± 2.16; everything known, same random fours) did not carry over; the difference is
  itself within chance. **The question to the owner about shipping Salamence's program is withdrawn.** `tyranitar/tools/second.patch` stays only as a record.
- **Where their edge may lie:** with everything known, same random fours, 2 s, their network search WITHOUT its people predictor scored 51.5% ± 3.1 against v1.14
  (`S/w18/mv.txt`), near even, yet 53.4 to 54.6 at Versus. So: its people predictor and habits, preview (about 1.5 points, hidden sheets, within error) or hidden
  information. Versus's rounds 1-5 against 6-10 show no growing memory gain.
- **Predictor diagnosis done** (`S/w19/who.sh`, ended 17:50 Jan 1; same 800 games as `mv.txt`, their people predictor and habits on): **48.5% ± 3.0** for Salamence,
  against 51.5 ± 3.1 off: **no sign the predictor is the source of its edge.** Caveats: this run had no AMX, `mv.txt` probably had; no memory of earlier games here.
- **Full games without memory** (`S/w20/all.sh`, ended about 21:00 Jan 1; Salamence v1.7 built from `a8775b4bb`, 100 tournament teams, 2 s): v1.14 open 379/800
  (**47.4% ± 3.5**), hidden 363/800 (**45.4% ± 3.5**), together 742/1,600 = **46.4% ± 2.5**, no faults. Same loss as at Versus (46.6 open, 45.4 hidden), so memory of
  earlier games and the teams don't explain it: by the rule it lies in **preview or hidden information**. **This is now the home test for v1.15 candidates against
  Salamence v1.7** (same seeds 171000/172000; v1.14's arm is the baseline; `python3 S/w20/tot.py`).
- **Running since about 21:05:** `bash S/w20/pre.sh`, ends about 22:10: those games' picks replayed with the same player both sides, everything known, 100 ms, twice with
  each engine. Marker `pre.done`; read with `cd S/w20; python3 read.py`. It measures how much preview explains (on Versus's games: hidden 1.9 ± 1.5 points, open
  0.0 ± 1.6). Run nothing heavy beside it.
- **v1.15's pass rule:** as v1.13's with v1.14 (`S/te42`) to beat: z >= 2.80 over 1,600 games at 2 s, or z >= 1.977 over 3,200; no worse against Salamence
  v1.0 and Dragonite v1.7 on the same games; unit tests; 420-game safety run. The ladder route (ladder evidence plus at least 50% in 800 ladder-setup games) stays.
- **v1.14 sent and live** (final build and the Integrator's checks passed; also sent to Versus) by the owner's exception to condition 1, not a pass ("yes, send v1.14 if
  the final build passes"). The Integrator sends figures at 250 games a round: relay them to the owner. It suggests sending a refit near a round's end.
**v1.14 on the ladder** (Integrator). Round 1, Team S (15:42 Dec 31): **145-105**, opponents 2090, performance **2151 ± 45**, peak 2309, no fault (v1.13 with
it 149-102, v1.12 159-92, v1.9 176-75; `ladder_fit`: v1.14 minus v1.13 +24 ± 70, minus v1.12 +10 ± 87). Round 2, Floette + Garchomp-Z: **139-112**, opponents
2018, performance 2059 ± 46, peak 2163, 12 opponents; `ladder_fit` -14 ± 82 vs v1.13, -147 ± 91 vs v1.12 (counts games, not opponents; few opponents; from
19:56 on a new machine with AMX, about twice the searches). Round 3, Team A (original spreads): **133-117**, opponents 2057, performance 2084 ± 46, peak 2266,
12 opponents (top four 80% of games), no faults; v1.12 with it 155-95 (1858, 1951 ± 46); `ladder_fit` v1.14 minus v1.12 +66 ± 89 (not settled). Also reported:
Dragonite v1.14.1 128-122 (1994 ± 45), Metagross v0.4 110-140 (1920 ± 47). Round 4, Team A-Volcarona (`t-03`, final): **155-95**, opponents 2002, performance
2094 ± 46, peak 2210, 11 opponents; v1.12 with it 130-120 (1941 ± 46); `ladder_fit` v1.14 +15 ± 95 over v1.12, not proven. Round 5 (Mega Floette Goodstuff with
Kingambit, our spreads) started about 20:42 Jan 1.
**No ladder gain shown.**
**v1.14 in Versus's matches** (reported 13:57 UTC Dec 31; no faults; our score, v1.13's in the same pairing in brackets):

| against | open (2,025 games) | hidden (2,250) |
|---|---|---|
| Salamence v1.6 | 48.2 (48.8) | 48.0 (47.8) |
| Dragonite v1.14.1 / v1.15 | v1.14.1: 49.5 (49.3) | v1.15: 55.6 (58.2) |
| Metagross v0.3 / v0.4 | v0.3: 54.1 (55.5) | v0.4: 59.6 (56.8) |

Each difference ± 2.6 to 2.9, mean -0.2: **v1.14 is level with v1.13 against engines**; the feared one-point loss didn't show. Elo 1909 ± 23 (v1.13
now 1910 ± 22). Tables: `versus/results/tyranitar34` to `38`, `metagross18`, `19`.
- **Dragonite v1.16, final** (no faults): hidden 1,098-1,152, **48.8% ± 2.1** (v1.14 against v1.15: 55.6); open 923-1,102, **45.6% ± 1.9**, sets 305-370.
  Versus says v1.16 leaves every choice to Salamence v1.7's program, so in effect this measures us against Salamence v1.7. v1.14 against Dragonite v1.17, hidden (final): 1,101-1,149, **48.9% ± 2.1**, Elo 1909 ± 22 (`tyranitar42`, on Versus's branch). Metagross v0.5 hidden (final): 1,265-985, **56.2% ± 2.3** (v0.4: 59.6), Elo 1901 ± 21, no AMX, no trouble (`metagross27`, branch `claude/optimistic-fermi-8y2jab`).
- **Salamence v1.7, final** (no faults, without AMX; `tyranitar40`, `41`): hidden 1,021-1,229, **45.4% ± 2.0** (v1.6: 48.0); open 944-1,081, **46.6% ± 2.2**
  (v1.6: 48.2), sets 299-376; Elo 1911 ± 22. Versus: the hidden drop from v1.6 is within chance. **v1.15 needs about 4 points to draw level.** If the new networks
  win but v1.15 still trails, a possible next place to look is preview or hidden information (not shown).
**Match settings** (Versus's): `TYR_TRUST=0.3/0.05/0.5/0.95` for open sheets, `0.65/0.05/0.2/0.95` for hidden; `TYR_TURN` and `TYR_LADDER` unset.
## Next steps
The owner's authorisation: **v1.15** ("yes, start on v1.15 with beating Salamence v1.7"); sending it to the Integrator and laddering follow the standing rules.
**Ladders (owner, Dec 29):** every new version that passes and is merged replaces the previous one on **both** ladders at once, no waiting for a
250-game round and no separate yes; after v1.14 too. The Integrator confirmed: after our checks and its own. Same pass rules as before
([DECISIONS.md](DECISIONS.md)) unless others are announced before the first result.

1. v1.15: no candidate now; read the preview replay in `S/w20` (Running now). Relay ladder rounds and the rest of Versus's new matches.
   Side goal: learn a new opponent quickly (daily refits, stronger learning from earlier games against the same account). Report known and new opponents
   separately in every refit test. Also: measuring the best-of-three gain. Tell the owner that hidden sets were dropped, if not yet told.
2. Follow the ladder. Still wanted: why gains in our tests don't show there.
3. Open: likeliest pick at preview (best of three); open sheets against engines. Longer thinking and memory gain nothing measurable on ladder turns
   (`S/v13/head.txt`). Ideas: predictors for new opponents, a shared memory, why we use Protect less.

## Open questions and known faults
- **Waits for the owner, via the Integrator:** whether to correct the live opponent memory files after an old memory bug. Don't touch them until then.
- Against Salamence v1.6 (Versus) v1.14 scores 48.2% open and 48.0% hidden, about level with v1.13. v1.12's suspected drop against Salamence from v1.11 is not confirmed.
- `a_long_game` is sensitive to load: it gives 300 ms of clock time and failed twice for the Integrator at lowest priority on a crowded machine; it passed at normal priority. Fixed (3 s; checks unchanged); the repository's test now has the fix.
- "errors" in some runs are refused Protects under a hidden Imprison: harmless. Stale predictors lose value within days.

## Only on this machine
`S` = `/tmp/claude-0/s/709236539211/scratchpad`. Sizes by `du` on 2026-12-27.

| What | Size | To make again |
|---|---|---|
| `S/exp13`, `S/exp14`: **not pushed**, the failed `cand13`'s and `cand14`'s source and builds (`cand14`: `trust: 1.5` in `choose_worlds`); `exp13/head`: `replies_h` | 25 MB for `exp13` when last measured | source only by writing it again |
| `S/exp15/tyranitar`: `cand15`'s source (now on the branch); build `S/cand15`; `S/v11/go15.sh`, `S/v13/match15.py`, `q15.sh`, `pass.py`, `final.sh`; `S/te41` | size not measured | from `c9c32516a`: embed `moves.net`, `see: 6, first: 24` |
| `S/w18`: `jr.net`, `js.net`, `mr.net`, `label_net`, `panel18`, arena (`root/`, `tgt/`, incl. `rows.rs` with the judgement output), scripts (`judge18.py`), `*.pos`, results; `S/w14/root/.../label_net.rs`. **None pushed** | `lad.pos` 0.6 GB, others not measured | `fit.sh`, `real.sh` (training positions; `a.rows` was deleted); swaps and screens about 2.5 h each |
| `S/w19`: `pre.sh`, `blend.sh`, `who.sh`, `picks.py`, `read.py`, `panel19`, `panelb` (the averaged player), copies of Versus's records, picks, results | small (tens of MB) | records: `versus/results/tyranitar40`, `41`; the arena's `PICKS` and `blend` modes only by writing them again |
| `S/cb18`: the dropped candidate's build | 31 MB | `tyranitar/tools/second.patch`, then rebuild |
| `S/w20`: Salamence v1.7 build, `all.sh`, `one.sh`, `tot.py`, `pre.sh`, `read.py`, match parts `m/` | size not measured | build from `a8775b4bb`; matches about 2.5 h |
| `S/w17`: ladder rows for the refit check (made from public ladder games; may hold players' names, never commit) | size not measured | `go*.sh`, `fit*.sh`, `real.sh`, `ship.sh`, `queue.sh`, `own.sh`, `ship2.sh`, `final.sh`, `b3/` (replays, holds players' names) and the new networks, with `S/tgt12`'s `decisions` and `picks` |
| `S/w16`: private harness copy, `patch.py`, `p2.py`, `run*.sh`, `read.py`, `guess*.js`, `prior.js`, outputs `m/`; `S/tz1e` | size not measured | `patch.py` and small edits on a copy of `engine/harness`; `tz1e` from `804102837` |
| `S/w15`: lesson rows `s1.rows`, networks `b1.net`, `q1.net`, `big.py`, `gen.sh`, `ceil.sh`, copies of `moves` and `regret`, `r1.sh`, `r2.sh`, `m1.sh`, `m2.sh` and outputs; `S/exp16`: their build | about 0.4 GB | rows: about 1 h with `src/bin/moves.rs` (seed 101) |
| `S/w14`: judge comparison (`versus_net.rs`, **not in the repository**) and the `split*.sh`, `hn*.sh`, `leaks*` diagnostics and `go14.sh`, `match14.py`, `swap*.sh` with their patched arena (the `:other` and `stray` work; `panel15`, `panel16`, `pol/`) | size not measured | scripts described under Running now or in DECISIONS.md; code only by writing it again |
| `S/w13`: team fields, the dropped candidate teams, screen and confirmation scripts and results; `root/tyranitar` holds the dropped `mend.rs` | size not measured | `w13/tm.sh`, `run3.sh`, `read3.py`; `mend.rs` only by writing it again |
| `S/v13`: newest games' rows (`new`, `rows`), judge positions, judges `j*.net`, match scripts | over 665 MB | games from public ladder logs; time to remake not recorded |
| `S/lad`, `S/lad2`: ladder games as training rows | 1.4 GB, 744 MB | as for `S/v12/g`; time not recorded |
| `S/v12/g`: training rows (about 18 million numbers) | 1.8 GB | about 15 min: `tools/ladder_decisions.js`, `engine/tools/logs/ingest.js`, `ladder/`'s `decisions` (from `fb5280ef8` on) |
| `S/v12/pk`: preview rows and fitted picks | 258 MB | about 15 min, the same with `PREVIEW=BOOK.json`, then `picks` and `tools/picks.py` |
| `S/v12/b3`: best-of-three replays and rows | in `S/v12` (3.4 GB in all) | download again (under an hour of requests); holds players' names, never commit |
| `S/book.json`: real tournament teams, used for `tp=` and `PREVIEW` | 0.65 MB | how it was made is not recorded here |
| `S/v9/recteams.txt`: 100 tournament teams for matches | 92 KB | not recorded here |
| Self-play positions for the judge: `S/v11/g`, `S/v11/vs` (`S/op/tr*.pos` were deleted on Dec 27 for disk space) | 6.5 + 7.8 GB | **can't be made again cheaply** (days of compute); `judge.net` itself is in `tyranitar/data` |
| Match scripts `S/v11/*.sh`, `S/v12/*.sh`; safety-check scripts `S/ready` | small (`ready` 195 MB with logs) | write again from [PLAYER.md](PLAYER.md) |
| Engine builds `S/te*` (`te42` = v1.14.0, `te41` = v1.13.0, `te40` = v1.12.0 merged build, `te36` = v1.11, `te28` = v1.10), 660 MB together; `S/de7` (Dragonite v1.7), `S/sal` (Salamence v1.0) | 16 MB, 136 MB | rebuild from the commits |

## How to work on it
**Disk nearly full (4.4 GB free at 23:18 Dec 31). Never run a bare `git fetch` or `git fetch origin`** (whole history; an interrupted one left 2.9 GB); only
`git fetch origin main`.
Machine used: 4 cores, 15 GB. Timed matches need it alone, 4 games at a time. Showdown checkout: `/home/user/smogon/pokemon-showdown`.
```bash
cargo build --release --manifest-path tyranitar/Cargo.toml
cargo build --release --manifest-path tyranitar/ladder/Cargo.toml
cargo test --release --manifest-path tyranitar/Cargo.toml
```

A ladder-setup match between two builds, from `engine/` (A = new, B = baseline, each `path=` a script that exports `TYR_TURN=0.95` and runs its build):

```bash
SHOWDOWN_DIR=... TYR_TRUST=0.9/0.02/0.05/0.95 node harness/battle.js \
  --p1 'eng:2000:cts:pv=7500:ad:mw=0.9/4:own:op:tp:mem=A.mem:path=A.sh' --p2 'eng:2000:cts:pv=7500:ad:mw=0.9/4:own:op:tp:mem=B.mem:path=B.sh' \
  --teams ../versus/results/teams.txt --games 50 --seed 98501 --jobs 1 --json --logs LOGS > out.json
```
For open sheets use `ots`, `mw=0.9/4/0.35`, `TYR_LADDER=open` (v1.12 on), and seeds 98001 up. `ownall.sh` runs 8 such chunks of 50 for each, 4 at once.

## What to read
- [PLAYER.md](PLAYER.md): every version of the player, with evidence and what was tried and left out.
- [../README.md](../README.md): what Tyranitar is, the spread optimizer and its commands. [METHOD.md](METHOD.md), [RESULTS.md](RESULTS.md): how the spread tuning works and its results. `tyranitar/ladder/src/main.rs`, top comment: the protocol and the `TYR_*` variables. [DECISIONS.md](DECISIONS.md): what was decided and why. `ladder/versions.json` on `main`: what ran on the ladder and when. Branch `session-notes/tyranitar-v1.4-to-v1.6`, `docs/sessions/`: an older session's summary (2026-12-24, partly overtaken).
