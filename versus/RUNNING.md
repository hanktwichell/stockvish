# Running one match on a machine of its own

For a cloud session that plays one long match. Its prompt gives four things: NAME (the folder in `results/` and the page), TITLE, GAMES (how many the
match has) and SETUP (the versions for `setup.sh`). A match takes 8 to 9 hours. The job: set up, start, keep it going, report. Don't change the engines,
the settings or anything not listed here, and don't start other work.

The repository is also called hanktwichell/stockvish; both names reach it. The settings are fixed in `versus/results/NAME/run.sh`, which goes on where it stopped.

**Branch.** Work on and push only to `claude/versus-NAME`. If the checkout is on another branch: `git checkout -B claude/versus-NAME`. Never push to
main or another branch, never open a pull request. End commit messages with the attribution lines your own instructions give you (`live.sh`'s automatic
commits carry their own; leave that).

## 1. Set up (about 10 minutes, as a background command)

If SETUP has a version starting with `s`, that is Salamence: check `lscpu | grep -o amx_tile` first. Without it Salamence is several times slower, so if it prints
nothing, stop and report.

    versus/setup.sh /tmp/w SETUP

It must end with "book.json: OK" and "ready: /tmp/w". If it fails, read the error, fix only the cause (a network retry, say) and run it again. If the
book.json check fails, stop and report.

## 2. A short test in a folder of its own (about 3 minutes)

    mkdir -p /tmp/dry && MINUTES=2 OUT=/tmp/dry versus/results/NAME/run.sh /tmp/w

Wait until it has ended by itself (it finishes its running games first; the match can't start before). Then check `/tmp/dry/games.jsonl`:

- Every row has nothing in `trouble` for either side and `"why":[]`, and took about 20 to 45 seconds (`seconds`).
- `met` is how many games a side remembers of its opponent (Salamence remembers from v1.2 on, before that it is always 0). It is 0 at a first meeting. With closed sheets it rises when the
  opponent's team comes back; with open sheets (rows with `set` and `n`) it is 1 and 2 in a set's second and third game.
- `nproc` is at least 4, and during the test both engines were running (`salamence-engine`, `tyranitar-engine`; Dragonite's is `/tmp/w/d…/engine/target/release/engine`).

If anything is off, stop and report the details. The score of so few games means nothing.

## 3. Start

As a background command with timeout 7200000 (background commands are stopped after 2 hours, so the match plays in stretches):

    MINUTES=115 versus/results/NAME/run.sh /tmp/w

When `versus/results/NAME/games.jsonl` has at least 4 rows, start the page updates from `versus/`, also in the background with timeout 7200000:

    PLANNED=GAMES ./live.sh results/NAME NAME "TITLE"

It pushes the page to your branch every 5 minutes. Check that the first push arrived, then report the commit and how the test went.

## 4. Keep it going

Each time the match command ends, count the lines of `versus/results/NAME/games.jsonl`. Below GAMES: start the same command again at once, then stop the
`live.sh` task by its task id and start it again too, before it meets its own 2-hour limit. In between, end your turn and wait to be woken; don't poll.

- Run nothing heavy during the match: the engines think for a fixed time, and other load weakens them. Never run two copies of the match.
- After a restart of the machine, look at what is still there and start both commands again. If the results are gone, restore them first:
  `versus/results/NAME/saved/` on your branch has hourly copies of `games.jsonl` and the memory files (these belong in `versus/results/NAME/mem/`). Run `setup.sh`
  again if `/tmp/w` is gone.
- After a restart the machine can have another processor, and the Salamence and Metagross programs, built for the old one, then crash (`SIGILL` in `why`, or
  `moverFailed` in Dragonite's trouble). So after any restart play the short test of step 2 again before going on. If it shows this: stop the match, run `cargo clean --release`
  in `/tmp/w/s…/salamence` and `/tmp/w/m…/metagross`, run `setup.sh` again and repeat the test. If the match itself has rows with `SIGILL` or `moverFailed`, report which before you go on.
- A few fallbacks in `trouble` from other causes are no reason to stop; count them.

## 5. Finish

At GAMES games let `live.sh` push the last update and end by itself. Then, on your branch:

    gzip -c versus/results/NAME/games.logs.jsonl > versus/results/NAME/games.logs.jsonl.gz
    git add -f versus/results/NAME/games.logs.jsonl.gz versus/results/NAME/games.jsonl

Commit, push, and report: the commit, the number of games, wins for each side, and whether any row has trouble, a non-empty `why` or a duplicate (i, j, game).
Report too if something breaks that these steps don't fix. The Versus session writes the results page and tells the owner.
