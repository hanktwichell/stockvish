# Where the numbers in `CEILING.md` come from

| Number | Source |
|---|---|
| Lever 1: 49.3 ± 2.4 (1,600 search steps, 1,200 games), 54.4 ± 2.5 (100 steps) | `LOG.md`, "blind1600" and lever 1's first runs; `results/phase1/blind1600/`; `EVIDENCE.md` section 3 |
| Lever 2: 51.06 ± 2.01, 919-881; true gain -1 to +3 | `results/phase1/judge_sal/kill/k761.txt` to `k772.txt`, `python3 lab/score.py --pool 900 ...`; `LOG.md` 21:52 |
| The judge is better: error 10.45 → 9.17 points | `results/phase1/judge_sal/mark22.out` |
| Against Dragonite v1.9: 1,412-838 closed, 1,204-821 open | `versus/results/salamence21`, `salamence19` |
| Against Tyranitar v1.10: 1,349-901 closed, 1,112-913 open | `versus/results/salamence22`, `salamence20` |
| The same two on 147 fresh teams, closed: 59.6 [57.0, 62.1] | branch `claude/determined-brown-qly6k4`, `salamence/docs/LOG.md`, "Version 1.5" (not in the report) |
| Against Metagross v0.2: 318-282 closed, 305-295 open, 51.9 [49.3, 54.6] together | `results/phase1/base_cts/`, `base_ots/` |
| 4 points better passes nine times in ten; 3 points 45%, 2 points 5% | `FINAL_TEST.md` part 1 (54.2 to 54.5%); mine: the four matches against Metagross and v1.4 at 2,000 games, ± 2.05 each, taking the other four as passed |
| Longer thinking 50.9 ± 4.2; longer lists 48.3 against 49.5, -1.5 ± 4.5, -3.7 ± 2.7 | `EVIDENCE.md` section 11 |
| v1.2 to v1.4 against Metagross: +0.8 ± 3.2 | mine: Metagross v0.2 had 50.1% closed and 47.7% open against Salamence v1.1 (1,200 games each, `EVIDENCE.md` section 1), so v1.1 had 51.1 on average; v1.4 has 51.9. Other teams and seeds, so a rough comparison |
| v1.2 on v1.1, closed: +12.3 ± 3.2 and +9.6 ± 3.2, together 10.9 ± 2.3 | `salamence/docs/LOG.md`, "Versus on v1.2" |
| v1.4 on v1.2, closed: +5.7 ± 2.0 (on our 15 teams; for other teams about +2 to +10) | `lab/versus_gain.py`, `results/phase1/versus_gain.out`; `RESULTS.md` of `salamence21` and `salamence22` |
| Four things changed between v1.2 and v1.4 | `salamence/docs/LOG.md`, versions 1.3 and 1.4; `run.sh` of `salamence17` and `salamence21` (memory `mw`); `git diff 97528904 a2f16218 -- engine/harness` |
| Salamence's new network 52.4 ± 1.2 (4,000 games, 48 steps) | branch `claude/determined-brown-qly6k4`, `salamence/docs/LOG.md`, "Round 10, first half" |
| A copy beats the likeliest move 57.5 ± 1.9; mixing costs 6 to 9 points against engines | `EVIDENCE.md` section 8 (Metagross's log; 100 steps, open sheets) |
| The odds for the bars | my judgement, `PLAN.md` section 5; bar 1 unchanged because nothing new passed |
| Averages within one family: Salamence's two at 600 ms 48.2 ± 4.2; its r8 and r9, r6 to r9: no better on held-out games; Metagross's three at 1,000 steps 52.7 ± 3.4 for three times the cost; Dragonite's two 48.8 ± 4.9 | `salamence/docs/LOG.md` lines 86 and 108; `metagross/docs/LOG.md` line 194 on branch `claude/project-thread-2b542r`; `engine/docs/ENGINE.md` line 1669 |
| Tuned spreads +3.5 ± 1.2, +4.4 ± 1.6 | `engine/docs/ENGINE.md` lines 1608 and 1637 |
| Last retuning +0.52 ± 0.89 (Team A Fake Out, spreads, 8,000 fast games) | `engine/docs/ENGINE.md` line 1824. Changing two Pokemon of it gave +3.2 ± 3.1 in one run (line 1826) |
| 17,500 games and 66 hours for 1 point, four times in five | mine: 47 points of spread a game (from the base match's pairs), 265 full-time games an hour |
| `J0` against `J0.5`: 295-305 | `results/phase1/judge_sal/choice/` |

Left out of the report after checking: the new Team S's +5.9 ± 3.1, because half of that test used opponents' lists with wrong items that favoured one of our Pokemon (`engine/docs/ENGINE.md` lines 1877 to 1882), and has to be measured again. On the ladder Dragonite v1.9 stands higher than Salamence v1.2 and v1.3, with a different team; v1.4 has 21 games there (`engine/docs/ENGINE.md` line 1837).

Added Dec 27: the closed idea (16 to 18%, 25%, 14 points): `LOG.md`, "Lever 3's check", files `results/phase1/truth/`. The bigger network at preview, 51.5 ± 1.5 (3,600 games, 48 steps, simulator): branch `claude/determined-brown-qly6k4`, `salamence/docs/LOG.md`, "The wider network at team preview". The preview check: `LOG.md`, "The preview check, second version of its rule".
