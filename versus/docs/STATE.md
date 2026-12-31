# Versus: state

Updated: 2026-12-31 02:40 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. The ten-match round of Tyranitar v1.13 and Metagross v0.3 is complete and in `main`.
**Of Metagross v0.4's three closed-sheet matches** (against Dragonite v1.15, Salamence v1.6 and Tyranitar v1.13, started 17:14 UTC
Dec 30), `metagross16` is final and taken in; `metagross15` and `17` are still running and nearly done. Next: finish those two.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.15 | final; made for closed sheets only (with open ones v1.14.1 stays newest); matches `salamence31`, `tyranitar29`, `metagross10`, `tyranitar33` final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | its session's tests; our matches; Elo 1867 ± 23 |
| Dragonite v1.14.1 | final; matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | without AMX; `results/tyranitar27/`, `28/`, `32/`, `salamence29/`, `30/`, `metagross9/` | `ladder/versions.json` on `main`; each `RESULTS.md` |
| Salamence v1.6 | final; matches with open sheets final (v. v1.14.1, Tyranitar v1.13, Metagross v0.3), closed v. Metagross v0.3 and Tyranitar v1.13 final | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Tyranitar v1.13 | final since 01:42 UTC Dec 30; on both ladders since 02:19 UTC; `tyranitar30` to `33`, `metagross13`, `14` final | `b259b8a74de990c1cee66cba4e1f930a700ec943` (on `claude/bold-fermat-k1jrsz`) | v1.12 with its own network choosing the moves to search; match settings as v1.12's (`TYR_TURN` unset: ladder only) | Tyranitar's state file |
| Metagross v0.4 | on the normal ladder since 16:55 UTC Dec 30 (best of three stays on v0.2); `metagross16` final, `15` and `17` running | `ef59aac25bc7c9cde8746a5eeb0a266ff4448a85` (on `claude/nice-allen-92zq92`) | v0.3 with `MG_SET` `pk=0.5` (preview expects, for half, what ladder opponents bring, from `metagross/nets/picks.json`) and an Imprison repair; same network n122 (sha256 below) | README; decisions 42, 43 |
| Metagross v0.3 | replaced by v0.4 on the normal ladder; `metagross9` to `14` final | `54f7c92e6008b5ffd49fcd51b87d5fe952a31c3c` (on `claude/nice-allen-92zq92`) | network n122, sha256 `7995213d4e32e4b607d92602a352c7cd5904ca6639b4591aafac049f2ef03efc`; match settings in each `run.sh` and decisions 37, 38, 40 | Metagross's state file; its project has not tested v0.3 with open sheets |
| Tyranitar v1.12 | replaced by v1.13; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.14, v1.13; Salamence v1.5, v1.4; older | replaced; matches final | v1.14 `57d75356`, v1.13 `c3614310`, Salamence v1.5 `79534031`; full ones in each `run.sh` | `results/<name>/run.sh`; these need AMX | README |

There is no Salamence v1.7 to match yet (as told Dec 29). All matches use the file of real teams without our 15 teams (checksum in
`setup.sh`). Sha256 of the engines' own network files are not recorded here, except Metagross's.

## Running now

**Metagross v0.4**, closed sheets, 2,250 games each, without AMX (decision 42), set up in `a7413f7d0` (by `tools/gen20.py`; in `main`
since `9ef65063d`). Each match is its own cloud session on its own branch.

| Match | Pairing (side A first) | Session | Branch | Baseline (v0.3) | Last seen |
|---|---|---|---|---|---|
| `metagross15` | Dragonite v1.15 v. Metagross v0.4 | `session_012Cc21XsZp5SAioCkZKx6kD` | `claude/versus-metagross15` | `metagross10` | 2,207 games on the branch (commit of 02:38 UTC Dec 31) |
| `metagross17` | Metagross v0.4 v. Tyranitar v1.13 | `session_012Cc21YWogQ2snqceCa6oDB` | `claude/versus-metagross17` | `metagross14` | 2,223 games at 02:35 UTC Dec 31 |

- **Command** (in each match session): `versus/results/<name>/run.sh W`; the `setup.sh` line that makes `W`, and all settings, are in the
  header and body of that file.
- **Output:** `versus/results/<name>/games.jsonl` on the match branch, not there yet for these two; their live pages' files
  (`versus/<name>/`) are.
- **Reading rule, set beforehand:** compare each with its baseline (same conditions and pairing), pairing by pairing:
  from `versus/`, `python3 tools/fin2.py results/metagross15/games.jsonl results/metagross10/games.jsonl` (likewise 17/14).
  The new preview was learned from ladder players, so engine matches may not show a gain.
- **If cut off:** `run.sh W` again goes on from the games already written (see `RUNNING.md`); don't read half a match as a result.

## Next steps

1. **When `metagross15` and `17` end:** `tools/take.sh`, `tools/fin2.py`, notes (see "Finishing a match"); add to `MATCHES` in `elo.py`
   `('d115','m04', ...metagross15)`, `('s16','m04', ...metagross16, 'salamence')`, `('m04','t113', ...metagross17, 'metagross')`
   (`metagross16` is not in `elo.py` yet either); refit; update the Elo page notes; in the README change "Running since" to "Played".
2. **Then** ask the integrator to merge (`25847634b`, `metagross16`'s result, is not in `origin/main` at this update); send results to the
   engine sessions and, through the integrator, to Metagross's project.
3. **When a newer version of an engine is final,** match it against the newest of the others, without asking (owner's standing request,
   decision 4). Tyranitar v1.14 and the next Dragonite are in development, not ready.

## Latest results and Elo

**`metagross16`, final** (closed sheets, without AMX, `25847634b`): Salamence v1.6 **1,464-786** Metagross v0.4 (65.1% ± 1.9, 95%).
On the same pairings Metagross v0.4 did 1.8 points worse (± 2.5) than v0.3 in `metagross12`: within chance. Checks clean; no
fallbacks on either side. Full notes: `results/metagross16/RESULTS.md`.

The last finished round (ten matches, Dec 30, without AMX) is in `main` (`a104f473c`, `829e27a6f`); the integrator recounted all ten.
Scores are in `README.md`. The closed-sheet v0.3 results that v0.4 is compared with (first name's share, 95% range):

| Match | Result |
|---|---|
| `metagross10` | Dragonite v1.15 **1,157-1,093** Metagross v0.3 (51.4% ± 2.4) |
| `metagross12` | Salamence v1.6 **1,424-826** Metagross v0.3 (63.3% ± 2.0) |
| `metagross14` | Metagross v0.3 **885-1,365** Tyranitar v1.13 (39.3% ± 2.1) |

**Elo** as refitted in `829e27a6f`: Salamence v1.6 1946 ± 23, Tyranitar v1.13 1928 ± 24, Dragonite v1.14.1 1926 ± 23, Dragonite v1.15
1867 ± 23, Metagross v0.3 1857 ± 23. Current values: `elo/elo.json` (also refreshed on `main`).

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
