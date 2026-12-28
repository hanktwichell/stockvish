# Versus: state

Updated: 2026-12-28 00:31 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. No match is running. The round between Dragonite v1.12, Tyranitar v1.12 and Salamence v1.4 is
final and published (`versus/README.md`), with its closed matches in the Elo (commit `966b8a19f`, sent to the integrator, not on `main` at
00:30 UTC Dec 28). Next: confirm that Dragonite v1.13 and Salamence v1.5 are final and get their match settings, then play the next round.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.13 | next round's candidate, merged; Salamence v1.4 chooses its moves; no matches here yet | `c3614310b` (merge `f8b28fc91`), with Salamence v1.4's released binary, by Dragonite's state file | Versus's match settings not confirmed | Dragonite's state file |
| Salamence v1.5 | next round's candidate, merged; kept off the ladder because its preview is slow without AMX | `79534031b` | match settings not confirmed; its session was asked | Salamence's state file |
| Tyranitar v1.12 | on both ladders; last round's matches final; in the next round | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | last round's `results/tyranitar17/` to `20/run.sh` (`TYR_TRUST` v1.11's) | README |
| Dragonite v1.12 | last round's matches final | `c4dcef458b26f68b84c15c54fca088e4c74f5567` | `results/tyranitar17/run.sh` (open), `19/run.sh` (closed) | README |
| Salamence v1.4 | last round's matches final | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `run.sh`, with `SAL_SET`; needs AMX | `results/salamence23/`, `24/`, `tyranitar18/`, `20/` |
| Tyranitar v1.11, Dragonite v1.9 | earlier rounds, all final | `61d36946a11468962ad4e5b79d23cad514e1b96e`, `1d1c9eba4656e7d620798c23b54cafa4b4b3e822` | each match's `results/<name>/run.sh` | README |
| Metagross v0.3 | candidate, on the ladder: 356 ladder games, Elo 1918 ± 47; no matches set up | `54f7c92e6` | Metagross's state file | |
| Metagross v0.2 | candidate, never took its final test; its matches are final | `7c52c5f27a45ffd695d1154cf33d42232298de5c` | `run.sh`; needs AMX | `results/metagross1/` to `8/` |

All matches use the file of real teams without our 15 teams (checksum in `setup.sh`). Sha256 of the engines' own network files are not
recorded here.

## Running now

Nothing.

**How a match runs:** each in its own cloud session on branch `claude/versus-<name>`, pushing partial results about every 5 minutes, and resuming
after a stop (`versus/RUNNING.md`). Command there: `MINUTES=115 versus/results/<name>/run.sh W`, again until complete; `W` comes from `setup.sh`
with the commits named at the top of each `run.sh`. Output: `versus/<name>/` (page) and `versus/results/<name>/saved/` (hourly copies of games and
memories), both pushed. A plan usage limit can stop match sessions without a report: if a report is late, check the branches and wake the
session by message.

**Rule for reading:** only the full number of games, with 95% intervals; no early partial numbers.
Open sheets: 675 sets of three, all three games always played, new player names each set. Closed sheets: 10 games a pairing; memories
start empty and last the whole match.

## Next steps

1. **Waits on the engine sessions and the integrator:** are Salamence v1.5 and Dragonite v1.13 final, and what are their exact match settings?
   Asked, no confirmation yet.
2. **When confirmed:** play Dragonite v1.13, Salamence v1.5 and Tyranitar v1.12 against each other, open and closed, set up like the last
   round, each match in a new cloud session.
   - Adapt `tools/gen12b.py` (it writes `run.sh` and `match.json` from an earlier round's).
   - Also update: `NAMES` and the style list in `elo.py`, `CUR` in `tools/relink.py`, the anchors in `tools/done.sh`, the redirect in
     `versus/index.html`, `.gitignore`, and a README section.
3. **As each match finishes:** `tools/take.sh <name>` (`PLANNED=2025` for open sheets); `tools/fin3.py` (open) or `tools/fin2.py` (closed),
   compared with the matching match of the round just finished; `python3 report.py results/<name>/games.jsonl`; write the "How to read it"
   notes (examples in `tools/`); `tools/done.sh`; tell the owner the final score. `take.sh` resolves a merge conflict in `elo/elo.json` with
   `main`'s copy.
4. **When the round is done, Elo** (closed matches only): add them to `MATCHES` in `elo.py`, then from `versus/` run
   `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json`; update the notes in `elo/index.html` and the
   README; send the commit to the integrator and the results to the engine sessions.
5. **Waits on the owner:** whether to play matches with Metagross v0.3. Asked, no answer yet.

## Open questions and known faults

- **Salamence v1.5 without AMX** has a slow preview; matches with Salamence need a machine with AMX.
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
- `versus/results/tyranitar21/` (open) and `22/` (closed), Dragonite v1.13 against Tyranitar v1.12: `run.sh` and `match.json` were being
  written at 00:31 UTC Dec 28, not committed or run. Made again by adapting `tools/gen12b.py`; time not recorded.
- Builds in `/tmp/w`: made again with `setup.sh` (about 10 minutes).

Not known to be missing otherwise: match games and hourly memory copies are on the match branches.

## How to work on it

- When an expected match report is late, check the match branches and sessions: a session stopped by a usage limit may not resume by itself.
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
