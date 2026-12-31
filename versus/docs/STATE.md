# Versus: state

Updated: 2026-12-31 22:51 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. **Dragonite v1.17 is final for closed sheets**; its three closed-sheet matches started 19:37 UTC
(`salamence34`, `tyranitar42`, `metagross24`). **All of v1.16's matches are finished, checked and written up**, as are Salamence v1.7's
`metagross22`, `tyranitar40` (open sheets) and `metagross23` (closed). **Four matches are running**: three of v1.17 and `tyranitar41`
(Salamence v1.7). Next: each match as it ends; when `tyranitar41` is in, one Elo refit, one merge request and the result messages.
**v1.17 gets no open-sheet matches here:** it did not pass its own open-sheet test (decision 55).

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.17 | final, closed sheets only (decisions 53, 55): it did not pass its own open-sheet match, 595-605 against v1.16 (1,200 games, bar 600) | `9b7b26e77246327a5d2e0a39c9cb89cd0479aa80` (on `claude/cool-planck-6y2thk`) | v1.16's with `lshare=0.6` instead of 0.3; same mover (`s17e`); match settings in `results/tyranitar42/run.sh` | its own test: 618-582 against v1.16, closed; not rated yet. Its session's commit `f130b20e46`: on `main` and queued for the ladder |
| Dragonite v1.16 | final, the newest for open sheets (decisions 48, 55) and its best-of-three version; the open-sheet links stay on its matches (`tyranitar39`, `metagross21`, `salamence33`); replaced by v1.17 with closed sheets: it passed its own open-sheet match, 621-579 against v1.14.1, in its session; replaces v1.15 in the closed-sheet links, and v1.14.1's matches are no longer in the current links. On the normal ladder since 07:26 UTC and in best of three since 09:48 UTC Dec 31 (`ladder/versions.json` on `main`) | `176bfa5873ad36b7cb98d5c6538432e20885bb7f` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `w8=battle`; preview and all battle moves by the mover: Salamence's `a8775b4bbb6901786c6681964bb8af6df2a9ae80` with `engine/patches/salamence_v16_preview_time.patch`; match settings in `results/tyranitar38/run.sh` (closed), `results/tyranitar39/run.sh` (open) | its session's tests (engine state file on its branch); `tyranitar38`, `tyranitar39`, `metagross20`, `metagross21`, `salamence32`, `33`, all final; Elo 1920 ± 24 |
| Salamence v1.7 | **final** (13:26 UTC Dec 31), current in place of v1.6 in both formats. It passed its own best-of-three test against v1.6 (1,091 of 2,000 sets, 54.5% ± 1.9) and the integrator put it on best of three at 18:15 UTC Dec 31 in v1.6's place | `a8775b4bbb6901786c6681964bb8af6df2a9ae80`, harness of the same commit | v1.6's `SAL_SET` plus `w8=battle`, `SAL_NET` unset, `pn=35`, `SAL_NOTILES=1`; needs AVX-512 VNNI | its own test: level with v1.6 (+0.3 ± 2.6 points); our matches against it; not rated at the last refit (`3a3a120b7`) |
| Dragonite v1.15 | final, followed by v1.16 with closed sheets; made for closed sheets only; matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1857 ± 22 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md`; Elo 1917 ± 22 |
| Salamence v1.6 | replaced by v1.7 in both formats (decision 52); matches final; Elo 1933 ± 22 | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.14 | final per its session; on a ladder since 04:07 UTC Dec 31 (`ladder/versions.json`); matches `tyranitar34` to `37`, `metagross18`, `19` final; Elo 1907 ± 22 | `fa6ba893b16a32d5bfe69de4699812d5dc7b65bd` (on `claude/bold-fermat-k1jrsz`) | v1.13 with its predictors of ladder players' moves and team previews refitted; match settings as v1.13's | its own test 48.9% ± 3.5 against v1.13, missing one of its conditions; the owner allowed it anyway. Level with v1.13 over our six matches |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file; Elo 1907 ± 22 |
| Metagross v0.4 | on the normal ladder since 16:55 UTC Dec 30 (best of three stays on v0.2); `metagross15` to `17` final | `ef59aac25bc7c9cde8746a5eeb0a266ff4448a85` (on `claude/nice-allen-92zq92`) | v0.3 with `MG_SET` `pk=0.5` (preview expects, for half, what ladder opponents bring, from `metagross/nets/picks.json`) and an Imprison repair; same network n122 (sha256 below) | README; decisions 42, 43; Elo 1837 ± 22 |
| Metagross v0.3 | replaced by v0.4 on the normal ladder; `metagross9` to `14` final | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; match settings in each `run.sh` and decisions 37, 38, 40 | Metagross's state file; its project has not tested v0.3 with open sheets |
| Tyranitar v1.12 | replaced by v1.13; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.14, v1.13; Salamence v1.5, v1.4; older | replaced; matches final | v1.14 `57d75356`, v1.13 `c3614310`, Salamence v1.5 `79534031`; full ones in each `run.sh` | `results/<name>/run.sh`; these need AMX | README |

All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

Pushed counts are from the match branches' commit messages, about 22:51 UTC Dec 31. All without AMX. Due times in UTC.

| Match | Seats | Sheets | Games pushed | Due | Session | Compare with |
|---|---|---|---|---|---|---|
| `tyranitar41` | Salamence v1.7 v. Tyranitar v1.14 | closed | 2,200 of 2,250 | any time now | `session_012Cc21VF6JAYDpwXbAcK69W` | `tyranitar35` |
| `salamence34` | Dragonite v1.17 v. Salamence v1.7 | closed | 1,006 of 2,250 | about 04:00 to 05:00 Jan 1 | title "Versus match: salamence34, ..." | `salamence32` (final) |
| `tyranitar42` | Dragonite v1.17 v. Tyranitar v1.14 | closed | 833 of 2,250 | about 04:00 to 05:00 Jan 1 | title "Versus match: tyranitar42, ..." | `tyranitar38` |
| `metagross24` | Dragonite v1.17 v. Metagross v0.4 | closed | 887 of 2,250 | about 04:00 to 05:00 Jan 1 | title "Versus match: metagross24, ..." | `metagross20` |

- Each on branch `claude/versus-<name>`; the command and setup line are in the header of `results/<name>/run.sh`, steps in `RUNNING.md`. A
  match cut off goes on as `RUNNING.md` says.
- **Rule, set beforehand:** all games are played, no early reading. Each is compared pairing by pairing with the match in the last column
  (closed: `tools/fin2.py`; open: `tools/fin3.py`).
- **The three v1.17 matches** (decision 54) were set up with `tools/gen25.py` at `19d007302` (now on `main`) and test what v1.17 scores against
  the newest three. All started 19:37 UTC with clean tests; their branches are pushing. Expected in `games.jsonl`: `moved.dragonite` equals
  `decisions[0]`; previews `35 both`.
- Dry tests clean for all. `tyranitar41` started between 13:43 and 13:49, set up with `tools/gen24.py` at `e8880fbe3`; open ones 2,025 games, closed 2,250, 8 to 9 hours.
- **`35 battle` in a preview:** the mover times its bigger preview network first (`preview::quick`) and leaves it out for that preview when
  the machine is busy. Seen in 2 of 11 dry games (two matches sharing this machine), 0 of 2,546 games of the v1.16 matches at 12:39, and 17
  games of `tyranitar34` (Salamence v1.6, slower processor), 1 of 2,250 of `tyranitar38`. Harmless when rare.
- **If v1.14 fails the integrator's checks** (the rule set for its matches): stop its matches and tell the owner.

## Next steps

1. **As each of the four ends:** "Finishing a match" below (`chk_all.sh`, notes, `done.sh`, handoff update, tell the owner).
2. **When `tyranitar41` is in:** one Elo refit, then one merge request to the integrator covering everything since
   `115ef2007`, and the result messages to the engine sessions, `salamence32`, `metagross22`, `tyranitar40` and `metagross23` included (none sent yet). Refit (`MATCHES` in `elo.py`; `d117` is already in
   its `NAMES` and `style`): add `('d116','s17')` `salamence32`, `('s17','t114')` `tyranitar41` and `('s17','m04')` `metagross23` together.
   Later: `('d117','s17')` `salamence34`, `('d117','t114')` `tyranitar42`, `('d117','m04')` `metagross24`. Score Salamence's and Metagross's side
   as the existing lines do (`'salamence'`, `'metagross'`). Open-sheet matches (`metagross22`, `tyranitar40`) are not in the Elo.
   `tyranitar40` and `metagross23` are pushed on this branch and not yet on `main`.
3. **When another version of an engine is final,** match it against the newest of the others, without asking (decision 4).
4. **Passed on:** the merge of `115ef2007` (`tyranitar39`, `metagross21`) is on `main` (`00efc7eee`), and Tyranitar's session has been told of
   `tyranitar39`. The owner has been told of the finished matches up to
   `salamence32` and `metagross22`, and of the scores of `tyranitar40` and `metagross23`.

## Latest results and Elo

**`metagross23`** (closed sheets, without AMX; ended about 22:50 UTC Dec 31): Salamence v1.7 **1,509-741** Metagross v0.4 (67.1% ± 2.0 for
Salamence); +2.0 ± 2.5 points against v1.6 in the same pairings (`metagross16`, 65.1%), within chance. 6 of 2,250 games had a `35 battle`
preview; no fallbacks. Detail in `results/metagross23/RESULTS.md`. Not yet in the Elo (next step 2).

**`tyranitar40`** (open sheets, without AMX; ended about 22:13 UTC Dec 31): Salamence v1.7 **1,081-944** Tyranitar v1.14 (53.4% ± 2.2 for
Salamence), sets 376-299; +1.6 ± 2.9 points against v1.6 in the same pairings (`tyranitar34`). Its machine restarted twice (after 1,737 and
1,830 games); it went on from the games already played. Detail in `results/tyranitar40/RESULTS.md`. Not in the Elo.

**`metagross22`** (open sheets, without AMX): Salamence v1.7 **1,155-870** Metagross v0.3 (57.0% ± 1.9 for Salamence), sets 392-283; +1.1 ± 2.7
points against v1.6 in the same pairings (`metagross11`). Detail in `results/metagross22/RESULTS.md`. Not in the Elo.

**`salamence32`** (closed sheets, without AMX): Dragonite v1.16 **1,066-1,184** Salamence v1.7 (47.4% ± 2.0 for Dragonite); +0.2 ± 2.7 points
against v1.14.1 v. Salamence v1.6 in the same pairings (`salamence30`). Not yet in the Elo (next step 2); not yet sent
to the integrator or the engine sessions.

Open sheets (not in the Elo), Dragonite v1.16, all without AMX; detail in each `results/<name>/RESULTS.md`:

| Match | Score | Sets | Against v1.14.1, same pairings (points) |
|---|---|---|---|
| `tyranitar39` | **1,102-923** Tyranitar v1.14 (54.4% ± 1.9) | 370-305 | +3.9 ± 2.9 (`tyranitar36`) |
| `metagross21` | **1,178-847** Metagross v0.3 (58.2% ± 2.6) | 404-271 | +2.1 ± 3.3 (`metagross9`) |
| `salamence33` | **1,018-1,007** Salamence v1.7 (50.3% ± 2.1), level | 344-331 | +0.6 ± 2.9 (`salamence29`, v. Salamence v1.6) |

Closed sheets, earlier: **`tyranitar38`** v1.16 **1,152-1,098** Tyranitar v1.14 (51.2% ± 2.1), 6.8 ± 3.0 points better than v1.15 (`tyranitar37`);
**`metagross20`** v1.16 **1,436-814** Metagross v0.4 (63.8% ± 2.1), 11.2 ± 3.1 points better than v1.15 (`metagross15`). Tyranitar v1.14 was
level with v1.13 over its six matches (mean -0.2 points). Other scores: `results/<name>/RESULTS.md` and `README.md`.

**Elo** (refit in `3a3a120b7`, on `main` since 16:57 UTC; closed sheets and ladder): Salamence v1.6 1933 ± 22, Dragonite v1.16 1920 ± 24, v1.14.1 1917 ± 22, Tyranitar
v1.14 1907 ± 22, v1.13 1907 ± 22, Dragonite v1.15 1857 ± 22, Metagross v0.4 1837 ± 22; Salamence v1.7 was not rated in that refit.
Current values: `elo/elo.json` (also refreshed on `main`).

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

1. `tools/take.sh <name>` (`PLANNED=2025` for open sheets). It resolves a merge conflict in `elo/elo.json` with `main`'s copy.
2. `tools/fin3.py` (open) or `tools/fin2.py` (closed); `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes
   (examples in `tools/`); `tools/done.sh`; tell the owner the final score.
3. Closed sheets only, when the round is in: add to `MATCHES` in `elo.py`, e.g. `('d1141','s16',*score('results/salamence30/games.jsonl'))`,
   then from `versus/` run `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json` (needs numpy);
   update the notes in `elo/index.html` and the README.
4. Merge request to the integrator (only it merges to `main`), results to the engine sessions.

## Open questions and known faults

- **`35 battle` previews** (see "Running now"): check how often they occur in each v1.16, v1.17 and v1.7 match before reading it.
- **`style=` in v1.16's closed-sheet matches:** their `run.sh` has `style=greedy` (taken from `salamence30`, v1.14.1's). `tools/gen22.py` changes only the
  mover and `w8=battle` on Dragonite's side. Dragonite's state file gives `cautious` for v1.16 on the ladder, and v1.15's matches were changed
  to `cautious` (decision 33). Harmless: `style=` only counts when Dragonite chooses a move itself (Dragonite's STATE.md at 176bfa587, below v1.16's spec), and here the mover chooses every one; a row with `moved.dragonite` below `decisions[0]` would be the exception.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's v1.5's (patched), v1.14.1's v1.6's (patched), v1.16's Salamence
  v1.7's (`a8775b4bb`, patched), v1.17's the same as v1.16's.
- `elo/elo.json` is also rewritten on `main` by the site refresher (`docs/WORKING_TOGETHER.md`): expect to merge it.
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
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
