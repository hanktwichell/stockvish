# Versus: state

Updated: 2026-12-27 14:50 UTC
Branch: `claude/optimistic-fermi-8y2jab` · Folder: `versus/` · Session: "Stockvish - Intra-engine battles"

## In short

Versus plays the newest versions of the engines against each other on 15 teams (225 pairings), shows the games live on the site, reports
final scores and keeps the engine Elo page. A new round of six matches between Dragonite v1.12, Tyranitar v1.12 and Salamence v1.4 started
at 14:33 UTC on Dec 27; two matches of the earlier rounds (metagross7 and 8) are still finishing. All of Tyranitar v1.11's four matches are
final, published and in the Elo (scores in `versus/README.md`; commit `4a2e20cce`, sent to the integrator, not on `main` at 14:50 UTC). Next:
publish metagross7 and 8 when final, then the new round.

## Versions

| Version | State | Commit | Settings, network files | Evidence |
|---|---|---|---|---|
| Dragonite v1.12 | frozen, one ladder round later on Dec 27; being matched | `c4dcef458b26f68b84c15c54fca088e4c74f5567` | `results/tyranitar17/run.sh` (open), `19/run.sh` (closed), confirmed by its session; files in that commit | Dragonite's state file |
| Dragonite v1.9 | earlier rounds; no match of it left running | `1d1c9eba4656e7d620798c23b54cafa4b4b3e822` | each match's `results/<name>/run.sh` | README |
| Tyranitar v1.12 | on both ladders since 14:30 UTC Dec 27; being matched | `fb5280ef8c84b9f03cd882c9067837fdb8edb90e` | match settings exactly v1.11's; network checksums in Tyranitar's state file | `results/tyranitar17/` to `20/` (running) |
| Tyranitar v1.11 | its round is final; metagross7 and 8 still playing it | `61d36946a11468962ad4e5b79d23cad514e1b96e` | `results/<name>/run.sh`; its own commit's harness | README |
| Salamence v1.4 | in play; being matched. v1.5 is training | `a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e` | `run.sh`, with `SAL_SET`; needs AMX | `results/salamence19/` to `22/` |
| Metagross v0.3 | candidate, on the ladder since Dec 27; no matches set up | `54f7c92e6` | Metagross's state file | |
| Metagross v0.2 | candidate, never took its final test; matches finishing | `7c52c5f27a45ffd695d1154cf33d42232298de5c` | `run.sh`; needs AMX | `results/metagross1/` to `6/` |

Dragonite v1.12's team preview runs best with AMX. All matches use the file of real teams without our 15 teams (checksum in `setup.sh`).
Sha256 of the engines' own network files are not recorded here.

## Running now

Each match runs in its own cloud session on branch `claude/versus-<name>`, pushes partial results about every 5 minutes, and resumes after a stop
(`versus/RUNNING.md`). Command there: `MINUTES=115 versus/results/<name>/run.sh W`, again until complete; `W` comes from `setup.sh` with the
commits named at the top of each `run.sh`. Output: `versus/<name>/` (page) and `versus/results/<name>/saved/` (hourly copies of games and
memories), both pushed.

**Earlier rounds** (counts from the branches' last commits, 14:49 UTC):

| Name | Match | Sheets | Had | Expected end (UTC, Dec 27) |
|---|---|---|---|---|
| metagross7 | Metagross v0.2 - Tyranitar v1.11 | open | 1,864 of 2,025 | about 16:00-17:00 |
| metagross8 | Metagross v0.2 - Tyranitar v1.11 | closed | 1,926 of 2,250 | about 16:00-17:00 |

**New round, started 14:33 UTC.** Short tests of tyranitar17 to 20 and salamence24 were clean (no fallbacks, AMX present, 4 cores) and they have
pushed first games. salamence23 had not reported its short test, though its branch had 8 games at 14:49. Expected end about 23:30 Dec 27 to 00:30 Dec 28.

| Name | Match | Sheets | Games | Compare with |
|---|---|---|---|---|
| tyranitar17 | Dragonite v1.12 - Tyranitar v1.12 | open | 2,025 | tyranitar13 |
| tyranitar18 | Salamence v1.4 - Tyranitar v1.12 | open | 2,025 | tyranitar14 |
| tyranitar19 | Dragonite v1.12 - Tyranitar v1.12 | closed | 2,250 | tyranitar15 |
| tyranitar20 | Salamence v1.4 - Tyranitar v1.12 | closed | 2,250 | tyranitar16 |
| salamence23 | Dragonite v1.12 - Salamence v1.4 | open | 2,025 | salamence19 |
| salamence24 | Dragonite v1.12 - Salamence v1.4 | closed | 2,250 | salamence21 |

A plan usage limit can stop match sessions without a report (it stopped metagross4-6 on Dec 27; they did not resume by themselves, and no games
were lost when woken). If a report is late, check the branches and wake the session by message.

**Rule for reading:** only the full number of games, with 95% intervals; no early partial numbers.
Open sheets: 675 sets of three, all three games always played, new player names each set. Closed sheets: 10 games a pairing; memories
start empty and last the whole match.

**On `main`** (checked 14:50 UTC): merge `f46fa10a1`, with three of Tyranitar v1.11's matches and pages for v1.12's. tyranitar16 and its Elo refit
(`4a2e20cce`) are sent to the integrator and not merged yet.

## Next steps

1. **As metagross7 and 8 finish:** `tools/take.sh <name>` (`PLANNED=2025` for metagross7); `tools/fin3.py` (open, metagross7, compared with
   metagross3) or `tools/fin2.py` (closed, metagross8, compared with metagross6); `python3 report.py results/<name>/games.jsonl`; write the "How
   to read it" notes (examples in `tools/`); `tools/done.sh`; tell the owner the final score. `take.sh` resolves a merge conflict in
   `elo/elo.json` with `main`'s copy.
2. **After metagross8:** add `('m02','t111',*score('results/metagross8/games.jsonl','metagross'))` to `MATCHES` in `elo.py`. When both are final,
   delete the line marked `TEMP78` in `tools/relink.py` and change the README's Metagross section from "Running since" to
   "Played December 26 and 27, 2026".
3. **New round, as each match finishes:** as in step 1, comparing as in the table above (`PLANNED=2025` for open sheets). `done.sh` puts the new
   round's README bullets before the Tyranitar v1.11 section.
4. **Elo, new round** (closed only; `NAMES` already has `d112` and `t112`):
   `('d112','t112',*score('results/tyranitar19/games.jsonl'))`, `('s14','t112',*score('results/tyranitar20/games.jsonl','salamence'))`,
   `('d112','s14',*score('results/salamence24/games.jsonl'))`.
5. **After each Elo addition:** refit from `versus/` with
   `OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 elo.py ../ladder/games.json elo/elo.json`; update the notes in `elo/index.html` and the
   README (change "Running since" to "Played ..."), send the commit to the integrator and the results to the engine sessions.
6. **Next versions to watch:** Salamence v1.5 (training). When a newer engine is released, match it the same way, each match in a new cloud session.
7. **Waits on the owner:** whether to play matches with Metagross v0.3. Asked, no answer yet.

## Open questions and known faults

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
- Builds in `/tmp/w`: made again with `setup.sh` (about 10 minutes).

Not known to be missing otherwise: match games and hourly memory copies are on the match branches.

## How to work on it

- When an expected match report is late, check the match branches and sessions: a session stopped by a usage limit may not resume by itself.
- A match on a new machine: `versus/RUNNING.md`. Setup about 10 minutes (`versus/setup.sh /tmp/w NAME=COMMIT...`), a 3-minute dry run, then
  8 to 9 hours of play, two games at a time on at least 4 processors. Salamence and Metagross need AMX (`lscpu | grep amx_tile`).
- Live page, from `versus/`: `PLANNED=<games> ./live.sh results/<name> <name> "<title>"`. Background commands stop after 2 hours: restart both.
- Report: `python3 report.py results/<name>/games.jsonl`. Elo: command in step 5 (needs numpy).
- Only the integrator merges to `main`.

## What to read

- `versus/docs/DECISIONS.md`: what was decided and by whom.
- `versus/README.md`: every match, newest first, with scores and the numbering rule.
- `versus/RUNNING.md`: steps for a match session.
- `versus/tools/README.md`: the finishing scripts.
- `versus/results/<name>/RESULTS.md` and `run.sh`: each match's result and exact settings.
- Older note (December 24, superseded on state): branch `session-notes/versus-engine-matches`, `docs/sessions/versus-engine-matches.md`.
