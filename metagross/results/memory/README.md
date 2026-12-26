# Memory of returning opponents (closed sheets), Dec 26

Off by default. To switch on: the harness spec gets `mem=FILE:bk:own:` (in `match/mg.sh`: `MG_SPEC="mem=MEM:bk:own:"`) and the engine
`MG_SET="belief=1:blind=0.3:past=1:own=1:recall=1"`.
- `past=S`: the preview leans on how this opponent led and what it brought in its n earlier games with this team (`oppPreview`), with
  share S·n/(n+2); the rest of the opponent still answers us as well as it can (`preview::preview_known`, `setmem::past_plans`).
- `own=W`: how our own plans did in earlier games between the same two teams (`ownResults`) moves each plan's value by W times
  how much better than our average in the pairing the games like it went (`setmem::own_bonus`).
- `recall=1`: an item, ability or move the harness is sure of (it saw it in an earlier game) counts as seen in the beliefs.
- `bk` (harness): its guess of their back two from earlier games, which the beliefs already read.

Measured in real Showdown, closed sheets, network n122, likeliest-move play, against the release engines with their own release memories,
on six returning teams (the first six of `teams/dev.txt`, `SEED=pool`), memory lasting the whole match (per part, 150 pairs), 300 pairs
an arm, same pairs in both arms. `match/compare_arms.py MEM_DIR BASE_DIR` gives the lines below. All matches clean.

| Opponent, time | without memory | with memory | with minus without, same pairs |
|---|---|---|---|
| Dragonite v1.8, 0.5 s a move, 2 s preview | 51.7% [48.1, 55.2] | 59.3% [55.8, 62.8] | +7.7 [+2.7, +12.6] |
| Tyranitar v1.8, 0.5 s a move, 2 s preview | 55.7% [51.9, 59.5] | 65.8% [62.5, 69.2] | +10.2 [+5.5, +14.9] |

By thirds of the match, without memory against Tyranitar: 60.0 / 58.5 / 48.5 (it learns us); with memory: 63.0 / 68.0 / 66.5.
Not measured apart: which of the four parts carries the gain. Full-time matches: see below when they are in.
