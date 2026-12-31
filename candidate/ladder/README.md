# What the early ladder round answers

[`../docs/LADDER_HANDOVER.md`](../docs/LADDER_HANDOVER.md) says how the round is played and read. These are its programs.

| File | What it does |
|---|---|
| `engine.sh` | starts `g3` as on the ladder and, with `REC`, keeps a copy of what it is told |
| `reads.sh` | asks a second program for its first guess at each recorded preview and move |
| `reads.patch` | that second program's only difference from `g3`: it prints its guesses |
| `reads.py` | counts how often the first guess was right, with intervals over opponents |
| `compare.sh` | the same counts against our human-like player in Showdown, to hold the ladder's against |
