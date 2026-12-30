# Versus: state

Updated: 2026-12-29 20:35 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. All rounds up to **Dragonite v1.15** (closed sheets only) are finished, taken in and in the Elo
fit. **Nothing is running.** Next: confirm that the integrator has merged `99ca29fc4`, then wait for new versions; one proposal for eight
more matches waits on the owner.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.15 | final; closed sheets only (for open sheets v1.14.1 stays newest); listed in `ladder/versions.json` for the normal ladder, no start time there when checked at 20:35 UTC Dec 29; matches final | `30ceec1c2c858c2c729b51198ab9971f480eed33` (on `claude/cool-planck-6y2thk`) | v1.14.1's with `mo` instead of `mb`: preview by the mover, battle moves its own. Mover: Salamence v1.6 `8b0896f8` with `salamence_v16_look.patch` and `salamence_v16_preview_time.patch`, both from `30ceec1c` | Its session: 148-252 v. v1.14.1, but +0.63 ± 0.34 points a move on ladder players' real replies; `results/salamence31/`, `tyranitar29/`; Elo 1863 ± 26 |
| Dragonite v1.14.1 | final; on the ladder (best of three since 02:47 UTC Dec 29, goes on there; normal ladder since 06:30 UTC, where v1.15 takes its place); matches final | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 with `engine/patches/salamence_v16_look.patch` | `results/tyranitar27/`, `salamence29/` (open), `tyranitar28/`, `salamence30/` (closed); without AMX | `ladder/versions.json` on `main`; each `RESULTS.md` |
| Salamence v1.6 | final; on the ladder since 07:05 UTC Dec 29; matches v. v1.14.1 final; no match v. Tyranitar v1.12 | `8b0896f8ad117529aa256e08ba48906280168b40` | Without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out (plays as v1.5 plus two rare repairs) | `salamence/docs/HANDOFF.md` on its branch |
| Dragonite v1.14 | matches final; did not go on the ladder (preview too slow without AMX) | `57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0`, mover: Salamence v1.5 with `engine/patches/salamence_v15_look.patch` | `results/tyranitar25/`, `salamence27/` (open), `tyranitar26/`, `salamence28/` (closed); needs AMX | each `RESULTS.md` |
| Salamence v1.5 | final; matches final | `79534031ba5b90f95b16ff3258eecec47d0f8799` | `results/tyranitar23/run.sh` (open), `24/` (closed); needs AMX | README |
| Tyranitar v1.12 | on both ladders when last checked; matches final | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.13 | replaced by v1.14.1; matches final | `c3614310b7324fb6ba8cb18b1da978736dbf3c09` | `results/tyranitar21/run.sh`, `22/`; moves by Salamence v1.4 (setup needs `s14`); needs AMX | README |
| Older (Salamence v1.4, Dragonite v1.12 and v1.9, Tyranitar v1.11, Metagross v0.2) | matches final | in each match's `results/<name>/run.sh` | the same | README |
| Metagross v0.3 | on the ladder (normal); no matches set up | `54f7c92e6` | Metagross's state file | |

There is no Salamence v1.7 or Tyranitar v1.13 to match yet (as told Dec 29; Tyranitar's v1.13 candidate failed its tests). All matches
use the file of real teams without our 15 teams (checksum in `setup.sh`). Sha256 of the engines' own network files are not recorded here.

## Running now

Nothing (no match, no helper session).

## Latest results and Elo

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

**Merge:** request for `99ca29fc4` sent to the integrator, not confirmed; `origin/main` did not contain it at 20:35 UTC Dec 29.
The results have been sent to the three engine sessions.

## Next steps

1. **Confirm the merge** of `99ca29fc4`: `git fetch origin main && git merge-base --is-ancestor 99ca29fc4 origin/main && echo merged`.
2. **Wait for new versions** of the engines, then match them (decision 4).
3. **Waits on the owner** (asked, no answer; don't start without a yes): eight matches, open and closed: Salamence v1.6 against Tyranitar
   v1.12 (never played; v1.6 is on both ladders since Dec 29), and Metagross v0.3 against the newest Dragonite, Salamence and Tyranitar.
   The owner wrote "keep cooking, tell me when it's done" on Dec 29; it was not taken as a yes.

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
