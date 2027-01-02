# Helper scripts for finishing and starting matches

Copies of the scripts the Versus session runs from a scratch folder. They contain that folder's path (`S=...`): change it before use.
`../docs/STATE.md` says how they are used.

- `take.sh NAME` (with `PLANNED=2025` or `2250`): fetches a match session's finished branch, merges `origin/main`, rebuilds the replays, checks HP (`hpcheck.py`)
- `fin2.py` (closed sheets), `fin3.py` (open sheets): score, error, teams drawn afresh; a second games.jsonl gives the pairing-by-pairing difference
- `chk_all.sh NAME 2025|2250 [OLD]`: `take.sh`, the figures (compared with match OLD), the report and the preview checks in one go
- `done.sh NAME NOTES TITLE open|closed`: RESULTS.md (`putin.py`), README line, links (`relink.py`), commit, push, page check (`chk6.js`)
- `mean3.py NEW:OLD... KEY`: the mean change of one side's share over several matches, pairing by pairing (run it from `versus/`)
- `relink.py`: the list of current matches (`CUR`) that every page links to
- `gen30.py`: made the run.sh and match.json of Salamence v1.8's open-sheet round
- `gen29.py`: made the run.sh and match.json of Salamence v1.8's closed-sheet round
- `gen28.py`: made the run.sh and match.json of Metagross v0.6's round
- `gen27.py`: made the run.sh and match.json of Metagross v0.5.1's round
- `gen26.py`: made the run.sh and match.json of Metagross v0.5's round
- `gen25.py`: made the run.sh and match.json of Dragonite v1.17's round
- `gen24.py`: made the run.sh and match.json of Salamence v1.7's round
- `gen22.py`, `gen23.py`: made the run.sh and match.json of Dragonite v1.16's round (closed and open sheets)
- `gen21.py`: made the run.sh and match.json of Tyranitar v1.14's round
- `gen20.py`: made the run.sh and match.json of Metagross v0.4's round
- `gent.py`, `gent2.py`, `genm.py`: made the run.sh and match.json of the rounds with Tyranitar v1.11 and Metagross v0.2
- `notes-*-example.md`: the "How to read it" notes put into a RESULTS.md
