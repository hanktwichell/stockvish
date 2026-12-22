# Does following the metagame help? The plan (written Dec 22, before the run)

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
