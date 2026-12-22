# Does following the metagame help? The larger test

Everything above "Result" was written and committed (a4274c37) before the run, on Dec 22.

The first test (18 teams) found 0.0% ± 0.4 between spreads tuned for the current metagame and for the one before Reg M-D.
This one is built to see a smaller effect. Nothing below changes once it has started; the result goes under "Result",
whichever way it falls.

**Teams.** 120 different Reg M-D teams from the ladder, drawn by the expected usage of Dec 20 (81 have a Pokémon that no
M-C event before Dec 3 had). Each starts from spreads drawn from the old ladder statistics, the same for both arms.

**Two arms**, the same but for what they know. Seed (one per team), search and games are the same (27,720 a team). Every
proposal is taken, confirmed or not: it did as well before, and shows more of what the metagame does.

| | current | old |
|---|---|---|
| usage expected on | Dec 20, Reg M-D | Dec 3, Reg M-C |
| opponents | any in the pool | only Pokémon seen in M-C events by then (`strict=1`) |
| spreads of opponents, and to try | M-C ladder statistics blended with M-D teams | M-C ladder statistics alone |

No team of a judging field, or one with the same six, is in either pool or in the blended spreads.

**Judge.** The first engine's `teameval`, `human` player, 10,000 games a team against a field, the same opponents and seeds
for both arms. Fields: the 53 online Reg M-D teams, and the 49 Las Vegas teams (Reg M-C, Dec 6).

**Primary measure.** Current minus old against the M-D field, mean over the 120 teams. Following the metagame is shown to
help if this is above 0 by a two-sided z-test at 5%. The error should be about 0.15%, so an effect of 0.4% would be found four
times in five. If it is not significant, the answer is the 95% interval: with its top under 0.5%, any benefit is small.

**Secondary.** (1) The same difference on the M-D field less that on the Las Vegas field: are spreads fitted to their own
metagame, rather than one arm tuning better in general? (2) The primary measure with and without newcomers on the team.
(3) What each arm gains over the starting spreads.

**No peeking.** The judge runs only after all 240 tunings are done. No team is dropped unless a program fails on it, and then
from both arms, and that is reported.

**Known limits.** The judge's opponents are fixed, so the error is over teams, not over possible fields. The current usage
includes the events the M-D field played in, which favours the current arm. The old arm's opponents are December ladder teams
reweighted, so their moves and items are partly current, which favours the old arm. The 82 of 318 M-D sets published
without a spread were filled in with typical current ones.

## Result (Dec 22)

**Not shown to help.** Current minus old is +0.24% ± 0.14 (z 1.7; 95% interval -0.04% to +0.52%), short of the 5% level.
All 240 tunings and all judging finished; no team was dropped. The run was stopped once by a time limit and went on where
it was, before any judging.

```
120 of 120 teams judged in every version
PRIMARY current - old, M-D field                     +0.24% ± 0.14  z +1.7  95% -0.04 to +0.52  58 up 62 down of 120
current - old, Las Vegas (M-C) field                 +0.26% ± 0.14  z +1.9  95% -0.01 to +0.53  66 up 51 down of 120
M-D difference less the Las Vegas one                -0.02% ± 0.12  z -0.2  95% -0.25 to +0.21  57 up 58 down of 120
primary, teams with newcomers                        +0.15% ± 0.17  z +0.9  95% -0.18 to +0.48  37 up 44 down of 81
primary, teams without                               +0.43% ± 0.25  z +1.7  95% -0.07 to +0.93  21 up 18 down of 39
cur - starting spreads, md field                     +1.37% ± 0.16  z +8.8  95% +1.07 to +1.68  91 up 26 down of 120
cur - starting spreads, lv field                     +1.62% ± 0.17  z +9.7  95% +1.30 to +1.95  99 up 21 down of 120
old - starting spreads, md field                     +1.13% ± 0.16  z +7.0  95% +0.82 to +1.45  87 up 31 down of 120
old - starting spreads, lv field                     +1.37% ± 0.17  z +8.0  95% +1.03 to +1.70  91 up 26 down of 120
```

- **Spreads don't look fitted to their own metagame.** Whatever lead the current arm has, it has just as much against Las Vegas
  teams from the *old* regulation (+0.26%). The part that belongs to Reg M-D is -0.02% ± 0.12.
- So if the lead is real, it comes from something useful in any metagame. Better spread statistics to try is one
  candidate; the test changed those along with the opponents and can't separate them.
- Teams with a newcomer didn't gain more from knowing the current metagame (+0.15% ± 0.17) than the others (+0.43% ± 0.25).
- The interval's top, 0.52%, is just over the 0.5% that the plan would have called small. A benefit of up to about half
  a win in a hundred games is not ruled out.
- Tuning itself works in both arms: +1.1% to +1.6% over the starting spreads, each at least 7 standard errors from 0.
  Those starting spreads were typical ones off the ladder, not the players' own, which are harder to beat (RESULTS.md).
