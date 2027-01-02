# Our build (not a version, nothing here has passed a test of strength)

- **Base:** Salamence v1.6, commit `8b0896f8a`. It has the repair for choices that a guessed Imprison seals.
- **Ours:** `garchomp.patch`: `again=MS` (less time when Showdown asks again after refusing a choice for something hidden), Salamence's own 8-bit weights (`w8=1`, two files of `240eefb29` unchanged), and one more test, all off unless asked for. Since Dec 29 also the repair of the strength test's two faults ([`../repair/`](../repair/README.md)): this build is called `g3`, the strength test's `g2` is that of commit `0afe0c6af`.
- **Networks** come from outside: `SAL_NET=FILE` in battle, `pvnet=FILE` in `SAL_SET` at preview. Ours for battle is `r8` (`dcc70495`) so far.
- **`PLAIN=1`** builds the base alone, as the other side of the strength test.

| File | Use |
|---|---|
| `build.sh DIR` | makes the worktree, applies the patch, builds, runs the engine's own two tests |
| `zoroark_teams.py TEAMS OUT` | teams in which a Zoroark stands beside holders of choice items |
| `faults.sh W DIR TEAMS PAIRS OUT [MS]` | the build against itself in real Showdown, counts faults only |
| `prove.sh DIR` | shows that the seal tests fail without the repair |

Matches with it: `../match/pairs.sh`.

4,100 clean games of `g3` in real Showdown (Dec 30): no fault. Raw: `../results/phase1/clean3/`.

**`g4`** (Dec 30): `PATCH=g4.patch bash build.sh DIR`: `g3` and track 3's repairs of what the search believes (Leech Seed, binding moves, Glaive Rush, Curse, Destiny Bond; formes taken in battle; the opponent's health behind a shown percentage; Trace on a Mega). Takes `g3`'s place only by the rule in `../docs/LOG.md` (job `repair1`).

**`g5`** (Jan 1): `PATCH=g5.patch bash build.sh DIR`: **a trial, not a candidate, not for the ladder.** `g4` and the reader: what a returning opponent replies to our six with theirs, learned from Showdown's log alone, one file for each opponent and pair of sixes. On with `rd=DIR` in the harness's spec; without it the program is sent nothing new and plays as `g4`. Where it comes from, its checks and its rule: [`../tracks/port/real/`](../tracks/port/real/README.md).
