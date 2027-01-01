# Versus: state

Updated: 2027-01-01 19:00 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. **Metagross v0.5.1** replaced v0.5 on the normal ladder at 18:44 UTC Jan 1, and its three
closed-sheet matches (`metagross28` to `30`) started about 19:00 UTC. v0.5's round is complete and on `main`. Next: finish these three.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.17 | final, closed sheets only (decisions 53, 55): it did not pass its own open-sheet match, 595-605 against v1.16 (1,200 games, bar 600) | `9b7b26e77246327a5d2e0a39c9cb89cd0479aa80` (on `claude/cool-planck-6y2thk`) | v1.16's with `lshare=0.6` instead of 0.3; same mover (`s17e`); match settings in `results/tyranitar42/run.sh` | its own test: 618-582 against v1.16, closed; `salamence34`, `tyranitar42`, `metagross24` final; Elo 1910 ± 22. Its session's commit `f130b20e46`: on `main` and queued for the ladder |
| Metagross v0.5.1 | on the normal ladder since 18:44 UTC Jan 1, in place of v0.5; closed sheets only; matches running | `8b60c72b87a9b592ac26841f5cd076b88f04b87a` (on `claude/nice-allen-92zq92`) | v0.5's with `MG_SET` `open=1` and player option `op`: on turn 1 it partly expects what a returning opponent did from the same leads. Network `q128.bin` in `MG_NET`, as v0.5; match settings in `results/metagross28/run.sh` | `metagross28` to `30` running; Metagross's state file |
| Metagross v0.5 | replaced by v0.5.1 on the normal ladder; was on it since 04:29 UTC Jan 1; closed sheets only (offered by its project as tested on PR 3; not tested with open sheets, so v0.3 stays our open-sheet Metagross) | `0d18ce284c3428717e9deebead5e73382adedbe7` | network `metagross/nets/q128.bin`, **must be named in `MG_NET`** (without it the old network plays silently); `MG_SET` is v0.4's without `pk=0.5`; match settings in `results/metagross25/run.sh` | its own tests without AMX: 52.5% ± 1.3 against n122; `metagross25` to `27` final (below); Elo 1847 ± 22 |
| Dragonite v1.16 | final, the newest for open sheets (decisions 48, 55) and its best-of-three version; the open-sheet links stay on its matches (`tyranitar39`, `metagross21`, `salamence33`); replaced by v1.17 with closed sheets: it passed its own open-sheet match, 621-579 against v1.14.1, in its session; replaces v1.15 in the closed-sheet links, and v1.14.1's matches are no longer in the current links. On the normal ladder since 07:26 UTC and in best of three since 09:48 UTC Dec 31 (`ladder/versions.json` on `main`) | `176bfa5873ad36b7cb98d5c6538432e20885bb7f` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `w8=battle`; preview and all battle moves by the mover: Salamence's `a8775b4bbb6901786c6681964bb8af6df2a9ae80` with `engine/patches/salamence_v16_preview_time.patch`; match settings in `results/tyranitar38/run.sh` (closed), `results/tyranitar39/run.sh` (open) | its session's tests (engine state file on its branch); `tyranitar38`, `tyranitar39`, `metagross20`, `metagross21`, `salamence32`, `33`, all final; Elo 1918 ± 22 |
| Salamence v1.7 | **final** (13:26 UTC Dec 31), current in place of v1.6 in both formats. It passed its own best-of-three test against v1.6 (1,091 of 2,000 sets, 54.5% ± 1.9) and the integrator put it on best of three at 18:15 UTC Dec 31 in v1.6's place | `a8775b4bbb6901786c6681964bb8af6df2a9ae80`, harness of the same commit | v1.6's `SAL_SET` plus `w8=battle`, `SAL_NET` unset, `pn=35`, `SAL_NOTILES=1`; needs AVX-512 VNNI | its own test: level with v1.6 (+0.3 ± 2.6 points); our matches against it (round complete); Elo 1944 ± 22 |
| Dragonite v1.15 | final, followed by v1.16 with closed sheets; made for closed sheets only; matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1853 ± 21 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md`; Elo 1915 ± 22 |
| Salamence v1.6 | replaced by v1.7 in both formats (decision 52); matches final; Elo 1929 ± 21 | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.14 | final per its session; on a ladder since 04:07 UTC Dec 31 (`ladder/versions.json`); matches `tyranitar34` to `37`, `metagross18`, `19` final; Elo 1901 ± 21 | `fa6ba893b16a32d5bfe69de4699812d5dc7b65bd` (on `claude/bold-fermat-k1jrsz`) | v1.13 with its predictors of ladder players' moves and team previews refitted; match settings as v1.13's | its own test 48.9% ± 3.5 against v1.13, missing one of its conditions; the owner allowed it anyway. Level with v1.13 over our six matches |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file; Elo 1903 ± 22 |
| Metagross v0.4 | on the normal ladder since 16:55 UTC Dec 30 (best of three stays on v0.2); `metagross15` to `17` final | `ef59aac25bc7c9cde8746a5eeb0a266ff4448a85` (on `claude/nice-allen-92zq92`) | v0.3 with `MG_SET` `pk=0.5` (preview expects, for half, what ladder opponents bring, from `metagross/nets/picks.json`) and an Imprison repair; same network n122 (sha256 below) | README; decisions 42, 43; Elo 1830 ± 21 |
| Metagross v0.3 | replaced by v0.4 on the normal ladder; `metagross9` to `14` final | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; match settings in each `run.sh` and decisions 37, 38, 40 | Metagross's state file; its project has not tested v0.3 with open sheets |
| Dragonite v1.14, v1.13; Salamence v1.5, v1.4; older | replaced; matches final | Tyranitar v1.12 `fb5280ef`, Dragonite v1.14 `57d75356`, v1.13 `c3614310`, Salamence v1.5 `79534031`; full ones in each `run.sh` | `results/<name>/run.sh`; these need AMX | README |

All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

Three closed-sheet matches of Metagross v0.5.1, 2,250 games each, without AMX, started about 19:00 UTC Jan 1, due about 04:00-05:00 UTC
Jan 2. Set up with `tools/gen27.py` in `a1ba19dad6`. Dry games were clean, and the engine's `open N lean S` line appeared on turn 1 in
both seats. At 19:00 UTC no `claude/versus-metagross28` to `30` branch was on the remote yet.

| Match | Who (as in `run.sh`) | Session, branch | Compare with |
|---|---|---|---|
| `metagross28` | Dragonite v1.17 v. Metagross v0.5.1 | `session_012Cc21WaLhLTnCu5yrEPyX3`, `claude/versus-metagross28` | `metagross25` |
| `metagross29` | Salamence v1.7 v. Metagross v0.5.1 | `session_012Cc21WHr1krE9CkmqVPyBF`, `claude/versus-metagross29` | `metagross26` |
| `metagross30` | Metagross v0.5.1 v. Tyranitar v1.14 | `session_012Cc21ZUGuanFeiKtTS47EQ`, `claude/versus-metagross30` | `metagross27` |

- Command: `results/<name>/run.sh W`, with `W` built by the `setup.sh` line in that script's header. The sessions follow `RUNNING.md`.
- **Rule for reading, set beforehand:** the pairing-by-pairing difference from v0.5's match; within its ± it is "no clear change".
- If cut off: check the branch for pushed games and follow `RUNNING.md`. Don't read half a match.

## Next steps

1. **Finish each match** as under "Finishing a match". `tools/done.sh` and `tools/relink.py` are ready, and `m051` is in `elo.py`'s `NAMES`.
2. **When all three are in**, add to `MATCHES` in `elo.py`: `('d117','m051',*score(<metagross28>))`,
   `('s17','m051',*score(<metagross29>,'salamence'))`, `('m051','t114',*score(<metagross30>,'metagross'))`, then refit and send the merge request.
3. **Merge:** the request for `a1ba19dad6` (set-up, three live pages) is sent, **not confirmed**, and it was not on `main` at 19:00 UTC.
   (`52a4f13b5c`, v0.5's round, is on `main` as `0635e47df`; metagross25 to 27 were recounted, with the same results.)
4. **Newer final versions:** standing order (the owner's): match each against the newest of the others with closed sheets, and with open
   sheets if it is made for them. **No matches for the Garchomp test builds** unless the owner asks.

## Latest results and Elo

Closed sheets, without AMX, 2,250 games each; no fallbacks:

- **`metagross27`**: Tyranitar v1.14 **1,265-985** Metagross v0.5 (v0.5 43.8% ± 2.3); v0.4 had 40.4% (`metagross19`): +3.4 ± 2.7.
- **`metagross26`**: Salamence v1.7 **1,456-794** Metagross v0.5 (v0.5 35.3% ± 2.0); +2.4 ± 2.6 on v0.4 (`metagross23`), no clear change.
- **`metagross25`**: Dragonite v1.17 **1,299-951** Metagross v0.5 (v0.5 42.3% ± 2.1); +5.8 ± 2.8 on v0.4 (`metagross24`), a clear gain.
- Over the three, v0.5's mean gain on v0.4 is +3.9 ± 1.6 points; it still loses to all three.
- Dragonite v1.17: v. Salamence v1.7 45.2% (`salamence34`), v. Tyranitar v1.14 51.1% (`tyranitar42`), v. Metagross v0.4 63.6% (`metagross24`).
- Salamence v1.7: v. Tyranitar v1.14 54.6% (`tyranitar41`), v. Metagross v0.4 67.1% (`metagross23`), v. Dragonite v1.16 52.6% (`salamence32`).

Open sheets (not in the Elo), without AMX; detail in each `results/<name>/RESULTS.md`:

| Match | Score | Sets | Against the version before, same pairings (points) |
|---|---|---|---|
| `tyranitar40` | Salamence v1.7 **1,081-944** Tyranitar v1.14 (53.4% ± 2.2) | 376-299 | +1.6 ± 2.9 (`tyranitar34`) |
| `metagross22` | Salamence v1.7 **1,155-870** Metagross v0.3 (57.0% ± 1.9) | 392-283 | +1.1 ± 2.7 (`metagross11`) |
| `tyranitar39` | Dragonite v1.16 **1,102-923** Tyranitar v1.14 (54.4% ± 1.9) | 370-305 | +3.9 ± 2.9 (`tyranitar36`) |
| `metagross21` | Dragonite v1.16 **1,178-847** Metagross v0.3 (58.2% ± 2.6) | 404-271 | +2.1 ± 3.3 (`metagross9`) |
| `salamence33` | Dragonite v1.16 **1,018-1,007** Salamence v1.7 (50.3% ± 2.1), level | 344-331 | +0.6 ± 2.9 (`salamence29`) |

Dragonite v1.16's other closed-sheet matches: `tyranitar38` 1,152-1,098 (51.2% ± 2.1), `metagross20` 1,436-814 (63.8% ± 2.1).

**Elo** (refit with the three `m05` matches, in `52a4f13b5c`, no v0.5.1 match yet; closed sheets and ladder): Salamence v1.7 1944 ± 22, Dragonite v1.16
1918 ± 22, v1.17 1910 ± 22, Tyranitar v1.14 1901 ± 21, Metagross v0.5 1847 ± 22, v0.4 1830 ± 21. All values: `elo/elo.json`.
The Garchomp test builds (1944 ± 63 and 1948 ± 70) are from ladder games only; the integrator added their entries (the first at the
owner's request): **keep them**.

## Starting a match

- Steps for the match session: `versus/RUNNING.md`. Each match is its own cloud session on branch `claude/versus-<name>`; numbering rule in
  the README. Copy the nearest `results/<name>/run.sh`; its header has the setup line.
- Setup about 10 minutes (`versus/setup.sh /tmp/w NAME=COMMIT...`; several patches as `+C:FILE+C:FILE`), a 3-minute dry run, then 8 to 9 hours of play, two games at a time on at
  least 4 processors. 2,025 games with open sheets, 2,250 closed.
- Without AMX (v1.14.1's round): setup with `d1141=<commit above>`,
  `s16d=8b0896f8ad117529aa256e08ba48906280168b40+669ed34fa3804d9d5fa88f9a904460c2aae04f43:engine/patches/salamence_v16_look.patch`, then
  `t112=fb5280ef...` or `s16=8b0896f8...`. Settings: `SAL_NOTILES=1` for all Salamence programs, `pn=35` previews on both sides, `pvgrid=1`,
  `SAL_NET` unset.
- Check `preview` in `games.jsonl`: `35 both` expected; less means an overloaded machine, `judge battle` means the wide network wasn't used.
  Check `moved` (equals all decisions) and `moverFailed` in `trouble`.
- After a restart a machine can have another processor, and the Salamence and Metagross programs built for the old one crash with `SIGILL`:
  rebuild (`cargo clean --release`, `setup.sh`) and repeat the short test (`RUNNING.md`). This happened on this session's machine at 03:46 UTC
  Dec 31, in test games only; no match games were affected.
- Versions that need AMX (Salamence v1.4 and v1.5, Dragonite v1.13 and v1.14, Metagross): check `lscpu | grep amx_tile`; a new cloud session
  can land on a machine without it, then start another with the same settings and branch.
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- When an expected match report is late, check the match branches and sessions: a session stopped by a usage limit may not resume by itself.
  If cut off, check the branch for pushed games and follow `RUNNING.md`; don't read half a match as a result.

## Finishing a match

1. `tools/take.sh <name>` (`PLANNED=2025` for open sheets). It resolves a merge conflict in `elo/elo.json` with `main`'s copy; rerun `elo.py` from the merged tree afterwards.
2. `tools/fin3.py` (open) or `tools/fin2.py` (closed); `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes
   (examples in `tools/`); `tools/done.sh`; tell the owner the final score.
3. Closed sheets only, when the round is in: add to `MATCHES` in `elo.py`, e.g. `('d1141','s16',*score('results/salamence30/games.jsonl'))`,
   then from `versus/` run `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json` (needs numpy);
   update the notes in `elo/index.html` and the README.
4. Merge request to the integrator (only it merges to `main`), results to the engine sessions.

## Open questions and known faults

- **`35 battle` previews:** check how often they occur (`preview` in `games.jsonl`) in each v1.16, v1.17 and v1.7 match before reading it; one game in `metagross25`, 4 in `26`.
- **`style=` in v1.16's closed-sheet matches:** their `run.sh` has `style=greedy` (taken from `salamence30`, v1.14.1's). `tools/gen22.py` changes only the
  mover and `w8=battle` on Dragonite's side. Dragonite's state file gives `cautious` for v1.16 on the ladder, and v1.15's matches were changed
  to `cautious` (decision 33). Harmless: `style=` only counts when Dragonite chooses a move itself (Dragonite's STATE.md at 176bfa587, below v1.16's spec), and here the mover chooses every one; a row with `moved.dragonite` below `decisions[0]` would be the exception.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's v1.5's (patched), v1.14.1's v1.6's (patched), v1.16's Salamence
  v1.7's (`a8775b4bb`, patched), v1.17's the same as v1.16's.
- `elo/elo.json` is also rewritten on `main` by the integrator's automatic site refresh (`docs/WORKING_TOGETHER.md`): on a conflict, rerun `elo.py` from
  the merged tree.
- The live pages read from the match branches: keep each `claude/versus-<name>` branch until its final page is on `main`. The older match
  sessions are idle and their branches are left for the owner to delete.

## Only on this machine

- The scratch folder's working copies of the finishing scripts; copies, `chk_all.sh` included, are in `versus/tools/`. They hold the scratch
  path (`S=...`): change it. `done.sh` also expects in that folder the report as `r.md` and the README bullet as `bullet.md`, written by hand
  or with `report.py` for each match. `chk6.js` needs Playwright.
- Builds in `/tmp/w`, where present: made again with `setup.sh` (about 10 minutes).
Match games and hourly memory copies are on the match branches.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
