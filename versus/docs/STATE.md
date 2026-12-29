# Versus: state

Updated: 2026-12-29 08:06 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. The round with Dragonite v1.14 is complete (`salamence27`, `salamence28`, `tyranitar25`,
`tyranitar26`); its results are not yet on `main`. Of v1.14.1's four matches without AMX, `salamence29`, `salamence30` and `tyranitar27` are
complete and taken in; one is running (`tyranitar28`, due about 08:45 UTC Dec 29). The very next step is to take it in, then the Elo lines and
refit, and the merge request to the integrator. The round with Dragonite v1.13 is complete and merged to `main` (`0b939507d`).

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.14.1 | final; replaces v1.14 for machines without AMX (the ladder's); **not on the ladder yet** (waits for the owner's yes); 3 matches final, 1 running | `669ed34fa3804d9d5fa88f9a904460c2aae04f43`, mover: Salamence v1.6 `8b0896f8ad117529aa256e08ba48906280168b40` with `engine/patches/salamence_v16_look.patch` | `results/tyranitar27/`, `salamence29/` (open), `tyranitar28/`, `salamence30/` (closed). Settings under Running now; no AMX needed | its session, without AMX, against v1.13: 564-436 closed, 558-442 open |
| Dragonite v1.14 | all four matches final; **will not go on the ladder** (see Open questions) | `57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0`, mover: Salamence v1.5 `79534031ba5b90f95b16ff3258eecec47d0f8799` with `engine/patches/salamence_v15_look.patch` | `results/tyranitar25/`, `salamence27/` (open), `tyranitar26/`, `salamence28/` (closed). Dragonite's harness and opponent memory; the mover also chooses team preview (`mb`); needs AMX | its session's 1,000 games against v1.13; Dragonite's state file |
| Dragonite v1.13 | final (its session and the integrator); matches final; on the ladder since 04:43 UTC Dec 28 (`ladder/docs/STATE.md`) | `c3614310b7324fb6ba8cb18b1da978736dbf3c09` | `results/tyranitar21/run.sh` (open), `22/` (closed). Its preview and memory, every battle move by Salamence v1.4's program, so setup needs `s14` too; needs AMX in practice | Dragonite's state file |
| Salamence v1.6 | final (its session); against Dragonite v1.14.1, open and closed matches final; chooses v1.14.1's moves, patched | `8b0896f8ad117529aa256e08ba48906280168b40` | For machines without AMX: v1.5's `SAL_SET` plus `pvgrid=1`. With AMX leave `pvgrid` out: it plays as v1.5 plus two rare repairs | `salamence/docs/HANDOFF.md` on `claude/determined-brown-qly6k4` |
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

## Previous round (the comparison for v1.14)

All six complete; table in the README, details in `results/<name>/RESULTS.md`. Dragonite v1.13 - Tyranitar v1.12: `tyranitar21` (open)
50.4% ± 2.3, `tyranitar22` (closed) 52.3% ± 2.0 for Dragonite. Salamence v1.5 - Tyranitar v1.12: `tyranitar23` 56.2% ± 2.3,
`tyranitar24` 57.5% ± 2.2 for Salamence (still the current match of those two). Dragonite v1.13 - Salamence v1.5: `salamence25`
Salamence 54.7% ± 2.0, `salamence26` 55.2% ± 2.2.

Elo after that round's refit (closed matches only): Salamence v1.3 1962 ± 52, v1.5 1958 ± 27, v1.4 1953 ± 22, Tyranitar v1.11 1923 ± 23,
Dragonite v1.13 1921 ± 27, Tyranitar v1.12 1906 ± 24, Metagross v0.3 1900 ± 37 (ladder games only), Dragonite v1.12 1854 ± 25.

## The v1.14 round (complete)

All complete and clean on every check, pushed to this branch; their results are not yet on `main` (only `match.json` and `run.sh`).
Details: `results/<name>/RESULTS.md`. README section marked "Played"; the four are out of the pages' link lists (`tools/relink.py`), their pages
stay at their addresses.

| Match | Against, sheets | Dragonite v1.14 - opponent | v1.14 against v1.13 in the same pairings | Taken in |
|---|---|---|---|---|
| `salamence27` | Salamence v1.5, open | 1,016-1,009 (50.2% ± 2.0): level | 4.9 points better ± 2.9 (`salamence25`) | `162055f71` |
| `salamence28` | Salamence v1.5, closed | 1,079-1,171 (48.0% ± 1.8, Elo -14) | 3.2 points better ± 3.0 (`salamence26`) | `b103b9646` |
| `tyranitar25` | Tyranitar v1.12, open | 1,112-913 (54.9% ± 2.0) | 4.5 points better ± 2.8 (`tyranitar21`) | `f492bf50a` |
| `tyranitar26` | Tyranitar v1.12, closed | 1,244-1,006 (55.3% ± 2.2, Elo +37) | 3.0 points better ± 2.8 (`tyranitar22`) | `271be305b` |

## v1.14.1's results so far

- **`salamence29`** (against Salamence v1.6, open sheets, 2,025 games, without AMX), taken in at `608ecfc28`: Dragonite 1,006 - Salamence
  1,019 (49.7% ± 2.2, level); sets 348-327 to Dragonite. Clean on every check; in one game Salamence's preview ran without the wide network
  (`35 battle`), noted in `results/salamence29/RESULTS.md`. Open sheets, so no Elo line.
- **`tyranitar27`** (against Tyranitar v1.12, open sheets, 2,025 games, without AMX), taken in at `a5d5d8ae8`: Dragonite 1,090 -
  Tyranitar 935 (53.8% ± 2.1); sets 372-303 to Dragonite. Clean on every check. Open sheets, so no Elo line.
- **`salamence30`** (against Salamence v1.6, closed sheets, 2,250 games, without AMX), taken in at `e32e5facc`: Salamence 1,188 -
  Dragonite 1,062 (47.2% ± 1.7, Elo -19). Clean on every check. Its Elo line goes in with the others (Next steps 3).

## Running now

One match, in its own cloud session, on branch `claude/versus-tyranitar28`. Session title: "Versus: Dragonite v1.14.1 vs <opponent>,
<open or closed> sheets" (here Tyranitar v1.12, closed).

| Name | Match | Sheets | Session | Games played, about 08:02 UTC Dec 29 |
|---|---|---|---|---|
| `tyranitar28` | v1.14.1 - Tyranitar v1.12 | closed | `session_012Cc21ZQPWEhrWsrCKtyFuF` | 2,103 of 2,250 |

- **What it tests:** which of the two is stronger with closed sheets; it counts toward the Elo.
- **Command and settings:** setup line in the header of `results/tyranitar28/run.sh`; steps in `RUNNING.md`; from `versus/`, on
  `claude/versus-tyranitar28`. Output: `results/tyranitar28/` on that branch, pushed during the run.
- **If cut off:** check the branch for pushed games and follow `RUNNING.md`; don't read half a match as a result.
- **Reading:** the complete match only.

**v1.14.1's matches** (all four, the finished ones included): started about 23:43-23:47 UTC Dec 28; the one still running is expected to end about
08:45 UTC Dec 29. The Versus machine's 20 test games and
each session's short test were clean (`moved` equals all decisions, `preview` "35 both"). All four machines had AMX, turned off by
`SAL_NOTILES=1`.
- **Setup:** `setup.sh W` with `d1141=669ed34fa3804d9d5fa88f9a904460c2aae04f43`,
  `s16d=8b0896f8ad117529aa256e08ba48906280168b40+669ed34fa3804d9d5fa88f9a904460c2aae04f43:engine/patches/salamence_v16_look.patch`,
  then `t112=fb5280ef8c84b9f03cd882c9067837fdb8edb90e` or `s16=8b0896f8ad117529aa256e08ba48906280168b40`.
- **Settings** (confirmed by the Dragonite and Salamence sessions): `SAL_NOTILES=1` for all Salamence programs, previews capped at `pn=35`
  searches on both sides, `pvgrid=1`, `SAL_NET` unset.
- **Check** `preview` in `games.jsonl`: `35 both` expected; less means an overloaded machine, `judge battle` means the wide network wasn't
  used.
- **Reading:** they are "without AMX, 35 searches": don't compare with the AMX rounds without saying so, so there is no clean older match.
  Moves still go by the clock, on machines faster than the ladder's.

The match sessions of v1.14's round and the one before are idle; their branches `claude/versus-<name>` are left for the owner to delete.

## Next steps

1. **Watch `tyranitar28`** (above).
2. **When it finishes:** `tools/take.sh <name>` (`PLANNED=2025` for open sheets); `tools/fin3.py` (open) or `tools/fin2.py`
   (closed); `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes (examples in `tools/`); `tools/done.sh`;
   tell the owner the final score. `take.sh` resolves a merge conflict in `elo/elo.json` with `main`'s copy.
3. **Then, with all four of v1.14.1's in:** Elo (closed matches only): add to `MATCHES` in `elo.py`
   `('d114','t112',*score('results/tyranitar26/games.jsonl'))`, `('d114','s15',*score('results/salamence28/games.jsonl'))`,
   `('d1141','t112',*score('results/tyranitar28/games.jsonl'))`, `('d1141','s16',*score('results/salamence30/games.jsonl'))`.
   From `versus/` run `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json`; update the notes in
   `elo/index.html` and the README; change the v1.14.1 section's "Running since" in the README to "Played"; then the merge request to the integrator and the results to the
   engine sessions.
4. **Not planned for now:** Salamence v1.6 against Tyranitar v1.12 without AMX.
5. **Waits on the owner:** whether to play Metagross v0.3 against the newest three (no answer; don't start without one), and the yes for
   putting v1.14.1 on the ladder.
6. **Merged:** the live pages for v1.14.1 (`aceeb1fe2`) are on `main`.

## Open questions and known faults

- **Dragonite v1.14 will not go on the ladder:** without AMX its preview gets a median of 17.5 searches in 8 s (the integrator's timing
  on the ladder machine). Its matches show it at its best on machines with AMX. v1.14.1 replaces it for machines without.
- **Salamence v1.5 without AMX** has a slow preview; its matches and Dragonite v1.13's and v1.14's need a machine with AMX.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite's movers:** v1.13's moves are Salamence v1.4's, v1.14's Salamence v1.5's (patched), v1.14.1's Salamence v1.6's (patched): `moved` in `games.jsonl` counts them,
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
  8 to 9 hours of play, two games at a time on at least 4 processors. The matches with AMX versions need it (Salamence v1.4 and v1.5, Metagross;
  `lscpu | grep amx_tile`); the v1.14.1 round doesn't.
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- Report: `python3 report.py results/<name>/games.jsonl`. Elo: command in step 3 of Next steps (needs numpy).
- Only the integrator merges to `main`.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
