# Versus: matches between our engines (session handoff)

State at 04:36 UTC, December 24, 2026. Four matches are being played; none of the scores marked "partial" below is final.

## Goal

- Play our engines (Dragonite, Tyranitar, now also Salamence) against each other: every ordered pairing of our 15 teams, 10 games each,
  2,250 games a match, none skipped.
- Show the matches on the site while they are played, updated every 5 minutes with the real games, every game watchable.
- Estimate one Elo for every engine version.
- Report each final score to the owner, who asked to be told when the running matches are done.

This session owns `versus/` and works on `claude/optimistic-fermi-8y2jab`. Only the integrator merges to `main`; it is asked by message.

## Results

All in `versus/results/*/RESULTS.md`, with links to the pages in `versus/README.md`.

| Match | Conditions | Score |
|---|---|---|
| Dragonite v1.4 - Tyranitar v1.0 | open teams, one simulator | 1,507-743 |
| Dragonite v1.5 - Dragonite v1.4 | ladder | 1,184-1,066 (52.6%) |
| Dragonite v1.5 - Tyranitar v1.1 | open teams | 904-1,346 (40.2% ± 2.2) |
| Dragonite v1.6 - Tyranitar v1.3 | ladder | 1,241-1,009 (55.2% ± 2.4) |

"Ladder" means Showdown's own simulator, hidden sets, spreads and picks, each engine through its own harness, 2 s a move.

### Running now

| Match | Page and results folder | Where | Partial score | Expected end (UTC, Dec 24) |
|---|---|---|---|---|
| Dragonite v1.7 (6a9105eb) - Tyranitar v1.4 (2f1f2624) | `tyranitar4` | this session's machine | 1,163-995 after 2,158 | about 05:15 |
| Dragonite v1.6 (14e7b1fa) - Tyranitar v1.4 | `tyranitar5` | second machine, branch `claude/versus-tyranitar5` | 971-1,106 after 2,077 | about 05:30 |
| Dragonite v1.7 - Tyranitar v1.5 (fcac2454) | `tyranitar6` | third machine, branch `claude/versus-tyranitar6` | 421-387 after 808 | about 10:00 |
| Dragonite v1.7 - Salamence (c25e1e54) | `salamence1` | fourth machine, branch `claude/versus-salamence1` | being set up, no games yet | about 13:00 |

All four use the same teams, pairings, order and sides, so they can be compared pairing by pairing: v1.6 with v1.7, Tyranitar v1.4 with v1.5,
Tyranitar with Salamence.

## What was built or changed (all in `versus/`)

- `ladder/match.js`: a match under ladder conditions between any two versions. It resumes where it stopped, with the engines' memories as they
  were after the last recorded game.
- `results/<match>/run.sh` and `match.json`: each match's exact settings, and names, colours and links for its page.
- `setup.sh W NAME=COMMIT...`: prepares a fresh machine (a worktree and build of each version, the pinned Showdown, the file of real teams with
  its checksum). Names starting with `t` build Tyranitar, with `s` Salamence, others Dragonite.
- `live.sh RESULTS PAGE NAME`: every 5 minutes exports the new games, commits and pushes them to the current branch, where the live page
  reads them. Hourly copies of games and memories go to `RESULTS/saved/`.
- `viz/`: the match viewer and its exporter. `report.py`: writes `RESULTS.md`, round by round where the memories last the whole match.
- `elo.py` and `elo/`: one fit over the ladder games and our matches, Dragonite v1.5 as the reference. Latest published fit (Dec 23, 23:25 UTC):
  Tyranitar v1.5 1876 ± 57, v1.4 1845 ± 35, Dragonite v1.7 1831 ± 30. The script on this branch also accepts Tyranitar v1.6.
- The versions' new numbers everywhere in `versus/`, and the numbering rule in its README (also in `docs/WORKING_TOGETHER.md`).

On this branch but not on `main` yet: the Salamence match's settings, `setup.sh`'s Salamence build, links to `salamence1/`, a viewer tooltip that
always said "Tyranitar", and `elo.py` for Tyranitar v1.6.

## Key decisions, and why

- **Every game is played**, even once a pairing is decided: the owner asked for it, and it keeps the comparison between matches clean.
- **Ladder conditions** since Tyranitar could guess hidden sets (v1.2). Open-team scores can't be compared with these.
- **Memories last the whole match**, one for each half of the pairings, as these versions learn from earlier games. Round 1 is close to no
  memory. An opponent's team is met 70 to 80 times, far more than on the ladder, so the total overstates what memory is worth there.
- **One machine a match, two games at a time.** A game keeps about two cores busy and the engines think for a fixed time, so extra load would
  weaken them. The owner allowed as many cloud machines as the project needs.
- **Numbers:** a new design gets the next whole number, an improvement the next 0.1, only after its tests, and never changes.
- **Dragonite v1.8 was asked for but doesn't exist yet**; its candidate wasn't better than v1.7 in its own tests at last word. The owner chose
  Dragonite v1.7 against Tyranitar v1.5 instead.
- **Salamence is shown without a number.** Its session calls the build v1.0, but its own final match runs until about 18:00 UTC.
- Salamence plays unprepared (its models of Dragonite stay off) and keeps no memory, while Dragonite does. The round-by-round table shows whether that matters.

## What didn't work

- Holding a page back until another match ended. The owner wants a page as soon as games are played.
- One global lock and a fixed branch in `live.sh`: two matches couldn't be shown at once. Both are per page and branch now.
- Waiting for a process with `pgrep -f`: it found itself. Waiting on the match's lock file with `flock` works.
- Finish times taken from the full speed: the last games of the slower half run alone, at about half the speed.
- Background commands end after 2 hours. Matches run in 115-minute stretches (`MINUTES=115`) and both they and `live.sh` must be started again.
- In the first open-team match, Dragonite's own networks didn't reach its team preview (noted in the README).

## Open issues

- No result yet for the four running matches. An early lead says little: single rounds have ranged from 47% to 60%.
- Tyranitar v1.5's rating rested on 200 simulated games when it was last fitted, chosen as the better of two variants. Refit with its ladder games.
- Tyranitar v1.6 (as v1.5, but it searches on after turn 40) may be on the ladder already. It gets its own row once it has games.
- `elo.py` and `elo/index.html` don't know Salamence. It needs a name, a key and its sprite there.
- The live pages read from the match branches, so `claude/versus-tyranitar5`, `claude/versus-tyranitar6` and `claude/versus-salamence1` must stay until each final page is on `main`.
- If this session's machine is lost, up to an hour of `tyranitar4` is lost with it: restore games and memories from `results/tyranitar4/saved/`.

## Next steps

1. Keep `tyranitar4` going to 2,250: when its command ends early, start `results/tyranitar4/run.sh W` again (W: the folder `setup.sh` prepared), and `live.sh` too.
2. When Salamence's machine reports its first games: take `versus/salamence1/` from its branch, merge `origin/main`, push, ask the integrator to
   merge, and send the owner the link.
3. For each finished match:
   - Check it: 2,250 rows, no duplicates, no trouble or fallbacks, replays' HP against the simulator.
   - Write `RESULTS.md` with `report.py`, and add notes on how to read it, as in `results/tyranitar3/RESULTS.md`.
   - Export the page without `--live`, keep `games.jsonl` and the packed full logs, and drop `saved/`.
   - Update the README, add the match to `elo.py`, refit on the newest `ladder/games.json`, push, and ask the integrator to merge.
   - Tell the owner the score, and send the engine's session the scores by team, round and pairing.
4. Compare pairing by pairing: Dragonite v1.6 with v1.7 (both against Tyranitar v1.4), then Tyranitar v1.4 with v1.5 (both against Dragonite v1.7).
   Take the error over pairs of teams, both ways round together, as `report.py` does.
5. When Dragonite v1.8 passes its tests, its session sends the commit and settings; offer the owner the same match with it.
