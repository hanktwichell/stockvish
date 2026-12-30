# Versus: state

Updated: 2026-12-30 10:24 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. All rounds up to **Dragonite v1.15** are finished, in the Elo fit and merged into `main`
(`80a5933ab`, recounted by the integrator). **Of the ten matches** with Metagross v0.3 and
Tyranitar v1.13 (the first eight on the owner's yes, the change to v1.13 on the standing request), **four are final and taken in**
(`metagross9`, `metagross11`, `tyranitar30`, `tyranitar32`; all open sheets) and **six are running**, all 92% or more done. Next: finish each as it
ends (expected by about 11:10 UTC Dec 30), then the Elo and the merge request.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.15 | final; closed sheets only (for open sheets v1.14.1 stays newest); listed in `ladder/versions.json` for the normal ladder, no start time there when checked at 20:35 UTC Dec 29; matches final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | Its session: 148-252 v. v1.14.1, but +0.63 ± 0.34 points a move on ladder players' real replies; `results/salamence31/`, `tyranitar29/`; Elo 1863 ± 26 |
| Dragonite v1.14.1 | final; on the ladder (best of three since 02:47 UTC Dec 29, goes on there; normal ladder since 06:30 UTC, where v1.15 takes its place); matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | `results/tyranitar27/`, `salamence29/` (open), `tyranitar28/`, `salamence30/` (closed); without AMX | `ladder/versions.json` on `main`; each `RESULTS.md` |
| Salamence v1.6 | final; on the ladder since 07:05 UTC Dec 29; matches v. v1.14.1 final; matches v. Tyranitar v1.13 open final (`tyranitar30`), closed running; v. Metagross v0.3 open final (`metagross11`), closed running | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Dragonite v1.14 | matches final; did not go on the ladder (preview too slow without AMX) | `57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0`, mover: Salamence v1.5 with `engine/patches/salamence_v15_look.patch` | `results/tyranitar25/`, `salamence27/` (open), `tyranitar26/`, `salamence28/` (closed); needs AMX | each `RESULTS.md` |
| Salamence v1.5 | final; matches final | `79534031ba5b90f95b16ff3258eecec47d0f8799` | `results/tyranitar23/run.sh` (open), `24/` (closed); needs AMX | README |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC Dec 30; in six of the round's matches (`tyranitar30`, `32` final, four running) | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file |
| Tyranitar v1.12 | replaced on the ladders by v1.13; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.13 | replaced by v1.14.1; matches final | `c3614310b7324fb6ba8cb18b1da978736dbf3c09` | `results/tyranitar21/run.sh`, `22/`; moves by Salamence v1.4 (setup needs `s14`); needs AMX | README |
| Older (Salamence v1.4, Dragonite v1.12 and v1.9, Tyranitar v1.11, Metagross v0.2) | matches final | in each match's `results/<name>/run.sh` | the same | README |
| Metagross v0.3 | on the ladder (normal; best of three stays on v0.2); in six of the round's matches (`metagross9`, `11` final, four running) | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; settings under "Running now" | Metagross's state file; its project has not tested v0.3 with open sheets |

There is no Salamence v1.7 to match yet (as told Dec 29). All matches
use the file of real teams without our 15 teams (checksum in `setup.sh`). Sha256 of the engines' own network files are not recorded here.

## Running now

Six matches (files made by `tools/gen19.py`), each in its own cloud session on branch `claude/versus-<name>`. Pushed games at about 10:24 UTC Dec 30 (commit messages):
`metagross10` 2,112, `12` 2,187, `13` 1,991, `14` 2,131, `tyranitar31` 2,101, `33` 2,084; results expected by about 11:10. Their games are on their
branches. Each command, commit and setting: `versus/results/<name>/run.sh` (setup line in its header), run from that folder; at
`d2ff661b9`. `metagross10`, `12` were started 01:44 UTC (set up in `19f4d4f97`), the other five 01:52 UTC (`d2ff661b9`).

| Match | Pairing (first name counts in the finishing scripts) | Sheets, games | Session |
|---|---|---|---|
| `metagross10` | Dragonite v1.15 v. Metagross v0.3 | closed, 2,250 | `session_012Cc21ZRH5psYitcRysrpAE` |
| `metagross12` | Salamence v1.6 v. Metagross v0.3 | closed, 2,250 | `session_012Cc21Xp1zyyR3YfbyPwero` |
| `metagross13` | Metagross v0.3 v. Tyranitar v1.13 | open, 2,025 | `session_012Cc21ZgxeB3PEYHEyszogU` |
| `metagross14` | Metagross v0.3 v. Tyranitar v1.13 | closed, 2,250 | `session_012Cc21Wyn785fKjP9XsJCks` |
| `tyranitar31` | Salamence v1.6 v. Tyranitar v1.13 | closed, 2,250 | `session_012Cc21Y8k8u7YWACCTegD6Q` |
| `tyranitar33` | Dragonite v1.15 v. Tyranitar v1.13 | closed, 2,250 | `session_012Cc21VcvxAVM4qjzMmxzQo` |

- **Don't use** these archived sessions (set up for v1.12, no games, nothing pushed): `session_012Cc21Z85UaFpB1u2U7KHGT`,
  `session_012Cc21VouzTdTmHBFra5Qnk`, `session_012Cc21WYSMUjZK4Ax4t1cqd`, `session_012Cc21W5i1cj5TL732kPggF`.
- **What they test:** the current versions that had not met (README).
- **Conditions:** all without AMX (`SAL_NOTILES=1`, `MG_NOTILES=1`), Salamence's program with `pn=35`, Metagross's preview without a cap (full 8 s).
- **Metagross closed** (its project's and the ladder's settings): `MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1`, `MG_BOOK` = the match's book,
  spec with `mem=`, `bk`, `own`. **Open:** default settings, no memory.
- **Before the start:** test games on the setup session's machine, all clean (40 for the first eight; 34 reported for the v1.13 change).
- **Rule for reading:** score with its 95% range; only the closed matches go into the Elo. Clean comparisons of v1.13 with v1.12:
  `tyranitar33` with `tyranitar29` (Dragonite v1.15), `tyranitar32` with `tyranitar27` (v1.14.1; done, below). Compare `tyranitar31`/`30` (30 done) with
  `tyranitar24`/`23` (Salamence v1.5) only while saying that the conditions differ (those were with AMX). Metagross v0.2's matches were
  against older opponents with AMX, so there is no clean comparison.
- Pushed games are on the match branches. If one is cut off, follow `RUNNING.md`; don't read half a match as a result.

## Latest results and Elo

All four below: checks clean, open sheets (so no Elo line), without AMX, on this branch, not yet in `main`.

**`metagross9`** (Dragonite v1.14.1 v. Metagross v0.3): **Dragonite 1,135-890** (56.0% ± 2.3), sets 389-286 (`f16518743`).

**`tyranitar32`** (Dragonite v1.14.1 v. Tyranitar v1.13): **Dragonite 1,027-998** (50.7% ± 2.0), sets 343-332 (`8f729e581`). v1.13 did
3.1 points better (± 2.9) than v1.12 in `tyranitar27`, same settings.

**`tyranitar30`** (Salamence v1.6 v. Tyranitar v1.13): **Salamence 1,037-988** (51.2% ± 2.3), sets 346-329 (`0da15f331`).

**`metagross11`** (Salamence v1.6 v. Metagross v0.3, open sheets, without AMX), final: **Salamence 1,132-893** (55.9% ± 2.0), sets
392-283 (`2fbd7241f`).

Dragonite's wins first. Details in `results/<name>/RESULTS.md`; all pushed on this branch.

| Against | Sheets | Dragonite v1.14 (with AMX) | Dragonite v1.14.1 (without AMX, 35 preview searches) |
|---|---|---|---|
| Salamence (v1.5 / v1.6) | open | `salamence27` 1,016-1,009 | `salamence29` 1,006-1,019 |
| Salamence (v1.5 / v1.6) | closed | `salamence28` 1,079-1,171 | `salamence30` 1,062-1,188 |
| Tyranitar v1.12 | open | `tyranitar25` 1,112-913 | `tyranitar27` 1,090-935 |
| Tyranitar v1.12 | closed | `tyranitar26` 1,244-1,006 | `tyranitar28` 1,217-1,033 (54.1% ± 2.1, Elo +28) |

**Dragonite v1.15, closed sheets, without AMX:** against Salamence v1.6 (`salamence31`) **863-1,387** (38.4% ± 2.2, Elo -82), 8.8 ± 2.9
points below v1.14.1 in `salamence30`. Clean: no game from before its restart, no fallbacks; 8 games had a "35 battle" preview (noted
in its `RESULTS.md`). 

Against Tyranitar v1.12 (`tyranitar29`, `c2b3c25c6`) **1,026-1,224** (45.6% ± 2.2, Elo -31), 8.5 ± 3.0 points below v1.14.1 in
`tyranitar28`; 2,250 games, without AMX. 64 games had a "35 battle" preview (Dragonite won 30), noted in its `RESULTS.md`.

The two v1.14 / v1.14.1 columns are merged into `main` as `f3241d5e3`; the integrator reported the results and Elo live and checked, and recounted all eight matches with the
same figures.

Don't compare the two columns without saying that the conditions differ. In `tyranitar28` two games had Dragonite's preview `35 battle`
(noted in its `RESULTS.md`).

Elo refitted with both v1.15 lines (`99ca29fc4`): Salamence v1.3 1958 ± 51, v1.5 1948 ± 25, v1.4 1947 ± 21, v1.6 1942 ± 26,
Dragonite v1.14 1934 ± 26, v1.14.1 1923 ± 26, Tyranitar v1.11 1917 ± 22, Dragonite v1.13 1911 ± 25, Tyranitar v1.12 1897 ± 23,
Metagross v0.3 1887 ± 30, Dragonite v1.15 1863 ± 26. The Elo page notes, the README ("Played") and the pages' link lists are updated:
v1.14.1's closed matches are out of the links, its open ones stay.

**Merge:** `99ca29fc4` is in `main`, and so are the pages as changed for v1.13 (`d2ff661b9`, merged by the integrator as `ee6f2845c`).
`metagross9`, `11`, `tyranitar30` and `32` are not in `main` yet. The v1.15 results have been sent to the three engine sessions.

## Next steps

1. **Watch the six matches** (match branches and sessions; a session stopped by a usage limit may not resume by itself).
2. **As each ends** (`metagross9`, `11`, `tyranitar30`, `32` are done): `tools/take.sh <name>`, `tools/fin3.py` (open) or `tools/fin2.py` (closed), notes, `tools/done.sh` ("Finishing a match").
   The first name in the table counts in the fin scripts and in `elo.py`'s `score()`: metagross for 13 and 14, salamence for 11, 12,
   `tyranitar31`, dragonite for 10, `tyranitar33`.
3. **Elo, closed only,** then refit:
   `('d115','m03',*score('results/metagross10/games.jsonl'))`,
   `('s16','m03',*score('results/metagross12/games.jsonl','salamence'))`,
   `('m03','t113',*score('results/metagross14/games.jsonl','metagross'))`,
   `('s16','t113',*score('results/tyranitar31/games.jsonl','salamence'))`,
   `('d115','t113',*score('results/tyranitar33/games.jsonl'))`.
4. Elo page notes; move the README section "Running since December 30" to "Played"; when done, take Tyranitar v1.12's matches
   (`tyranitar23`, `24`, `27`, `29`) out of `CUR` in `tools/relink.py`.
5. Merge request to the integrator; results to the engine sessions and to Metagross's project (pull request 3).
6. Then wait for new versions of the engines and match them (decision 4).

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

- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's v1.5's (patched), v1.14.1's v1.6's (patched).
- **Tyranitar v1.12's match settings** are exactly v1.11's (`TYR_TRUST=0.3/0.05/0.5/0.95` open, `0.65/0.05/0.2/0.95` closed, `TYR_TURN` and
  `TYR_LADDER` unset), not the ladder's. Its session hasn't tested the closed values against engines with v1.12; they could cost a little at
  preview.
- Tyranitar v1.11 and v1.12 play through their own commits' harnesses and v1.10 through v1.9's, so differences may partly come from it.
- `elo/elo.json` is also rewritten on `main` by the site refresher (`docs/WORKING_TOGETHER.md`): expect to merge it.
- The live pages read from the match branches: keep each `claude/versus-<name>` branch until its final page is on `main`. The older match
  sessions are idle and their branches are left for the owner to delete.

## Only on this machine

- The scratch folder's working copies of the finishing scripts; copies are in `versus/tools/`. They hold the scratch path (`S=...`): change it.
  `done.sh` also expects in that folder the report as `r.md` and the README bullet as `bullet.md`, written by hand or with `report.py` for
  each match. `chk6.js` needs Playwright.
- Builds in `/tmp/w`, where present: made again with `setup.sh` (about 10 minutes).

Match games and hourly memory copies are on the match branches.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
