# v0.4 against v0.3, full time, closed sheets
Rule and plan: `../../exp/ladder/README.md`, step 3. Opponent Salamence v1.3, each with its memory; 2 s a move, 8 s of preview; our matrix tiles off, as on the ladder's machine; 100 development teams, seed `v04`, 300 pairs an arm (Dec 30, 11:25 to 16:00 UTC).

| Arm | Result | Illegal, late, fallback moves of ours |
|---|---|---|
| `full-s13-v03` (v0.3's settings) | 286-314, 47.7% [43.9, 51.4] | 2 illegal, both in one Imprison ending |
| `full-s13-v04` (the same plus `pk=0.5`) | 291-309, 48.5% [44.7, 52.3] | none |

Same pairs, v04 minus v03: **+0.8 [-4.4, +6.1]** points: passed (not worse than -3, no faults). It shows no gain against Salamence and could miss a loss of a few points.
The scores were read once too early, at 250 and 230 pairs (-1.3 [-7.1, +4.5]); nothing was changed after that.

**After the match** the Imprison fault was mended in `src/main.rs` (`unseal`, `offered`); it acts only while a foe's Imprison is up or when nothing we would choose is on offer. `exp/seal/play.js`, teams of two, 240 games: the match's build 14 illegal answers and 185 answers put right by the harness; the mended build 0 and 0.
`check-final`: the mended build, 6 pairs at full time: 6-6, no faults.
Compare: `python3 match/compare_arms.py results/ladder-model/full-s13-v04 results/ladder-model/full-s13-v03`.
