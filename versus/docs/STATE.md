# Versus: state

Updated: 2026-12-27 12:57 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. Versions being matched: Dragonite v1.9, Salamence v1.4, Tyranitar v1.11, Metagross v0.2.
Six matches are running, each in its own cloud session. metagross4-6 are final, published and in the Elo (commit `00ebf23b7`).
Next: as each running one finishes, check it, publish the result, add the closed-sheet ones to the Elo, and tell the owner the score.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.9 | in play | `1d1c9eba4656e7d620798c23b54cafa4b4b3e822` | each match's `results/<name>/run.sh`; files in that commit | Dragonite's state file |
| Tyranitar v1.10 | matches finished | `c1970a17d1890a5bf64061f40e3d8431628a3ad0` | as above; plays through v1.9's harness | `results/tyranitar12/` |
| Tyranitar v1.12 | with the integrator, not known to be released; not matched yet | `fb5280ef8` (`claude/bold-fermat-k1jrsz`) | settings and network checksums in Tyranitar's state file | its session expects no gain against engines |
| Tyranitar v1.11 | in play | `61d36946a11468962ad4e5b79d23cad514e1b96e` | as above; its own commit's harness | README |
| Salamence v1.4 | in play | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | as above, with `SAL_SET`; needs AMX | `results/salamence19/` to `22/` |
| Metagross v0.3 | candidate, on the ladder since Dec 27; no matches set up | `54f7c92e6` | Metagross's state file | |
| Metagross v0.2 | candidate, never took its final test | `7c52c5f27a45ffd695d1154cf33d42232298de5c` | as above; needs AMX | `results/metagross1/` to `3/` |

All matches use the file of real teams without our 15 teams (checksum in `setup.sh`). Sha256 of the engines' own network files are not recorded here.

## Running now

Each runs in its own cloud session on branch `claude/versus-<name>`, pushes partial results about every 5 minutes, and resumes after a stop
(`versus/RUNNING.md`; they have survived container restarts). Command there: `MINUTES=115 versus/results/<name>/run.sh W`, again until complete.
Output: `versus/<name>/` (page) and `versus/results/<name>/saved/` (hourly copies of games and memories), both pushed.

| Name | Match | Sheets | Games | Had at about 12:55 | Expected end (UTC, Dec 27, estimated from the recent rate) |
|---|---|---|---|---|---|
| tyranitar13 | Dragonite v1.9 - Tyranitar v1.11 | open | 2,025 | 1,996 | about 13:10 |
| tyranitar14 | Salamence v1.4 - Tyranitar v1.11 | open | 2,025 | 1,964 | about 13:20 |
| tyranitar15 | Dragonite v1.9 - Tyranitar v1.11 | closed | 2,250 | 2,039 | about 13:45 |
| tyranitar16 | Salamence v1.4 - Tyranitar v1.11 | closed | 2,250 | 2,010 | about 14:00 |
| metagross7 | Metagross v0.2 - Tyranitar v1.11 | open | 2,025 | 1,381 | about 15:30 |
| metagross8 | Metagross v0.2 - Tyranitar v1.11 | closed | 2,250 | 1,420 | about 16:00 |

The plan's 5-hour usage limit stopped the metagross4-6 sessions at 08:11-08:22 UTC on Dec 27. They did not resume by themselves; the Versus
session woke them by message at 12:40. No games were lost.

**Rule for reading:** only the full number of games, with 95% intervals; no early partial numbers.
Open sheets: 675 sets of three, all three games always played, new player names each set. Closed sheets: 10 games a pairing; memories
start empty and last the whole match.

**Finished, sent to the integrator to merge to `main`:** metagross1 to 6 (scores in `versus/README.md`; commit `00ebf23b7` has 4-6 and the
refitted Elo). Not on `main` when checked at 12:57 UTC.

## Next steps

1. **As each match finishes:** `tools/take.sh <name>` (`PLANNED=2025` for open sheets); `tools/fin3.py` (open) or `tools/fin2.py` (closed),
   comparing tyranitar13 with tyranitar11, 14 with salamence20, 15 with tyranitar12, 16 with salamence22, metagross7 with metagross3,
   metagross8 with metagross6; `python3 report.py results/<name>/games.jsonl`; write the "How to read it" notes (examples in `tools/`);
   `tools/done.sh`; tell the owner the final score.
2. **After tyranitar13-16:** add to `MATCHES` in `elo.py` `('d19','t111',*score('results/tyranitar15/games.jsonl'))` and
   `('s14','t111',*score('results/tyranitar16/games.jsonl','salamence'))`. **After metagross8:**
   `('m02','t111',*score('results/metagross8/games.jsonl','metagross'))`. Refit from `versus/`:
   `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json`. Update the notes in `elo/index.html` and the
   README (change "Running since" to "Played ..."), send the commit to the integrator and the results to the engine sessions.
3. **When Tyranitar v1.12 is released** (with the integrator): open and closed matches against the newest of each other engine, each in a
   new cloud session. Same Tyranitar settings as for v1.11 (see below).
4. **When a newer Dragonite or Salamence is released** (Salamence v1.5 is training, Dragonite v1.10 is a candidate): the same.
5. **Waits on the owner:** whether to play matches with Metagross v0.3. Asked, no answer yet.

## Open questions and known faults

- **Tyranitar v1.12's settings, confirmed by its session on Dec 27:** exactly v1.11's: `TYR_TRUST=0.3/0.05/0.5/0.95` with open sheets and
  `0.65/0.05/0.2/0.95` with closed ones, `TYR_TURN` and `TYR_LADDER` unset; not the ladder's new `0.9/0.02/0.05/0.95`. Its session hasn't tested the closed
  values against engines with v1.12; they could cost it a little at team preview. The v1.11 matches are set up correctly.
- Tyranitar v1.11 plays through its own commit's harness and v1.10 through v1.9's, so a difference between their results may partly come from the harness.
- `elo/elo.json` is also rewritten on `main` by the site refresher (`docs/WORKING_TOGETHER.md`): expect to merge it.
- The live pages read from the match branches, so keep each `claude/versus-<name>` branch until its final page is on `main`. Finished match
  sessions are idle; their branches are left for the owner to delete.

## Only on this machine

- The scratch folder's working copies of the finishing scripts; copies are in `versus/tools/`. They hold the scratch path (`S=...`): change it.
  `done.sh` also expects, in that folder, the report as `r.md` and the README bullet as `bullet.md`, both written by hand or with
  `report.py` for each match. `chk6.js` needs Playwright.
- Builds in `/tmp/w`: made again with `setup.sh` (about 10 minutes).

Not known to be missing otherwise: match games and hourly memory copies are on the match branches.

## How to work on it

- When an expected match report is late, check the match branches and sessions: a session stopped by a usage limit may not resume by itself.
- A match on a new machine: `versus/RUNNING.md`. Setup about 10 minutes (`versus/setup.sh /tmp/w NAME=COMMIT...`), a 3-minute dry run, then
  8 to 9 hours of play, two games at a time on at least 4 processors. Salamence and Metagross need AMX (`lscpu | grep amx_tile`).
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- Report: `python3 report.py results/<name>/games.jsonl`. Elo: command in step 2 (needs numpy).
- Only the integrator merges to `main`.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
