# Session handoff: Dragonite v1.7 against Tyranitar v1.5

Written 2026-12-24, about 04:36 UTC, while the match was still running.

## Goal

Run one long match between the two engines on a new cloud machine, for the session that manages the project's matches, and report to it:

- Dragonite v1.7 (`6a9105eb`) against Tyranitar v1.5 (`fcac2454`), 2,250 games.
- Folder `versus/`, settings fixed in `versus/results/tyranitar6/run.sh`.
- Work and pushes on `claude/versus-tyranitar6` only. No pull request. Engines and settings are not to be changed.

## State when written

- 823 of 2,250 games, in the second 115-minute stretch.
- No row had `trouble` or a non-empty `why`, and no `(i, j, game)` was duplicated.
- Expected finish: about 09:45 UTC on 2026-12-24, at the rate of the first stretch (534 games in 115 minutes).

## What was done

- `versus/setup.sh /tmp/w v17=6a9105eb0ccc95bc260022ac1f0d1c25bd26930b t15=fcac2454775341185a24540abefe7418cd875e59` passed first time (`book.json: OK`).
- Two-minute test with `OUT=/tmp/dry`: 11 games, no trouble, empty `why`, about 26 s a game, 4 cores, four memory files.
- Match started, then `versus/live.sh`, which commits and pushes `versus/tyranitar6/` every 5 minutes and saves games and memories to `versus/results/tyranitar6/saved/` hourly.
- The first push (`2939980b`) was confirmed and sent to the managing session with the test result.

No engine, setting or script was changed.

## Key decisions

- The match and `live.sh` are restarted together after each stretch, because background commands stop after 2 hours. `run.sh` resumes where it stopped.
- Nothing heavy runs beside the match: the engines think for a fixed time, so other load weakens them.
- This note was committed from a separate worktree based on `main`, so the checkout that `live.sh` commits from stays on its branch.

## What didn't work

Nothing failed in setup, the test or the match so far.

## Open issues

None. `versus/live.sh` uses `hanktwichell/stockvish` in the page's live data URL while this checkout's remote says `hanktwichell/vgc-engine`. Pushing this note returned "This repository moved" with `hanktwichell/stockvish` as the new location, so the URL is right. The earlier question sent to the managing session needs no action.

## Next steps

1. Each time the match command ends, count the lines of `versus/results/tyranitar6/games.jsonl`. Below 2,250, run `MINUTES=115 versus/results/tyranitar6/run.sh /tmp/w` again (background, timeout 7200000), then stop the old `live.sh` task and start it again from `versus/`:
   `./live.sh results/tyranitar6 tyranitar6 "Dragonite v1.7 against Tyranitar v1.5"`
2. Never run two copies of the match.
3. If the machine is replaced, restore `games.jsonl` into `versus/results/tyranitar6/` and the memory files into `versus/results/tyranitar6/mem/` from `saved/`, run `setup.sh` again, then resume.
4. At 2,250 games, let `live.sh` push the last update and end by itself. Then:
   `gzip -c versus/results/tyranitar6/games.logs.jsonl > versus/results/tyranitar6/games.logs.jsonl.gz`
   Commit that file and `games.jsonl` (`git add -f`) on `claude/versus-tyranitar6`, and push.
5. Send the managing session one message: the commit, the number of games, wins for each side, and whether any row has trouble, a non-empty `why` or a duplicate. It writes the results page and tells the owner.
