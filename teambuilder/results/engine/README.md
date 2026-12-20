# Engine cross-check data

`rr_search20_matrix.tsv` is copied from `engine/bench/teams_rr/` (branch claude/cool-planck-6y2thk, commit 522ca94).
It holds the Engine simulator's results for our teams against the 17 gauntlet lists, with its `search:20` player on both
sides, closed team sheets: wins/games per team and list. The `tyranitar-sand` row there is the Sand build replaced at
57e0f24 (Tyranitar / Excadrill / Gholdengo / Sneasler / Dragapult / Staraptor), saved as
`results/candidates/sand-final-teams/sand-current.txt`. `engine-S` is the Engine's ladder team.

`scripts/engine-xcheck.mjs` compares it with this simulator and with real tournament win rates.
