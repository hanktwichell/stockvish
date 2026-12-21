# Our teams against the ladder's 25 repeat opponents (Dec 21, 2026)

**Lists:** `meta/ladder-repeat/`, the 25 opponent teams seen most often in our ladder games (34–281 games each), rebuilt from what they revealed by `scripts/ladder-opponents.py`. Spreads are guessed (see its SOURCES.md).

**Player:** the Engine at full strength on both sides:
```
VGC_EVAL_WEIGHTS=data/candidates/vnet_v13.json VGC_HUMAN=data/candidates/human_policy_v13f.json \
  player=search:200:hp=0.9:max:p=480:te=5
```
This is the setting that reproduces Floette Goodstuff's real ladder record against the Indeedee-F player (`indeedee-summary.md`). It costs about 1.5 s a game, five times the usual search:20.

| # | Team | Win rate | ± | Games |
|---|---|---|---|---|
| 1 | Mega Salamence / Kingambit / Arcanine-H | 55.0 | 2.9 | 300 |
| 2 | Mega Delphox / Mega Floette (Vasquez) | 54.7 | 2.9 | 300 |
| 3 | Mega Floette + Mega Garchomp-Z (Dragapult) | 52.4 | 2.2 | 500 |
| 4 | Mega Tyranitar Sand | 52.3 | 2.9 | 300 |
| 5 | Mega Charizard-Y / Mega Aerodactyl (Quiroga) | 51.3 | 2.9 | 300 |
| 6 | Mega Garchomp-Z Offense | 51.0 | 2.9 | 300 |
| 7 | Mega Floette Goodstuff | 46.4 | 2.2 | 500 |
| 8 | Mega Froslass / Regieleki Aurora Veil | 45.7 | 2.9 | 300 |
| 9 | Mega Raichu-Y / Mega Staraptor (Pereira) | 44.0 | 2.9 | 300 |
| 10 | Charizard-Y / Kingambit Psychic Terrain | 44.0 | 2.9 | 300 |
| 11 | Mega Gardevoir Trick Room | 41.7 | 2.8 | 300 |
| 12 | Mega Raichu-Y / Mega Salamence | 40.0 | 2.8 | 300 |

The two Floette rows come from one run (seed 11, `ladder-repeat-floettes`), the rest from another (seed 12, `ladder-repeat-rest`). Same lists and player.

**What it says**
- The field is tight. These are strong opponents at our rating, played by a strong engine on both sides, and every team lands between 40 and 55. The top six are within 4 points, about the noise of two 300-game runs, so read them as one group.
- The two-Mega team beats Floette Goodstuff by 6 points here (52.4 vs 46.4, same run). That agrees with the ladder, where the v1.3 campaign has it at 293-257 (53%) to Floette Goodstuff's 612-588 (51%).
- Two real lists played as published (Vasquez, Quiroga) sit in the top group. Pereira's team, third on the 47 lists, drops to ninth here.
- Kingambit / Salamence is first here. The Engine session found that team 8-12 in the v1.2 ladder games, so 20 real games disagree with this run; neither is large.

**How well it predicts single matchups:** loosely. For Floette Goodstuff, the correlation between this run's per-opponent win rate and its real ladder record is 0.40 (22 opponents with 8+ ladder games). For the two-Mega team it is 0.21 (14 opponents). With 8–36 Engine games per opponent, both sides are mostly noise. Use the set to rank whole teams, not to call one matchup.
