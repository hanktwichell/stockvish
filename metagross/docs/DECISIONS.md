# Metagross: decisions

Added to at the end; an entry that is overturned gets a new one that names it. "Owner" or "session" says who decided. Evidence is in
[`LOG.md`](LOG.md) unless another file is named. This first version was written on 2026-12-27 from the log, so earlier entries give what the log gives.

## 2026-12-25 · Built from scratch (owner)
**What:** share only the simulator and the match tools; no code or network of another engine. A first copy of Salamence's was deleted unpushed.
**Why:** the owner's instruction.

## 2026-12-25 · The final test fixed in advance (session)
**What:** `FINAL_TEST.md`: four bars, run once on a frozen commit; a number only after passing.
**Why:** so that nothing in it can be chosen by looking at results. Changes are allowed only before its first game, and are logged.

## 2026-12-25 · No conclusion from fewer than 600 games (session)
**Why:** readings at 200 games misled twice that day (team preview, search scaling).

## 2026-12-25 · n76 to the ladder as v0.1 (owner)
**What:** commit `5950260a2`, closed `belief=1:blind=0.3`, no memory, best of three plain. A first ladder test; development goes on.

## 2026-12-26 · Play the likeliest move (owner)
**What:** floor=1 by default for v1.0 and the ladder; team preview keeps its mixing.
**Why:** stronger against the engines (+4.2 ± 3.1 against Salamence in the simulator; Dragonite and Tyranitar clearly ahead at full time).
**Known cost:** the exploiter scores 57.5% ± 1.9 (limit 55%), so bar 2 is not met.
**Rejected:** the default draw (floor 0.15; loses to the engines); lean=0.6, near=0.0002, rel=0.5, floor=0.3, anchor (in between, or not shown);
pfloor=1 at the preview (46.0% against Salamence).

## 2026-12-26 · Stay at 2 s a move (session, after the owner allowed 5 s)
**Why:** 5 s against Salamence's 2 s scored 45.0% [40.9, 49.1] on 200 pairs; extra time bought nothing on Showdown.

## 2026-12-26 · n122 as v0.2 on the ladder (owner)
**What:** commit `7c52c5f27`, likeliest-move play.

## 2026-12-26 · Development stopped, then resumed (owner)
Stopped 10:19 UTC, resumed 11:30 UTC on `claude/nice-allen-92zq92`.

## 2026-12-26 · Dropped on evidence (session)
No gain shown for any of these; do not reopen without new evidence.

| Dropped | Result |
|---|---|
| More time, wider or narrower menus, other search settings, alt | level, or gain only at few steps |
| 6-layer and 128-wide networks, richer inputs, deeper-search and likeliest-move self-play, three networks averaged | level or worse |
| Reading the opponent's sets from their choices | +0.0005 on the chance of the true set |
| Sixteen guessed worlds against six | 49.7% [47.0, 52.3] |
| Beliefs without `blind` against `blind=0.3` | 50.7% [48.1, 53.2] (400 steps; full time to be re-measured) |
| Honest chances (`sharpen=1`) | 49.6% [46.9, 52.3] |
| Abilities told (a ceiling test) | 46.2% then 48.8% on new pairs: no gain |
| theirs=24, mine=24:theirs=24 | no gain |

## 2026-12-26 · Propose memory for the closed-sheet ladder (owner's yes to posting; the ladder itself not yet decided)
**What:** `54f7c92e6` with `past=1:own=1:recall=1` and harness `mem=FILE:bk:own:`, closed sheets only, an empty memory file of its own; best of
three stays on v0.2. [PR 3 comment](https://github.com/hanktwichell/stockvish/pull/3#issuecomment-8112121566).
**Why:** opponents return (261 of v0.2's 262 ladder games were against a player our bots had met at least three times with the same six);
+7.1 [+1.7, +12.4] against Tyranitar; 67.0% [63.5, 70.5] on the strong bot's matchup; no harm against strangers (51.2% [48.5, 53.8]).
**Against:** Dragonite +1.1 [-4.4, +6.7], not shown; open sheets not measured. Overturns the earlier "memory stays off"
(`../results/memory/README.md`, Dragonite).

## 2026-12-27 · Measure memory against Salamence v1.1 to v1.3 (owner)
**What:** closed sheets, full time, 300 pairs an arm each; no score read before both arms are full. Command in `STATE.md`.
**Why:** the owner asked. "Through v1.3" is read by the session as Salamence's versions.
**Outcome:** memory helps against all three (+9.3, +8.3, +8.5); it stays on for closed sheets.

## 2026-12-27 · v0.3 on the normal ladder (owner)
**What:** `54f7c92e6` with opponent memory, Team S, 250 games from 07:40 UTC; best of three stays on v0.2. Runs in Dragonite v1.9's ladder program.
**Why:** the evidence in the entry of Dec 26 that proposes it; the integrator's rehearsal found no faults. Approved to the integrator, and again in this project's session.

## 2026-12-29 · Development goes on without asking at each step (owner)
**What:** "you dont need my approval to continue your quest developing this engine". Read as: experiments, training and tests inside `metagross/`.
Not read as covering pull requests, `engine/`, or best-of-three changes the integrator says need the owner.

## 2026-12-29 · Small trial: self-play from positions lost to Salamence (owner)
**What:** `../exp/hard/README.md`, rule fixed before any result. **Loosens** "nothing is trained on games with Salamence" (Dec 25): the positions are
used as starting points, but no move, value or result of Salamence. The owner was asked for a trial aimed at those positions and said yes.
**Why:** more time, search settings, larger networks and other self-play gave nothing; what the network is shown is what is left.

## 2026-12-29 · Dropped: self-play from positions lost to Salamence (session, by the rule set beforehand)
**Outcome:** two runs together 50.1% ± 0.9 against ordinary self-play, 50.2% ± 1.3 against n122. n122 stays.

## 2026-12-29 · Measure memory on open sheets (session)
**What:** `past=1:own=1`, harness `mem=FILE:own:`, against Salamence v1.3, 300 pairs an arm; rule in `../results/memory/README.md`.
**Why:** memory is the only thing that has gained lately, and best of three still plays without it. Memory of one set alone showed nothing (`../results/sets/`);
opponents who return are a different case.
**Outcome:** -1.3 [-6.2, +3.5], not shown: best of three stays without memory; no v0.4 from this.

## 2026-12-29 · The better-weighed team preview stays off (session, by the rule set beforehand)
**Outcome:** with `share=1` the estimates of plan pairs are clearly better (`../exp/preview/README.md`), play 50.4% ± 1.0 over 8,000 games.

## 2026-12-30 · Ladder opponents' choices stay out, their previews go in as v0.4 (session, by the rules set beforehand)
**Outcome:** `people=ladder:plean=0.4` failed its repeat (strong engines -2.9 ± 1.7, limit -2). `pk=0.5` passed the full-time test for harm (+0.8 [-4.4, +6.1]); its gain on the ladder is an estimate by our own network
(+2.2 ± 1.2 and +1.4 ± 0.3 points), not games won. v0.4 = v0.3 + `pk=0.5` + the Imprison repair, for the normal ladder, posted on PR 3 for the integrator's checks (owner: "keep going until v0.4 is on the ladder").

## 2026-12-30 · v0.5 trains the network on far more self-play (session, by the swap test's rule)
**What:** `../exp/scale/README.md`: up to three rounds of 300,000 games. Reopens "more self-play gives nothing": those trials were small (at most 125,000 games, 4,000 steps).
**Why:** with both of Salamence's networks our search is level with it (+4.1 ± 3.3); its own gain came from 900,000 games. Its method and its list of teams are used, none of its networks or games.

## 2026-12-31 · A new network design for v0.5 (session)
**What:** `../train/pairs.py`: attention told what each Pokémon can do to each. **Why:** more games, width and exchanged places left n122's loss on unseen games where it was, while Salamence's wide network does better on our own games.
The idea comes from Salamence's log; the design, code, games and training are ours, and nothing of its networks goes in.

## 2027-01-01 · v0.5: the pair-facts network, without `pk=0.5` (session, by the rules set beforehand)
**What:** `nets/q128.bin` in place of n122, v0.3's settings. Posted on PR 3 (owner: "keep going until v0.5 is on the ladder").
**Why:** the first network to beat n122 at equal time. The preview lean was left out on Dec 31, when v0.4's first two ladder rounds were no better than v0.3's; its two rounds since were better, so whether it helps is still open.
**Weak spot:** with AMX, which the ladder machine now has, the gain is small (51.0% ± 1.3, after a failed 50.0% ± 1.8 with a slower build).
**Outcome:** in play on the normal ladder since 04:29 UTC Jan 1, after the integrator's checks.

- **Jan 2: v0.6 is v0.5.1 with `q900`** (900,000 self-play games, 300,000 of them by v0.5's network). More games of this kind still help, a little: 0.0024 on unseen games, about 1 point head to head.
