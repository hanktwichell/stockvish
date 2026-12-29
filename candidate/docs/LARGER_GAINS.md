# Where more than one point could still come from (written Dec 29, no tests made for it)

**Bad news first: I know of nothing that is shown to be worth more than one point against the newest Salamence.** Eleven levers failed, one was kept, and that one gave 51.08 ± 0.98. Levers 1 and 2 of this week most likely add nothing either (1 in 6 and 1 in 5). What follows is my ranking, with guesses marked as guesses.

| | Idea | My guess | What speaks for it | What speaks against it |
|---|---|---|---|---|
| **1** | **Rounds of practice games played by the taught wide network**, then teaching it on them, again and again | +1 to +2 over a week or two on eight machines; 1 in 4 for more than one point | It is the only road that has paid more than once: `c64` over its forerunner 52.4 ± 1.2 (48 steps a move only), our `r8` over `c64` 51.54 ± 0.65 (one second). The wide one learned more from the same games than the narrow one | Three of Salamence's rounds gave nothing. Our four rounds together gave about a point. Gains shrink from quick games to 2 s |
| **2** | **A faster wide network** | +0.5; 1 in 6 for more than one point | At equal steps it was worth +2.4 ± 1.3, at equal time nothing (49.3 ± 2.2) | See below: I had this at 2 to 3 points and was wrong |
| **3** | **Reading opponents**, where they have something to read | nothing against Salamence; perhaps several points against engines and people with habits | With closed sheets Salamence v1.4 scored 5.7 ± 2.0 more than v1.2 against Dragonite and Tyranitar, when models, memory and match program changed together | Every form of it that we tried against a strong stranger failed. It serves bars 3 and 5, not the strength test |
| **4** | **The team and its spreads** | +3 on the ladder, zero in every test where both sides hold the same teams | Tuned spreads gave +3.5 to +4.4 with Dragonite playing | The last retuning gave +0.5 ± 0.9; it is the Teams project's work |

## Why the faster wide network is smaller than I thought
- **The most it can gain is bounded.** A step costs 333 µs with `r8` and 637 µs with the wide one (6,010 and 3,140 steps in 2 s). Even a wide network as cheap as the narrow one would give it 1.9 times today's steps, no more.
- **Steps are worth little up here.** Four times the time showed about 0.35 points a game above one second (by judged moves, a lower bound), and no match ever showed a gain: 2 s against 0.5 s 50.9 ± 4.2, 2.5 times the time 48.8 (588 games), 5 s against 2 s 45.0 [40.9, 49.1].
- **The +2.4 was measured at 48 steps a move.** With thousands of steps the search repairs much of what a weaker judge gets wrong. So the wide network's lead has probably shrunk, rather than been eaten by its slowness.
- **The obvious speed-up has been tried.** 8-bit weights are in. Salamence's code notes that byte tiles were slower than the present way for matrices this small.
- **Cheapest test that could close it:** the wide network at 2 s against itself at 1 s, 4,000 games, about ± 1.3. If the upper end is under 51.5, speed is closed for good, for every network. Not before the strength test.

## What I would do
Finish the order as agreed. If the wide network wins the big match, start idea 1 with every machine the strength test doesn't need. If it loses, idea 1 goes on with the narrow one and I expect half as much. **Hoping for a jump isn't a plan: I expect the best bot of the second week of January to be 1 to 2 points better than the newest Salamence.** The final test's 60% stays out of reach by everything I know.
