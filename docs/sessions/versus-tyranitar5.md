# Versus match: Dragonite v1.6 against Tyranitar v1.4 (second machine)

Written 2026-12-24 04:36 UTC, while the match was still running.

## Goal
Run one 2,250-game match (Dragonite v1.6, 14e7b1fa, against Tyranitar v1.4, 2f1f2624) on a second cloud machine for the
session that manages the project's matches, keep it going and report back. Engines and settings were not to be changed.
Settings: `versus/results/tyranitar5/run.sh`. Work branch: `claude/versus-tyranitar5`.

## What was done
- Setup: `versus/setup.sh /tmp/w v16=14e7b1faf6cc08a9bd975dbbd2edc30fd8877f72 t14=2f1f2624aef9e4d760068a7a8e9eb6149946fea6`.
  The `book.json` check passed.
- 2-minute test in `/tmp/dry`: 10 games, no trouble, empty `why`, about 26 s a game, 4 cores.
- Match played in 115-minute stretches (`MINUTES=115 versus/results/tyranitar5/run.sh /tmp/w`), with `versus/live.sh`
  restarted alongside each one. It commits and pushes the page `versus/tyranitar5/` every 5 minutes.
- First page push was commit `6ab74653`; it was reported to the managing session so the page can go on the site.
- No code, engine or setting was changed.

## Status at the time of writing
2,088 of 2,250 games, fifth (last) stretch running. Wins so far: Tyranitar 1,112, Dragonite 976. No row has trouble or a
non-empty `why`, and there is no duplicate `(i, j, game)`. These are partial figures, not the result.

## Key decisions
- Stretches of 115 minutes, because background commands are stopped after 2 hours; `run.sh` resumes where it stopped.
- `live.sh` is restarted with each stretch so it does not hit the same limit.
- Nothing heavy is run beside the match: the engines think for a fixed time, so other load weakens them.

## What didn't work, or looked like a problem
- A stop hook several times reported unpushed or uncommitted changes. Each time it had caught `live.sh` part way through
  its export, commit and push; a check shortly after showed nothing left to push. No action was needed.

## Open issues
- `live.sh` writes its own fixed attribution lines in its commits (those of the managing session), not those of the
  session running the match. Left unchanged; the managing session was told.

## Next steps
1. When the match command ends, count the lines of `versus/results/tyranitar5/games.jsonl`. If below 2,250, run the same
   command again and restart `live.sh`.
2. At 2,250, let `live.sh` push its last update and end by itself (it runs from `versus/`:
   `./live.sh results/tyranitar5 tyranitar5 "Dragonite v1.6 against Tyranitar v1.4"`).
3. `gzip -c versus/results/tyranitar5/games.logs.jsonl > versus/results/tyranitar5/games.logs.jsonl.gz`, add it and
   `git add -f versus/results/tyranitar5/games.jsonl`, commit and push to `claude/versus-tyranitar5`.
4. Send the managing session one message: the commit, the number of games, wins for each side, and whether any row has
   trouble, a non-empty `why` or a duplicate. That session writes the results page and summary.

If the machine is replaced, restore `games.jsonl` and the memory files (into `versus/results/tyranitar5/mem/`) from the
hourly copies in `versus/results/tyranitar5/saved/`, then run `setup.sh` again. Never run two copies of the match.
