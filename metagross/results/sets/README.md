# Memory across a set (best of three, open sheets): what was measured, Dec 25

Network n108. "Simulator": `bin/sets` (sets of three, the other side's back two hidden until they come in), 100 steps a move, 800 ms of
preview, `teams/dev.txt`; a pair is two sets of three games with the teams swapped; intervals over pairs. Off by default in the engine
(`MG_SET` `set=S`, `back=1`; `set` needs `mem=MEM:` in the harness spec).

| A against B | games | A's score |
|---|---|---|
| back two guessed from our preview (`bk=1`) against an even guess | 900 | 50.4% ± 3.0 |
| told B's plan at the preview (`cheat=0.9`, a ceiling) against plain | 600 | 57.8% ± 3.3 (game 1 of the set 62.5%) |
| set memory at the preview (`sm=1`) against plain | 1,500 | 49.6% ± 2.2 (games 1/2/3: 49.6 / 49.2 / 50.0) |
| set memory against a B that always takes its likeliest plan (`pfloor=1`) | 600 | 48.8% ± 3.9 |
| plain against the same B | 600 | 46.5% ± 4.0 |

- Our own preview finds B's back two given its leads 59% of the time (mean log chance -0.53 against -1.79 for an even guess), and it
  buys nothing: 1.9 of the 2 come in during a game anyway.
- A plain Metagross repeats its last plan in 45% of next games (leads 53%, four 64%); with `pfloor=1`, 63% (leads 71%, four 78%).
  In 24 fast Showdown games each (8 changes of game), Salamence v1.1 led as before 5 times of 8, Dragonite v1.8 2, Tyranitar v1.8 5.
- **Verdict: not shown.** Knowing the plan for certain is worth about 8 points, but an opponent that repeats half the time gives too
  weak a guess to change our best answer much. The memory is left in, off.
- Showdown: one pair of sets against a plain build and four pairs against each release engine, fast, clean (no trouble counted). The
  600-game Showdown mirror was not run (the session was closed first).
