# How the bots are run on the ladder

Copies of the scripts that run on the ladder machine, so that they outlive it. They expect that machine's folder (`S=` at the top of each script), with the frozen versions, team files and login details in it. The login details, the files with the bots' memory of opponents and the raw game files are not in this repository.

| File | What it does |
|---|---|
| `client-v1.7.js` | The ladder client as played, based on `engine/harness/ladder.js` as frozen with Dragonite v1.7. Added since: accounts that take turns searching, and best of three (its comments start at "Best of three"). |
| `turns.js` | How our accounts take turns searching, so that Showdown doesn't pair them with each other. The client needs it beside it. |
| `run-ladder.sh` | Plays one account on the normal Reg M-D ladder, and records and publishes the results every 10 minutes. |
| `ace.sh`, `ace-next.js`, `combos-json.js` | One team and play style at a time on a model's own account, 250 games each. |
| `grid.sh` | Every team with every play style, on Stockvishy. |
| `bo3.sh` | The best-of-three ladder, next to an account's normal games. |
| `combo-count.js` | Games and losses for each version, team and style. |
| `perfrel.py` | Each round against Dragonite v1.5 in the same hours. Use this to compare rounds from different days: the shown ratings of the whole pool drift. |
| `fix-mem.sh` | Corrects items in the live opponent memories that an opponent only got by a swap (Trick). First run on Dec 25, 2026, 22:20:49 UTC, so the rounds running then have a part before and a part after. `--dry` only counts. |
| `setup/` | What the bots run on now: queues, rounds, team files, engine start scripts, changes to frozen clients. Copied by `snapshot-setup.sh` at every save. How to start it all on a new machine: [`ladder/docs/STATE.md`](../../ladder/docs/STATE.md). |
| `council/` | The combined-bot test: asks every engine for its move in recorded positions, then makes the vote and the average. |
| `publish-now.sh` | Records the finished games and publishes the page. |
| `sync-main.sh` | Takes in what others pushed to `main` and pushes ours; `loop` does it every minute. Needed since Dec 26, 2026, when the site refresher began to push there too. |

An account can play both ladders at once, one process each. A process only touches the games of its own format, and the two take turns setting the account's team (`--utm-lock`). Showdown stops all of an account's searches whenever one of its games starts, so the client searches again after each start. Two more things follow from it:

- When one process loses its connection, the other keeps the account online, and with it the lost process's search. The account keeps its turn until that process is back and has cancelled the search; otherwise another of our accounts could be paired with it, which happened once on Dec 24, 2026.
- Showdown refuses new games to a player already in more than five. A best-of-three match counts as two, its own room and the game's.
