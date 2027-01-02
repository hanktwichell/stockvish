# Versus: state

Updated: 2027-01-02 18:29 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. **Running: both of Salamence v1.8's rounds**, closed sheets (since 14:24-14:31 UTC Jan 2) and
open sheets (set up and started about 18:25 UTC), six helper cloud sessions. Metagross v0.6's round is complete and merged
to `main` (`9f575b95d6`). Next: check the six matches, write them up, refit the Elo from the closed ones.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Salamence v1.8 | newest Salamence, **closed and open sheets**; final, numbered Jan 2; on the normal ladder since 15:00 UTC Jan 2, best-of-three switch asked of the integrator, not confirmed (its state file); matches running, no Elo yet | `1a6589c9813421bed2e62a8bb2466cf81ac30fce` (on `claude/determined-brown-qly6k4`) | v1.7's `SAL_SET` plus `top=wide:t8=1:tw=0.25` (they bring in `salamence/nets/v18-wide.bin`), `pn=35`, `SAL_NOTILES=1`; match settings in `results/salamence35/run.sh` | its own tests against v1.7: closed 1,286-1,227, +2.5 points [-0.0, +4.9]; best of three 1,013 of 2,000 sets, 50.6% ± 1.8 (passed its rule, no gain shown) |
| Metagross v0.6 | newest Metagross; passed the integrator's checks at 04:13 UTC Jan 2 (PR 3), takes over the normal ladder after v0.5.1's first round; closed sheets only; `metagross31` to `33` final, round complete: mean +0.7 ± 1.7 on v0.5.1, +5.7 ± 1.6 on v0.4; Elo 1863 ± 22 | `5a9042b779cb57531cf09c2cba50c1db8cd3869d` (on `claude/nice-allen-92zq92`) | v0.5.1's code with network `metagross/nets/q900.bin`, **named in `MG_NET`**; match settings in `results/metagross31/run.sh` | Metagross's state file; README: its network 51.2% (± 0.9) against the old one at equal steps |
| Dragonite v1.17 | final, closed sheets only (decisions 53, 55): it did not pass its own open-sheet match, 595-605 against v1.16 (1,200 games, bar 600) | `9b7b26e77246327a5d2e0a39c9cb89cd0479aa80` (on `claude/cool-planck-6y2thk`) | v1.16's with `lshare=0.6` instead of 0.3; same mover (`s17e`); match settings in `results/tyranitar42/run.sh` | its own test: 618-582 against v1.16, closed; `salamence34`, `tyranitar42`, `metagross24` final; Elo 1910 ± 21. Its session's commit `f130b20e46`: on `main` and queued for the ladder |
| Metagross v0.5.1 | on the normal ladder since 18:44 UTC Jan 1, in place of v0.5; closed sheets only; `metagross28` to `30` final, round complete: mean +1.2 ± 1.6 on v0.5, within chance; Elo 1857 ± 22 | `8b60c72b87a9b592ac26841f5cd076b88f04b87a` (on `claude/nice-allen-92zq92`) | v0.5's with `MG_SET` `open=1` and player option `op`: on turn 1 it partly expects what a returning opponent did from the same leads. Network `q128.bin` in `MG_NET`, as v0.5; match settings in `results/metagross28/run.sh` | `metagross28` to `30` (below); Metagross's state file |
| Metagross v0.5 | replaced by v0.5.1 on the normal ladder; was on it since 04:29 UTC Jan 1; closed sheets only (offered by its project as tested on PR 3; not tested with open sheets, so v0.3 stays our open-sheet Metagross) | `0d18ce284c3428717e9deebead5e73382adedbe7` | network `metagross/nets/q128.bin`, **must be named in `MG_NET`** (without it the old network plays silently); `MG_SET` is v0.4's without `pk=0.5`; match settings in `results/metagross25/run.sh` | its own tests without AMX: 52.5% ± 1.3 against n122; `metagross25` to `27` final (below); Elo 1845 ± 22 |
| Dragonite v1.16 | final, the newest for open sheets (decisions 48, 55) and its best-of-three version; the open-sheet links stay on its matches (`tyranitar39`, `metagross21`, `salamence33`); replaced by v1.17 with closed sheets: it passed its own open-sheet match, 621-579 against v1.14.1, in its session; replaces v1.15 in the closed-sheet links, and v1.14.1's matches are no longer in the current links. On the normal ladder since 07:26 UTC and in best of three since 09:48 UTC Dec 31 (`ladder/versions.json` on `main`) | `176bfa5873ad36b7cb98d5c6538432e20885bb7f` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `w8=battle`; preview and all battle moves by the mover: Salamence's `a8775b4bbb6901786c6681964bb8af6df2a9ae80` with `engine/patches/salamence_v16_preview_time.patch`; match settings in `results/tyranitar38/run.sh` (closed), `results/tyranitar39/run.sh` (open) | its session's tests (engine state file on its branch); `tyranitar38`, `tyranitar39`, `metagross20`, `metagross21`, `salamence32`, `33`, all final; Elo 1916 ± 22 |
| Salamence v1.7 | **final** (13:26 UTC Dec 31); replaced here by v1.8 on Jan 2 in both formats; on best of three until the asked switch; replaced v1.6 in both formats. It passed its own best-of-three test against v1.6 (1,091 of 2,000 sets, 54.5% ± 1.9) and the integrator put it on best of three at 18:15 UTC Dec 31 in v1.6's place | `a8775b4bbb6901786c6681964bb8af6df2a9ae80`, harness of the same commit | v1.6's `SAL_SET` plus `w8=battle`, `SAL_NET` unset, `pn=35`, `SAL_NOTILES=1`; needs AVX-512 VNNI | its own test: level with v1.6 (+0.3 ± 2.6 points); our matches against it (round complete); Elo 1942 ± 21 |
| Dragonite v1.15 | final, followed by v1.16 with closed sheets; made for closed sheets only; matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1851 ± 21 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md`; Elo 1914 ± 22 |
| Salamence v1.6 | replaced by v1.7 in both formats (decision 52); matches final; Elo 1927 ± 21 | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.14 | final per its session; on a ladder since 04:07 UTC Dec 31 (`ladder/versions.json`); matches `tyranitar34` to `37`, `metagross18`, `19` final; Elo 1899 ± 21 | `fa6ba893b16a32d5bfe69de4699812d5dc7b65bd` (on `claude/bold-fermat-k1jrsz`) | v1.13 with its predictors of ladder players' moves and team previews refitted; match settings as v1.13's | its own test 48.9% ± 3.5 against v1.13, missing one of its conditions; the owner allowed it anyway. Level with v1.13 over our six matches |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file; Elo 1901 ± 21 |
| Older (Metagross v0.4 `ef59aac2`, v0.3 `54f7c92e`; Dragonite v1.14, v1.13; Salamence v1.5, v1.4; earlier) | replaced; matches final | full commits in each `run.sh` | `results/<name>/run.sh`; before v1.14.1 and v1.6 most need AMX | README |

All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

All without AMX, one helper cloud session each, titled "Versus match: <name>, ...", on branch `claude/versus-<name>`. Why: the owner's
standing order to match the newest versions.

**Closed sheets**, 2,250 games each; set up in `c4ce2e7416` (on `main`; `tools/gen29.py`); confirmed running since 14:24-14:31 UTC Jan 2,
expected end about 23:15 UTC. At about 18:28 UTC the match branches showed the games below.

| Match | Pairing | Compare with | Games | Helper session |
|---|---|---|---|---|
| `salamence35` | Dragonite v1.17 against Salamence v1.8 | `salamence34` (v1.7) | 1,256 | `session_012Cc21YgaJMfSsEizzpASuD` |
| `tyranitar43` | Salamence v1.8 against Tyranitar v1.14 | `tyranitar41` | 987 | `session_012Cc21YpbkiLRcJp9q7nhzv` |
| `metagross34` | Salamence v1.8 against Metagross v0.6 | `metagross32` | 1,112 | `session_012Cc21WseFRFkA31FKGJZW8` |

**Open sheets**, 675 sets of three (2,025 games) each; set up in `776b9ed3fe` (`tools/gen30.py`; pushed, not on `main` at 18:30 UTC);
started about 18:25 UTC, about 9 hours (end about 03:30 UTC Jan 3). Their branches were not on GitHub yet at 18:30; session ids not recorded here.

| Match | Pairing | Compare with |
|---|---|---|
| `salamence36` | Dragonite v1.16 against Salamence v1.8 | `salamence33` (v1.7) |
| `tyranitar44` | Salamence v1.8 against Tyranitar v1.14 | `tyranitar40` |
| `metagross35` | Salamence v1.8 against Metagross v0.3 | `metagross22` |

- **Command:** `results/<name>/run.sh W` per `versus/RUNNING.md`; the setup line (`setup.sh W ...`) is in each header. Dragonite's
  mover stays Salamence v1.7's patched program. Dry tests (the session's report): closed 15 games, open 16, clean.
- **Reading rule:** score with its margin per match; change against the v1.7 match on the same pairings; mean change over each round's three
  with `tools/mean3.py`. Within the margin is within chance. Open matches don't go into the Elo.
- **Cut off:** running `run.sh` again goes on from the games played; games are on the match branches.

## Next steps

1. **When the matches end:** check and write up each ("Finishing a match"), with v1.8's program. Keep the match branches until the final pages are on `main`.
2. **Elo (closed only):** add the lines `('d117','s18')`, `('s18','t114')`, `('s18','m06')` to `MATCHES` in `elo.py` (`s18` is already in `NAMES`).
3. README "Running since" to "Played" (both rounds share "## Salamence v1.8 against the newest versions, without AMX"); a sentence on `elo/index.html`.
4. Merge request to the integrator; tell the engine sessions and the owner. The integrator was also asked to merge `776b9ed3fe`.
5. **Newer final versions:** standing order (the owner's): match each against the newest of the others with closed sheets, and with open
   sheets if it is made for them and tested there. **No matches for the Garchomp test builds** unless the owner asks.

## Latest results and Elo

Closed sheets, without AMX, 2,250 games each; all checked, no fallbacks:

- **`metagross33`** (ended about 14:00 UTC Jan 2): Tyranitar v1.14 **1,242-1,008** Metagross v0.6 (v0.6 44.8% ± 2.2); +0.2 ± 2.7 on v0.5.1
  (`metagross30`), no clear change. One machine restart at 415 games; it went on from the games played.
- **`metagross31`**: Dragonite v1.17 **1,292-958** Metagross v0.6 (v0.6 42.6% ± 2.1); +0.8 ± 2.6 on v0.5.1 (`metagross28`).
- **`metagross32`**: Salamence v1.7 **1,362-888** Metagross v0.6 (v0.6 39.5% ± 2.3); +1.0 ± 2.8 on v0.5.1 (`metagross29`).
- **v0.6's round:** mean +0.7 ± 1.7 points on v0.5.1, within chance; +5.7 ± 1.6 on v0.4 (`tools/mean3.py`).
- Earlier closed-sheet rounds (v0.5.1's `metagross28` to `30` and before): `versus/README.md` and each `RESULTS.md`.
- Results sent to Dragonite's, Salamence's and Tyranitar's sessions; Metagross's through the integrator.

Open sheets (not in the Elo), without AMX; detail in each `results/<name>/RESULTS.md`:

| Match | Score | Sets | Against the version before, same pairings (points) |
|---|---|---|---|
| `tyranitar40` | Salamence v1.7 **1,081-944** Tyranitar v1.14 (53.4% ± 2.2) | 376-299 | +1.6 ± 2.9 (`tyranitar34`) |
| `metagross22` | Salamence v1.7 **1,155-870** Metagross v0.3 (57.0% ± 1.9) | 392-283 | +1.1 ± 2.7 (`metagross11`) |
| `tyranitar39` | Dragonite v1.16 **1,102-923** Tyranitar v1.14 (54.4% ± 1.9) | 370-305 | +3.9 ± 2.9 (`tyranitar36`) |
| `metagross21` | Dragonite v1.16 **1,178-847** Metagross v0.3 (58.2% ± 2.6) | 404-271 | +2.1 ± 3.3 (`metagross9`) |
| `salamence33` | Dragonite v1.16 **1,018-1,007** Salamence v1.7 (50.3% ± 2.1), level | 344-331 | +0.6 ± 2.9 (`salamence29`) |

Dragonite v1.16's other closed-sheet matches: `tyranitar38` 1,152-1,098 (51.2% ± 2.1), `metagross20` 1,436-814 (63.8% ± 2.1).

**Elo** (refitted in `9f575b95d6` with the three `m06` lines; closed sheets and ladder): Salamence v1.7 1942 ± 21, Dragonite v1.16
1916 ± 22, v1.17 1910 ± 21, Tyranitar v1.14 1899 ± 21, Metagross v0.6 1863 ± 22, v0.5.1 1857 ± 22. All values: `elo/elo.json`.
The Garchomp test builds (1936 ± 63 and 1933 ± 58) are from ladder games only; the integrator added their entries (the first at the
owner's request): **keep them**.

## Starting a match

- Steps for the match session: `versus/RUNNING.md`. Each match is its own cloud session on branch `claude/versus-<name>`; numbering rule in
  the README. Copy the nearest `results/<name>/run.sh`; its header has the setup line (`versus/setup.sh /tmp/w NAME=COMMIT...`).
  Setup about 10 minutes, a 3-minute dry run, then 8 to 9 hours of play. 2,025 games with open sheets, 2,250 closed.
  Since `06a06c318d` `setup.sh` fetches a patch's commit itself (a Dragonite set-up had failed on a shallow clone).
- Without AMX, settings: `SAL_NOTILES=1` for all Salamence programs, `pn=35` previews on both sides, `pvgrid=1`, `SAL_NET` unset.
- Check `preview` in `games.jsonl` (`35 both` expected), and `moved` (equals all decisions) and `moverFailed` in `trouble`.
- A restarted machine can have another processor (`SIGILL`): `cargo clean --release`, `setup.sh`, short test again. Versions needing AMX:
  check `lscpu | grep amx_tile`.
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- A late match report: check the match branches and sessions; a session stopped by a usage limit may not resume by itself.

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
- Builds in `/tmp/w`, where present (the disk was nearly full and old builds were removed): made again with `setup.sh` (about 10 minutes).
Match games and hourly memory copies are on the match branches.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
