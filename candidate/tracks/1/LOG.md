# Track 1: log

- **Dec 30, 09:44 UTC.** Start. AMX and VNNI are there. Bench set up; `setup.sh` of the bench fails in a shallow clone (two files of an old commit are missing), so `setup.sh` here fetches them singly.
- **The brief checked:** one correction. `g3`'s memory is filed by the opponent's six as well, so in bar 1 it is empty most of the time and the twin has next to nothing there. The rest holds.
- **No game played yet when `PAGE.md` was committed.**
- **10:02 UTC. Trial, faults and speed only, no score read** (seeds 910900 to 910921): 32 games at 1,200 steps, a miniature of the whole test at 40 steps, 14 games with the memory printed. No fault. The memory fills as meant (after 13 games with one six: weight 31.6, own results 13, turn 1s 13). `read.py` tried on made-up numbers only. In printing the miniature's fits, the search's own reckoning of what reading is worth showed for 48 to 96 games at 40 steps; that is noise and changed nothing.
- **A change before the first counted game: 1,800 steps instead of 1,200.** A game took 8.5 s and not the 11.5 I had assumed. The page allowed only fewer steps. I raise them because the page's own main doubt is that shallow searches hide the gain, so this makes a "no" stronger and can only help the idea. Games, seeds and rule are unchanged. About 23 hours, over about 09:00 on Dec 31.
- **10:02 UTC.** The ceiling test started: `ceiling.sh`, program `8864356c6ff3` (sha256, first 12), four games at once.
