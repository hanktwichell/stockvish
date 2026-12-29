# Our build on a machine without AMX, such as the ladder's (plan, Dec 29; nothing played for it)

Paper only, for the manager. The ladder machine's numbers are the integrator's counts in Salamence's log (`ebec4587f`, "v1.7, begun December 28").

**What plays there: the final build with the same settings, nothing special.** `r8` with 8 bits in battle, `c128` with 8 bits for the whole preview (`pvnet=own:w8=1`). The ladder machine has VNNI, which 8 bits need. With this very preview it managed 25 to 41 searches (median 32) in at most 7.34 s. So we don't need Salamence's special ladder setting (`pvgrid=1`), and "the same settings everywhere" stays true. This preview is not worse than v1.6's there (51.1 ± 1.5, Salamence's test); better isn't shown.

**Does `r8`'s gain hold there? Probably, not shown.**

| | Steps in a 2 s move | `r8` against `c64` |
|---|---|---|
| cloud machine with AMX, 2 s | about 5,500 to 6,000 | 51.08 ± 0.98 (Showdown) |
| the same, 1 s | about half | 51.54 ± 0.65 (simulator) |
| ladder machine, 2 s | 1,623 (`c64`), 1,822 with 8 bits | never played |

`r8` has the size and speed of `c64`, so it loses no steps there, and it was no weaker with half the steps. 8 bits give a tenth more steps on both kinds of machine and showed nothing by themselves (50.2 ± 1.3). I expect +1 to +1.5 against v1.6 as the ladder plays it; odds that 16,000 games show it: 75%.

**The check, by steps and not by the clock,** so that our fast machines can play it like the slow one: simulator, own previews, development teams, new seeds. Ours: 1,822 steps, 30 preview searches, `w8=1`. Salamence v1.6 as on the ladder: `c64`, 1,623 steps, `pvgrid=1`, 45 searches (its median there on Dec 29). 16,000 games, one look. **Lower end above 50: "the gain holds at the ladder machine's speed". Otherwise: "not shown there".** Nothing in the build changes either way.

**Then, only if the build is to go there:** (1) 600 clean games with the tiles off (`SAL_NOTILES=1`), faults only; (2) the integrator times it on the ladder machine beside the live games: 18 recorded previews and the 38 recorded moves, no game played. If the median preview has fewer than 20 searches or a run takes over 7.5 s, it plays with `pvgrid=1` and says so. Ladder games themselves need the owner's word.

**Cost (my estimates):** the check about 25 machine-hours, three hours on nine machines; the clean games about 5; the timing about a quarter of an hour of the integrator's. No money. **When:** after the strength test's first try, wherever the manager puts it; it has to be read before the final test goes to the owner (Jan 7).

**What it won't do:** help bar 5. 500 ladder games a side tell two engines apart only from about 6 points up, and our edge is about one.
