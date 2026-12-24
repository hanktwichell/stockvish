# Handoff: Dragonite v1.7 against Salamence (versus/salamence1)

Written 2026-12-24, early in the session, while the short test was still running.

## Goal
Play Dragonite v1.7 (`6a9105eb`) against Salamence (`c25e1e54`), 2,250 games, in `versus/`, on a fresh cloud machine (about 8 hours),
keep it going and report to the session that manages the matches ("Versus"). Engines and settings are not to be changed.
Work and pushes go to `claude/versus-salamence1` only (no pull request, never main). Settings: `versus/results/salamence1/run.sh`.

## Done so far
- Checked the machine: `amx_tile` present (Salamence is several times slower without it), 4 cores.
- `versus/setup.sh /tmp/w v17=6a9105eb0ccc95bc260022ac1f0d1c25bd26930b s1=c25e1e54373cc949f29e5ca81c9c45cd1a102a64`
  finished: `book.json: OK`, `ready: /tmp/w`.
- Started the short test: `MINUTES=2 OUT=/tmp/dry versus/results/salamence1/run.sh /tmp/w`.
  Seen so far: 4 games, both sides have won, `salamence-engine` processes running, Dragonite memory files for both halves non-empty.
  Not yet checked: `trouble`, `why`, seconds per game, move and preview times.
- No code changed. This note is the only commit made by hand; the match itself has not started.

## Decisions and why
- This note is committed without switching the checkout, because the running match reads files from it.

## What didn't work
- `git fetch origin claude/versus-salamence1` found no such branch: it exists only locally until the first push.

## Open issues
- `versus/live.sh` builds the page's live link with the repository name `stockvish`, not `vgc-engine`.
  The old name still resolves on raw.githubusercontent.com (HTTP 200), so nothing was changed.
- `versus/live.sh` writes its own fixed commit attribution lines. Left as is.

## Next steps
1. Finish checking `/tmp/dry`: every row has `"trouble":{"dragonite":{},"salamence":{}}` and `"why":[]`, about 25 s a game,
   `/tmp/dry/mem/dragonite.{0,1}.json` not empty (no Salamence memory is expected).
   From Salamence's session: moves average about 1.7-1.9 s (slowest about 2.3 s), previews about 8.0-8.5 s, no fallbacks.
   If clearly longer, or anything else is off, stop and send the numbers to the Versus session.
2. Start the match in the background (timeout 7200000): `MINUTES=115 versus/results/salamence1/run.sh /tmp/w`.
3. At 4 or more rows, from `versus/` (background, same timeout):
   `./live.sh results/salamence1 salamence1 "Dragonite v1.7 against Salamence"`. Check the push arrived, then report the commit and test result.
4. Each time the match command ends below 2,250 lines of `games.jsonl`, start it again, then stop and restart `live.sh`.
   Never two copies of the match; nothing heavy alongside it.
   If the machine is replaced: restore `games.jsonl` and `mem/` from `versus/results/salamence1/saved/`, then run `setup.sh` again.
5. At 2,250: let `live.sh` end by itself; gzip `games.logs.jsonl`, `git add -f games.jsonl`, commit, push, and report the commit,
   games, wins per side, and any row with trouble, a non-empty `why`, or a duplicate `(i, j, game)`.
