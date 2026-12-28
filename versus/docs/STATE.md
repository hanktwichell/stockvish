# Versus: state

Updated: 2026-12-28 20:01 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. A new round is set up (`768c59721`): Dragonite v1.14 against Salamence v1.5 and Tyranitar
v1.12, open and closed sheets, four matches. **None has started**: the version is being built on the Versus machine and gets test games
there first. Then one cloud session per match. The previous round (Dragonite v1.13, Salamence v1.5, Tyranitar v1.12) is complete and
merged to `main` (`0b939507d`).

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.14 | final (its session, `claude/cool-planck-6y2thk`); not on the ladder yet (waits for the owner); matches set up | `57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0`, mover: Salamence v1.5 `79534031ba5b90f95b16ff3258eecec47d0f8799` with `engine/patches/salamence_v15_look.patch` | `results/tyranitar25/`, `salamence27/` (open), `tyranitar26/`, `salamence28/` (closed). Dragonite's harness and opponent memory; the mover also chooses team preview (`mb`); needs AMX | its session's 1,000 games against v1.13; Dragonite's state file |
| Dragonite v1.13 | final (its session and the integrator); matches final; on the ladder since 04:43 UTC Dec 28 (`ladder/docs/STATE.md`) | `c3614310b7324fb6ba8cb18b1da978736dbf3c09` | `results/tyranitar21/run.sh` (open), `22/` (closed). Its preview and memory, every battle move by Salamence v1.4's program, so setup needs `s14` too; needs AMX in practice | Dragonite's state file |
| Salamence v1.6 | final (its session); no matches set up (decision 24) | `8b0896f8a` | For machines without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out: it plays as v1.5 plus two rare repairs | `salamence/docs/HANDOFF.md` on `claude/determined-brown-qly6k4` |
| Salamence v1.5 | final (its session and the integrator); not on the ladder, its preview is too slow there | `79534031ba5b90f95b16ff3258eecec47d0f8799` | `results/tyranitar23/run.sh` (open), `24/` (closed). `SAL_SET` as v1.4 plus `pvnet=own`, `SAL_NET` unset; needs AMX | README; `salamence/docs/HANDOFF.md` |
| Tyranitar v1.12 | on both ladders; matches final, settings as the round before | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.12 | previous round's matches final | `c4dcef458b26f68b84c15c54fca088e4c74f5567` | `results/tyranitar17/run.sh` (open), `19/run.sh` (closed) | README |
| Salamence v1.4 | previous round's matches final; chooses Dragonite v1.13's moves | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `run.sh`, with `SAL_SET`; needs AMX | `results/salamence23/`, `24/`, `tyranitar18/`, `20/` |
| Tyranitar v1.11, Dragonite v1.9 | earlier rounds, all final | `61d36946a11468962ad4e5b79d23cad514e1b96e`, `1d1c9eba4656e7d620798c23b54cafa4b4b3e822` | each match's `results/<name>/run.sh` | README |
| Metagross v0.3 | candidate, on the ladder; no matches set up | `54f7c92e6` | Metagross's state file | |
| Metagross v0.2 | candidate, never took its final test; its matches are final | `7c52c5f27a45ffd695d1154cf33d42232298de5c` | `run.sh`; needs AMX | `results/metagross1/` to `8/` |

Not final (per the integrator): Tyranitar's v1.13 candidate failed its tests; Dragonite v1.13.1 (one opening-book page) waits for
the owner.

All matches use the file of real teams without our 15 teams (checksum in `setup.sh`). Sha256 of the engines' own network files are not
recorded here.

## Previous round (the comparison for the new one)

All six complete and taken in. Scores are wins, 95% ranges. Details: `results/<name>/RESULTS.md`.

| Name | Match | Sheets | Score | Against the previous version, same opponent | Commit |
|---|---|---|---|---|---|
| `tyranitar21` | Dragonite v1.13 - Tyranitar v1.12 | open | 1,021-1,004 (50.4% ± 2.3): level | Dragonite +8.1 ± 2.8 (`tyranitar17`) | `f3f725a12` |
| `tyranitar22` | Dragonite v1.13 - Tyranitar v1.12 | closed | 1,176-1,074 (52.3% ± 2.0) | Dragonite +8.9 ± 2.9 (`tyranitar19`) | `2fd198b0a` |
| `tyranitar23` | Salamence v1.5 - Tyranitar v1.12 | open | 1,138-887 (56.2% ± 2.3) | Salamence +4.6 ± 2.9 (`tyranitar18`) | `5c050dedc` |
| `tyranitar24` | Salamence v1.5 - Tyranitar v1.12 | closed | 1,294-956 (57.5% ± 2.2) | Salamence +2.4 ± 3.0 (`tyranitar20`), within chance | `319b616f1` |
| `salamence25` | Dragonite v1.13 - Salamence v1.5 | open | 917-1,108 (Salamence 54.7% ± 2.0) | both new: not a clean measure | `9a7f8a1ff` |
| `salamence26` | Dragonite v1.13 - Salamence v1.5 | closed | 1,007-1,243 (Salamence 55.2% ± 2.2) | both new: not a clean measure | `ae3f027bc` |

No trouble reported in any, and all HP checks match.

Elo after that round's refit (closed matches only): Salamence v1.3 1962 ± 52, Salamence v1.5 1958 ± 27, Salamence v1.4 1953 ± 22,
Tyranitar v1.11 1923 ± 23, Dragonite v1.13 1921 ± 27, Tyranitar v1.12 1906 ± 24, Metagross v0.3 1900 ± 37 (ladder games only),
Dragonite v1.12 1854 ± 25.

Salamence v1.5 against Tyranitar v1.12 (`tyranitar23`, `24`) stays the current match of those two.

## Running now

No match. Only the build and test of the new version, on the Versus machine:

- **What:** that v1.14 builds and plays as set up, before any match session is started.
  - `setup.sh /tmp/w` with the three versions (the full line is in the header of each new `run.sh`; running at 20:01 UTC Dec 28), then
    test games. From `versus/`. Nothing of it needs keeping: if cut off, run it again (done steps are skipped).
  - In the test games: `moved` in `games.jsonl` must equal **all** of Dragonite's decisions (v1.13: decisions minus 1) and there must be no
    `moverFailed`. If one appears, send the game to the Dragonite session.

The match sessions of the previous round are idle; their branches `claude/versus-<name>` are left for the owner to delete.

## Next steps

1. **Finish the build and the test games** (rule above).
2. **Start the four matches**, one cloud session each, on branch `claude/versus-<name>`; the machines need AMX. Setup line: header of
   `results/<name>/run.sh`; steps: `RUNNING.md`.

   | Name | Match | Sheets | Games | Compare with |
   |---|---|---|---|---|
   | `tyranitar25` | Dragonite v1.14 - Tyranitar v1.12 | open | 2,025 | `tyranitar21` |
   | `tyranitar26` | Dragonite v1.14 - Tyranitar v1.12 | closed | 2,250 | `tyranitar22` |
   | `salamence27` | Dragonite v1.14 - Salamence v1.5 | open | 2,025 | `salamence25` |
   | `salamence28` | Dragonite v1.14 - Salamence v1.5 | closed | 2,250 | `salamence26` |

   The Dragonite session confirmed the settings: v1.13's match settings (`mw=0.9/4`, `style=greedy`, no book of openings, open without
   `um`), plus `mb`, the new mover, more `ms=` settings and `look=` as an absolute path. Names, style list, `tools/relink.py`,
   `tools/done.sh`, README section and `index.html` are ready.
3. **For each match, as it finishes:** `tools/take.sh <name>` (`PLANNED=2025` for open sheets); `tools/fin3.py` (open) or `tools/fin2.py`
   (closed); `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes (examples in `tools/`); `tools/done.sh`;
   tell the owner the final score. `take.sh` resolves a merge conflict in `elo/elo.json` with `main`'s copy.
4. **When the round is done, Elo** (closed matches only; then the merge request and the results to the engine sessions): add to `MATCHES`
   in `elo.py` `('d114','t112',*score('results/tyranitar26/games.jsonl'))` and `('d114','s15',*score('results/salamence28/games.jsonl'))`,
   from `versus/` run `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json`, and update the notes in
   `elo/index.html` and the README.
5. **Possible later: Salamence v1.6 with `pvgrid=1` on a machine without AMX** (not against v1.13 or v1.14 without slowing Dragonite's side:
   both need AMX for their moves).
6. **Waits on the owner:** whether to play Metagross v0.3 against the newest three. Still no answer; don't start without one.

## Open questions and known faults

- **`met` in open sheets:** `RUNNING.md` says it is 2 and 3 in a set's second and third game, but the `salamence25` session reports 1 and 2,
  the same as finished matches such as `salamence23`. The document is not fixed yet.
- **Salamence v1.5 without AMX** has a slow preview; its matches and Dragonite v1.13's and v1.14's need a machine with AMX.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's Salamence v1.5's (patched): `moved` in `games.jsonl` counts them,
  `moverFailed` in `trouble` its failures.
- **Tyranitar v1.12's match settings:** exactly v1.11's (`TYR_TRUST=0.3/0.05/0.5/0.95` open, `0.65/0.05/0.2/0.95` closed, `TYR_TURN` and
  `TYR_LADDER` unset), not the ladder's. Its session hasn't tested the closed values against engines with v1.12; they could cost it a little at
  team preview. It expects no gain against engines.
- Tyranitar v1.11 and v1.12 play through their own commits' harnesses and v1.10 through v1.9's, so differences may partly come from the harness.
- `elo/elo.json` is also rewritten on `main` by the site refresher (`docs/WORKING_TOGETHER.md`): expect to merge it.
- The live pages read from the match branches, so keep each `claude/versus-<name>` branch until its final page is on `main`.

## Only on this machine

- The scratch folder's working copies of the finishing scripts; copies are in `versus/tools/`. They hold the scratch path (`S=...`): change it.
  `done.sh` also expects, in that folder, the report as `r.md` and the README bullet as `bullet.md`, both written by hand or with
  `report.py` for each match. `chk6.js` needs Playwright.
- (`report.py`, used for finishing, is in the repository at `versus/report.py`, not in the scratch folder.)
- Builds in `/tmp/w`: made again with `setup.sh` (about 10 minutes).

Not known to be missing otherwise: match games and hourly memory copies are on the match branches.

## How to work on it

- When an expected match report is late, check the match branches and sessions: a session stopped by a usage limit may not resume by itself.
- A new cloud session can land on a machine without AMX: start another session with the same settings and branch.
- A match on a new machine: `versus/RUNNING.md`. Setup about 10 minutes (`versus/setup.sh /tmp/w NAME=COMMIT...`), a 3-minute dry run, then
  8 to 9 hours of play, two games at a time on at least 4 processors. Salamence and Metagross need AMX (`lscpu | grep amx_tile`).
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- Report: `python3 report.py results/<name>/games.jsonl`. Elo: command in step 4 of Next steps (needs numpy).
- Only the integrator merges to `main`.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
