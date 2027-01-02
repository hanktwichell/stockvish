# The reader on real Showdown (`g5`, a trial): checks, and the rule of its real test

**What it is.** `g4` and one thing more: what a *returning* opponent replies to our six with theirs, learned from Showdown's log alone. It is the measured form `seen` of [`../README.md`](../README.md), carried over by track 1's `PORT.md`. Patch: `../../../build/g5.patch`. Switch: `rd=DIR` in the harness's spec; without it nothing new is sent and the program plays as `g4`. It isn't a candidate and doesn't go to the ladder.

**What it can't do:** anything against somebody met for the first time. What a pass is worth: [`../../../docs/READER_MATCH.md`](../../../docs/READER_MATCH.md).

## Checks
| Check | Needed | Result |
|---|---|---|
| The log read on real Showdown (`reading.js`), 12,000 games of random play, tournament teams | none wrong | **passed**: 210,380 replies, none wrong; whole 54%, in part 40%, nothing 6% |
| The same in 200 first games between engines | none wrong | **passed**: whole 62%, in part 33%, nothing 5%; no option of ours fits: open 5%, closed 9% |
| A first meeting is `g4` (`first.sh`): 200 recordings, 2,343 decisions, 60 steps, fixed seed, previews left out | none differs, also with a broken file | **passed** |
| The measured learner's sums, bit for bit (`same.py`): 20 runs of 100 games, open and closed, written out and read in again after every game | no difference | **passed**: 2,000 games, none |
| Extra time | under 5 ms a move, under 2 s after a game | **passed**: 0.05 ms a move; after a game at most 0.4 s in two runs of 130 games |
| The runner: stop and go on, both arms, two seconds a move | no fault | **passed**: 48 games here with a stop in the middle, 48 on a machine with tiles; slowest move 2,210 ms, preview 6,959 ms, no reply read wrongly |

## Limits to know
- **One file for each opponent, both sixes and the kind of sheets.** A new build, a new network or new settings must start with an empty folder: what was learned rests on the answers the old one gave.
- **Two games at once** against the same opponent with the same sixes: the one that ends later overwrites what the other learned. Nothing breaks, one game's lesson is lost.
- **The turns of the last 100 games are kept**; the trust in itself and the counts of kinds of replies rest on all games.
- Without its folder, or with a broken file, it plays on without reading.

## Errors found
Two errors came out in the first check and were mended before it was passed: a team with a Zoroark after its unmasking, and a Tatsugiri swallowed by Dondozo while it had chosen a switch.

Track 1 read everything on Jan 1, before any counted game ([its review](https://github.com/hanktwichell/stockvish/blob/claude/garchomp-track-1/candidate/tracks/1/REVIEW.md)), and found nothing wrong in the learning or the rules, but faults in what plays and reads the tests. All are mended: a trial and the real run shared a folder; the one look accepted a reader that had never learned, and named no fault in its verdict; a stop between two steps could lose what was learned; an unwritable folder would have cost a move; in a best of three the next game could find the program still learning; and in the tests against fooling the copy would have stopped in ordinary games.

## The real test. Rule written Jan 1, 2027, before any counted game and before any score of `copy2` or `switcher2`
**Played only if** both of those hold. The manager's go is given (Jan 1, 05:56 UTC) on that condition: it starts without waiting, and its games count only once the manager has counted `switcher2` from the raw files. The two tests against fooling ([`../fool/`](../fool/README.md)) come after it; track 1's `PORT.md` had them before it, but they cost several times as much and are less likely to end the road.
- **Who:** the reader (`g5` with `rd=`) and its twin (the same program without it), both with `g4`'s own memory, 2 s a move, 6.8 s at preview. Against Metagross's search with n76 and Salamence's with a64, which remember nothing.
- **How many:** 40 runs of 100 games for each arm, 20 against each engine, one pair of development teams throughout a run, then an empty memory. Two runs have the same teams with the sides swapped and count as one. Half open, half closed sheets. Both arms of a run play at the same time on the same machine, with the same teams, seats and seeds (920101 and 920102). 8,000 games in all, ten machines.
- **The number:** the reader's share of points less its twin's, over both engines. **Under +1 in the middle: the reader is dropped.** +1 or more: on to the deciding match. One look, `read_real.py`, when all ten parts say ALL DONE and the raw files are committed.
- **A fault** of the port (a move refused that could have been foreseen, a timeout, a crash, a move over 3 s, a preview over 8 s, a reply read wrongly) stops the road until it is explained, whatever the number.
- **Added on Jan 1, 18:30, before any counted game and before any score of `switcher2`** (the manager's two holes):
  - **A fault of the other engine stops too:** a crash, a timeout, a restart or a stand-in move of theirs, in either arm. It gives points away and can hit one arm more than the other. Faults of both sides are shown for each arm, and **no number is shown until they are explained in writing** (`EXPLAINED=` the page that does it), so that nobody explains them knowing the score. **Once they are explained** (manager, 18:27): the games stay in as played, and the verdict must also hold without the games in which the other engine had such a fault and without their partners, the same game of the same run in the other arm. If the two disagree, the reader is dropped. A fault of ours stops the road as written above, until the manager has accepted its explanation. Refused moves of theirs are shown and stop nothing.
  - **A machine that stands still:** a small program beside the match ([`../../../match/clock.py`](../../../match/clock.py)) looks at the clocks five times a second and knows no score. A game with a gap of more than one second in it is **void by that record alone, whoever won**, and is played again from the state before it; the void row, with its result, and the record stay in the raw files. Nothing else ever makes a game void: an engine that hangs or crashes by itself counts as it was played and stops the road. The reader holds every counted and every void game against the record once more, and refuses a game nobody watched.
  - **The program that plays the games breaks by itself** (added 19:25, the manager's third hole; still no counted game): an error in a player or in `series.js` ends it, and the game is played again. `begun.ARM.RUN.jsonl` keeps a line before every start and every game, and one when it broke, with whose player threw; if it broke without a word, `real.sh` writes that line ([`../../../match/died.py`](../../../match/died.py)). **Every such break is a fault: no number until it is explained**, then the verdict must also hold without that game and its partner, whoever's player threw. In a player of ours or in neither it counts like a fault of ours. Everything stopped from outside (machine restarted, all killed) is listed apart and stops nothing; the game goes on from the state before it.
- **Nothing is added:** no second form, no other length, no more games near the line.
- **Expected:** +2.5 (-1 to +6), interval about ± 2.6. Odds that it goes on: 75%. With a true gain of +3.7 it would nearly always, with none still about one time in five. So a pass here shows little; it only keeps a clear failure out of the deciding match.

Play: `bash real.sh PART WORKDIR [HUBW]`. Trial: `TRY=1`. Read: `python3 read_real.py DIR`. Beside it, every hour, a copy of the unfinished games to the machine's own branch (`ONCE` a second of one core at the lowest priority), K the part, WORKDIR/real/mg for even parts, WORKDIR/real/sal for odd ones:

    ME=claude/garchomp-helper-K setsid nohup bash /root/hourly.sh hub:/root/swarm "WORKDIR/real/*/*.jsonl" "WORKDIR/real/*/status.K.txt" > /root/hourly.txt 2>&1 < /dev/null &

Tracks 1 and 6: `track:N` instead of `hub:/root/swarm`, without `ME`. See [`../hourly.sh`](../hourly.sh).

| File | Use |
|---|---|
| `read.rs` | the learner, the same file as in the patch |
| `truth.js`, `reading.js` | what the opponent really chose against what the log was read as |
| `first.sh` | first meetings, `g5` against `g4` |
| `same.py` | makes the program that compares `read.rs` with `../src/reader.rs` after every step |
| `series.js`, `real.sh`, `read_real.py` | one run, a machine's part, the one look |
| `madeup.py` | tries the reader of the results on invented ones: 17 cases, what counts, stops and is refused |
| [`WHO.md`](WHO.md), [`../watch/gather_real.sh`](../watch/gather_real.sh) | which machine plays which part, with every command; collects the raw files unopened |
| `meetings.py` | how often the same two sixes met again on the ladder; prints no name |
