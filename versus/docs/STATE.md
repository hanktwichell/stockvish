# Versus: state

Updated: 2026-12-28 10:14 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. The round between Dragonite v1.13, Salamence v1.5 and Tyranitar v1.12 (six matches) started
about 00:58-01:03 UTC Dec 28: all three open-sheet matches are final, `salamence25` (`9a7f8a1ff`),
`tyranitar21` (`f3f725a12`) and `tyranitar23` (`5c050dedc`), and so is the closed-sheet `salamence26` (`ae3f027bc`), all pushed and not
yet merged to `main`; the other two closed-sheet matches (`tyranitar22`, `tyranitar24`) are still running. The round's live pages are on `main`
(`5e6352ab4`) and live, per the integrator. The last round (with Dragonite v1.12 and Salamence v1.4) is final and on `main`
(`966b8a19f`, merge `b884af5e3`).
Next: take each of the other two matches as it finishes, then refit the Elo. The owner asked to keep going and to be told when it's done.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.13 | final (its session and the integrator); playing now; goes on the ladder after v1.12's 250 games | `c3614310b7324fb6ba8cb18b1da978736dbf3c09` | `results/tyranitar21/run.sh` (open), `22/` (closed). Its preview and memory, every battle move by Salamence v1.4's program, so setup needs `s14` too; needs AMX in practice | Dragonite's state file |
| Salamence v1.5 | final (its session and the integrator); not on the ladder, its preview is too slow there | `79534031ba5b90f95b16ff3258eecec47d0f8799` | `results/tyranitar23/run.sh` (open), `24/` (closed, playing now). `SAL_SET` as v1.4 plus `pvnet=own`, `SAL_NET` unset; needs AMX | README; `salamence/docs/HANDOFF.md` |
| Tyranitar v1.12 | on both ladders; playing now, settings as last round | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | `TYR_TRUST` v1.11's, in each `run.sh` | README |
| Dragonite v1.12 | last round's matches final | `c4dcef458b26f68b84c15c54fca088e4c74f5567` | `results/tyranitar17/run.sh` (open), `19/run.sh` (closed) | README |
| Salamence v1.4 | last round's matches final; chooses Dragonite v1.13's moves | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `run.sh`, with `SAL_SET`; needs AMX | `results/salamence23/`, `24/`, `tyranitar18/`, `20/` |
| Tyranitar v1.11, Dragonite v1.9 | earlier rounds, all final | `61d36946a11468962ad4e5b79d23cad514e1b96e`, `1d1c9eba4656e7d620798c23b54cafa4b4b3e822` | each match's `results/<name>/run.sh` | README |
| Metagross v0.3 | candidate, on the ladder; no matches set up | `54f7c92e6` | Metagross's state file | |
| Metagross v0.2 | candidate, never took its final test; its matches are final | `7c52c5f27a45ffd695d1154cf33d42232298de5c` | `run.sh`; needs AMX | `results/metagross1/` to `8/` |

Coming, not for this round: Salamence v1.6 (in testing, made for machines without AMX) and Tyranitar v1.13 (not finished).

All matches use the file of real teams without our 15 teams (checksum in `setup.sh`). Sha256 of the engines' own network files are not
recorded here.

## Finished this round

- **`salamence25`** (Dragonite v1.13 - Salamence v1.5, open sheets), complete and taken in at `9a7f8a1ff`: Salamence won 1,108-917
  (54.7% ± 2.0), sets 386-289. No trouble, no `moverFailed`; all 21,170 of Dragonite's battle moves came from Salamence v1.4's program;
  104,224 HP checks all match. Dragonite did 4.8 points better (± 2.9) than in `salamence23` (v1.12 against Salamence v1.4), but both
  engines are new, so it isn't a clean measure of either. Open sheets, so no Elo line. Details: `results/salamence25/RESULTS.md`.
- **`tyranitar21`** (Dragonite v1.13 - Tyranitar v1.12, open sheets), complete and taken in at `f3f725a12`: Dragonite won 1,021-1,004
  (50.4% ± 2.3), sets 344-331: level. Dragonite did 8.1 points better (± 2.8) than v1.12 against the same Tyranitar (`tyranitar17`), a clean
  comparison; all 21,933 of v1.13's battle moves came from Salamence v1.4's program. No trouble; 107,384 HP checks all match. Open sheets,
  so no Elo line. Details: `results/tyranitar21/RESULTS.md`.
- **`tyranitar23`** (Salamence v1.5 - Tyranitar v1.12, open sheets), complete and taken in at `5c050dedc`: Salamence won 1,138-887
  (56.2% ± 2.3), sets 390-285. Salamence v1.5 did 4.6 points better (± 2.9) than v1.4 against the same Tyranitar (`tyranitar18`) on these
  15 teams; with the teams drawn afresh the gain is -0.5 to +9.8, so it is less sure for other teams. No trouble; 110,648 HP checks all
  match. Open sheets, so no Elo line. Details: `results/tyranitar23/RESULTS.md`.
- **`salamence26`** (Dragonite v1.13 - Salamence v1.5, closed sheets), complete and taken in at `ae3f027bc`: Salamence won 1,243-1,007
  (55.2% ± 2.2). Dragonite did 9.3 points better (± 2.8) than v1.12 against Salamence v1.4 (`salamence24`), but both engines are new, so it
  isn't a clean measure of either. No trouble; all 23,931 of Dragonite's battle moves came from Salamence v1.4's program; 117,612 HP
  checks all match. Its Elo line is not added yet: it goes in with `tyranitar22`'s and `tyranitar24`'s. Details:
  `results/salamence26/RESULTS.md`.
- The integrator gets the merge request, and the engine sessions their results, once the round is complete.

## Running now

The round of Dec 28, set up in `1428b56a0`. Tests how the three newest versions do against each other. Each match has one cloud session
on branch `claude/versus-<name>`, titled "Versus: <A> vs <B>, open/closed sheets", with "(2nd machine)" added for `tyranitar21`,
`salamence25` and `salamence26`. All six (four since finished: the open-sheet ones and `salamence26`) reported a clean short test, AMX present and a first push; all six branches had match games pushed
by 01:04 UTC. Started about 00:58-01:03 UTC Dec 28, expected end about 09:30-11:00 UTC.
Games in the last pushed commit, 09:00-09:04 UTC: `tyranitar22` 2,049 of 2,250; `tyranitar24` 2,036 of 2,250.

| Name | Match | Sheets, games | Compare with | Setup commits (`run.sh` header) |
|---|---|---|---|---|
| `tyranitar22` | Dragonite v1.13 - Tyranitar v1.12 | closed, 2,250 | `tyranitar19` | `d113`, `s14`, `t112` |
| `tyranitar24` | Salamence v1.5 - Tyranitar v1.12 | closed, 2,250 | `tyranitar20` | `s15`, `t112` |

- Session ids: `tyranitar21` `session_012Cc21VKEa2LZja6pMNEph1`; `tyranitar22` `session_012Cc21WtnUFw7YeGTSJLcYN`; `tyranitar23`
  `session_012Cc21YpvLrRJ1dTrXziAas`; `tyranitar24` `session_012Cc21V52KFDwARN6yS3JdK`; `salamence25` `session_012Cc21W4wsLZgfJpVAWX8Td`;
  `salamence26` `session_012Cc21YbMmSCcm1ZE3JiHDV`.
- The first sessions for `tyranitar21`, `salamence25` and `salamence26` landed on machines without AMX and stopped before setup with no games
  played; they were told not to start or push.
- Dragonite is side A in `salamence23` to `26` alike.

## Next steps

1. **Watch `tyranitar22` and `tyranitar24`** until they end (expected about 09:30-11:00 UTC).
2. **As each match finishes:** `tools/take.sh <name>` (`PLANNED=2025` for open sheets); `tools/fin3.py` (open) or `tools/fin2.py` (closed),
   compared as in the table above; `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes (examples in
   `tools/`); `tools/done.sh`; tell the owner the final score. `take.sh` resolves a merge conflict in `elo/elo.json` with `main`'s copy.
   `NAMES`, the style list, `tools/relink.py`, `tools/done.sh`, the README section and `index.html` are ready.
3. **When the round is done, Elo** (closed matches only; then the merge request and the results to the engine sessions): add to `MATCHES` in `elo.py`
   - `('d113','t112',*score('results/tyranitar22/games.jsonl'))`
   - `('s15','t112',*score('results/tyranitar24/games.jsonl','salamence'))`
   - `('d113','s15',*score('results/salamence26/games.jsonl'))`

   then from `versus/` run `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json`; update the notes in
   `elo/index.html` and the README; send the commit to the integrator and the results to the engine sessions.
4. **Waits on the owner:** whether to play matches with Metagross v0.3. Asked, no answer yet.

## Open questions and known faults

- **`met` in open sheets:** `RUNNING.md` says it is 2 and 3 in a set's second and third game, but the `salamence25` session reports 1 and 2,
  the same as finished matches such as `salamence23`. The document is not fixed yet.
- **Salamence v1.5 without AMX** has a slow preview; its matches and Dragonite v1.13's need a machine with AMX.
- **Salamence v1.5 fault:** a Zoroark on its own team can lead to an illegal move. Look at the fallbacks for teams with one.
- **Dragonite v1.13's moves** are Salamence v1.4's: `moved` in `games.jsonl` counts them, `moverFailed` in `trouble` its failures.
- **Tyranitar v1.12's match settings:** exactly v1.11's (`TYR_TRUST=0.3/0.05/0.5/0.95` open, `0.65/0.05/0.2/0.95` closed, `TYR_TURN` and
  `TYR_LADDER` unset), not the ladder's. Its session hasn't tested the closed values against engines with v1.12; they could cost it a little at
  team preview. It expects no gain against engines.
- Tyranitar v1.11 and v1.12 play through their own commits' harnesses and v1.10 through v1.9's, so differences may partly come from the harness.
- `elo/elo.json` is also rewritten on `main` by the site refresher (`docs/WORKING_TOGETHER.md`): expect to merge it.
- The live pages read from the match branches, so keep each `claude/versus-<name>` branch until its final page is on `main`. Finished match
  sessions are idle; their branches are left for the owner to delete.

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
