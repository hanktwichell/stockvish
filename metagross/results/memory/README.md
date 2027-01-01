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

## Full time (2 s a move, 8 s preview) against Dragonite v1.8: gain not confirmed
Same six teams and pairs, both arms clean. Memory arm stopped at 264 of 300 pairs on Dec 26 (`full-d18-mem-partial/`); the arm without
memory was played later that day on another machine, to 264 pairs, with the memory branch's build 26f3c1913 (`full-d18-base/`).

| | pairs | score | by thirds of the match |
|---|---|---|---|
| with memory | 264 | 52.5% [48.5, 56.4] | 52.8 / 55.7 / 48.9 |
| without | 264 | 51.3% [47.2, 55.5] | 55.1 / 48.3 / 50.6 |
| with minus without, shared pairs | 263 | **+1.1 [-4.4, +6.7]** | |

Neither a gain nor its absence is shown: the interval still holds part of the fast-time +7.7 [+2.7, +12.6]. Memory stays off.
(On the 100 dev teams, without memory, the lead's match gave 58.8% [54.4, 63.1]; other teams, and Dragonite forgetting little there.)

## Full time against Tyranitar v1.8: memory helps
Same six teams, pairs, build (e635cc4bd) and network (n122) in both arms, both clean. The memory arm was stopped at 233 of 300 pairs on machine F
(`full-t18-mem-partial/`); the arm without memory was played on Dec 27 on another machine (`full-t18-base/`; one container restart, resumed at the next pair).

| | pairs | score | by thirds of the match |
|---|---|---|---|
| with memory | 233 | 66.3% [62.3, 70.3] | 65.6 / 69.5 / 63.9 |
| without | 240 | 58.5% [54.7, 62.4] | 60.6 / 64.4 / 50.6 |
| with minus without, shared pairs | 233 | **+7.1 [+1.7, +12.4]** | |

Fewer than 600 games an arm. Both opponents together, weighted by precision (496 pairs, worked out after seeing both): **+4.2 [+0.4, +8.1]**.

## Full time against Salamence, 600 games an arm
Same six teams, 2 s a move, 8 s preview, the arms taking turns every 50 pairs on one machine (`run_sal.sh`), engine source of 54f7c92e6. No score was used before both arms were full; v1.2's part scores were seen once, at 474 games, in the script's printout, and nothing was changed.

| Opponent | without memory | with memory | with minus without, same 300 pairs |
|---|---|---|---|
| Salamence v1.1 (keeps no memory of us) | 50.0% [46.4, 53.6] | 59.3% [55.4, 63.2] | **+9.3 [+3.8, +14.8]** |
| Salamence v1.2 (remembers us) | 41.2% [37.5, 44.9] | 49.5% [45.8, 53.2] | **+8.3 [+3.1, +13.6]** |
| Salamence v1.3 (remembers us) | 37.2% [33.7, 40.7] | 45.7% [41.8, 49.6] | **+8.5 [+3.2, +13.8]** |

By thirds of the match, v1.1: with 59.0 / 59.5 / 59.5, without 52.5 / 46.5 / 51.0. v1.2: with 51.0 / 49.0 / 48.5, without 43.5 / 37.5 / 42.5. All arms clean. v1.2 keeps its own memory in both arms, so ours brings us from behind to about level with it. v1.3: with 49.5 / 48.5 / 39.0, without 38.5 / 35.5 / 37.5; still behind it with memory.

All three together, averaged over the same 300 pair numbers (looked at afterwards): +8.7 [+5.5, +11.9]. One thing to watch, also seen afterwards: against v1.3 the gain is +11.0 and +13.0 in the first two thirds and +1.5 [-8.1, +11.1] in the last. The drop is -10.5 ± 11.5, so not shown; a longer match would tell whether v1.3 catches up as it learns us.
The three versions were played one after another, without memory of ours 50.0, 41.2 and 37.2%: on these six teams only, not a measure over the development teams.

## Not done
The four parts apart (`past`, `own`, `recall`, harness `bk`). (Players never met: no harm seen, 51.2% [48.5, 53.8], `analysis/ladderbot/README.md`.)
To resume: `versus/setup.sh` as in `match/mg.sh`'s head, a file with the first six teams of `teams/dev.txt`,
then `run_full.sh d18` (edit its paths; rerun until both arms hold 300 pairs) and `run_part.sh TAG HARNESS_SPEC ENGINE_KEYS` for one
fast arm, e.g. `run_part.sh past "mem=MEM:" ":past=1"`.

## Open sheets (written before the first game, Dec 29)
`run_open.sh`: Salamence v1.3 with its own memory, open sheets, 2 s a move, 8 s preview, the same six returning teams, 300 pairs an arm, same pairs.
Ours: `MG_SET=past=1:own=1`, harness `mem=FILE:own:` (`recall`, `bk`, `belief` and `blind` are for closed sheets); without: v0.2's open-sheet play. No score read before both arms are full.
- *Helps*: the whole 95% range of with minus without is above 0, and no new trouble. Then the checks for v0.4 on best of three (no-AMX timing).
- *Otherwise*: not shown; best of three stays without memory. No extension of this match.
- What it can't tell: single games between six teams, not sets; and engines, not people.

**Result (16:10 UTC Dec 29): not shown.** 300 pairs an arm, clean (`open-s13-mem/`, `open-s13-base/`):

| with memory | without | with minus without, same pairs |
|---|---|---|
| 43.2% [39.5, 46.8] | 44.5% [41.1, 47.9] | **-1.3 [-6.2, +3.5]** |

By thirds: with 43.5 / 44.5 / 41.5, without 43.5 / 45.5 / 44.5. Best of three stays without memory. A guess, not tested: on closed sheets the gain
came mostly from knowing their sets and back two (`recall`, `bk`), which open sheets largely give for free.

## The parts apart (Dec 30, rule written before any game)
`run_apart.sh`: closed sheets, 0.5 s a move, 2 s of preview, Salamence v1.3 with its own memory, the six returning teams, new seed `apart1`, 300 pairs an arm,
the same pairs. Arms: `all` (as on the ladder: `past=1:own=1`), `nopast`, `noown`, `own2` (`past=1:own=2`). `recall` and `bk` stay on in every arm.
No score is read before all four are full.
- `nopast`, `noown`: information, what each part is worth; nothing is switched off unless its arm beats `all` with its whole 95% range above 0.
- `own2`: goes on to full time (300 pairs an arm, new seed) only if it beats `all` by 2 points or more. This stage only picks; the full-time match decides.

**Result (Dec 30, 02:39 UTC; 300 pairs an arm, clean; records `apart-s13-*/`): nothing changes.**

| Arm | Score | Against `all`, same pairs | By thirds of the match |
|---|---|---|---|
| `all` (as on the ladder) | 49.3% [45.4, 53.2] | | 51.0 / 54.5 / 42.5 |
| `nopast` | 46.7% [43.0, 50.3] | -2.7 [-7.8, +2.5] | 49.0 / 49.0 / 42.0 |
| `noown` | 49.0% [45.4, 52.6] | -0.3 [-5.5, +4.8] | 51.5 / 48.5 / 47.0 |
| `own2` | 46.3% [42.7, 50.0] | -3.0 [-8.3, +2.3] | 48.0 / 44.5 / 46.5 |

Neither part is shown to matter by itself; the match can't see less than about 5 points. `own2` is not 2 points ahead: dropped. There was no arm without any memory, so this says nothing new about the whole.
