> Played December 26, 2026, as on the normal ladder: Pokémon Showdown's simulator, closed team sheets, neither side seeing the other's sets,
> spreads or picks. 2 s a move and 8 s at team preview for both. `run.sh` repeats it.
>
> How to read it:
>
> - **Salamence v1.4 is much stronger with closed sheets**: about 91 rating points. Drawing the 15 teams afresh, as if from a larger pool, gives Dragonite
>   anything from 31.6% to 42.2%, so it should hold for other teams too.
> - **It did 6.7 points better (± 2.8) than v1.2**, which won 56.1% of the same pairings against the same Dragonite (`../salamence17/`), and 4.8 points better
>   against Tyranitar v1.10 (`../salamence22/`). With other teams the gain is anything from +2.0 to +13.7. In its own test, against older engines, v1.4 was level with v1.3,
>   and v1.3 at most a little ahead of v1.2. The two versions also weigh their memories differently here (`mw=0.9/8@0.8` for v1.4, `mw=0.9/4` for v1.2), so the gain is that of the version
>   with its settings.
> - **Dragonite v1.9 plays here without the memory our ladder bots share**, as every memory starts empty, so this isn't what it does on the ladder.
> - Both sides remember the whole match. Dragonite won 37.8% of rounds 1 to 5 and 36.7% of rounds 6 to 10 (-1.1 points ± 3.6): neither memory clearly gains more over time.
> - With open sheets Salamence won 59.5% ± 2.1 (`../salamence19/`).
> - A team's share is good to about ±8 points, a single pairing's ten games to about ±30.
> - Every replay's HP matches the simulator (107,788 checks), and neither engine ever needed its fallback.
> - Watch any game at https://hanktwichell.github.io/stockvish/versus/salamence21/. `games.logs.jsonl.gz` has Showdown's own log of each.

