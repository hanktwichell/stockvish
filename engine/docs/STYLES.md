# Best play style per team, per version (Dec 20, updated Dec 21)

The ladder deck plays every team with twelve styles: the Teams agent's six heuristic pilots (`pilots`) and the
engine v1.2's six styles (`src/search/style.rs`). Before them, v1.1 played two arms, A and B. This page asks which style
is best for each team in each version. Remake it with `tools/style_table.py` (ladder: `--version 1.1|1.2|pilots`;
simulator sweep: `--sim DIR`).

## Answer

| Team | v1.1 arm (ladder) | v1.2 style (simulator) | v1.2 style (ladder, 373 games) | Pilot (Teams sim) | Pilot (ladder, 401 games) | Use |
|---|---|---|---|---|---|---|
| Team S (Snow) | B (50-37 vs 43-38) | lookahead | aggressive | n/a | greedy | v1.2 aggressive |
| Team A | B | minimax (+4.9, n.s.) | aggressive | n/a | lookahead | v1.2 aggressive |
| Team A-Volcarona | B | lookahead | minimax | n/a | lookahead | v1.2 aggressive |
| Salamence/Kingambit/Arcanine | A | cautious | minimax | minimax | lookahead | v1.2 aggressive |
| Floette Goodstuff | A | aggressive | aggressive | minimax | lookahead | v1.2 aggressive |
| Raichu/Salamence | B | erratic | aggressive | lookahead | lookahead | v1.2 aggressive |
| Tyranitar Sand | B | lookahead | minimax | minimax | lookahead | v1.2 aggressive |
| Pereira Raichu/Staraptor | n/a | greedy | aggressive | lookahead | lookahead | v1.2 aggressive |
| Gardevoir TR | B | greedy | aggressive | lookahead | lookahead | v1.2 aggressive |
| Froslass Veil | B | cautious | minimax | minimax | lookahead | v1.2 aggressive |
| Team B | A | erratic | aggressive | n/a | erratic | v1.2 aggressive; the team is the weakest |

Update, Dec 22, 03:20 UTC: results by combo are now in [`LADDER.md`](LADDER.md), one table with the version on every
row (`tools/ladder_table.py`). A correction to the 15:00 update below: wins over expectation don't measure strength once
the account's rating has settled (they go to zero for any version). Compare performance ratings there.

Update, Dec 21, 21:50 UTC (4,169 games): the two-Mega team's aggressive finished 115-85 (+4.8 ±13.3) and cautious
115-85 (-3.0 ±13.1: the same record, from a lower rating); erratic is under way, 31-25. Pooled over both teams:
aggressive +8.3 ±19.0, greedy +2.6, erratic +2.0, minimax -1.8, lookahead -3.4, cautious -5.3. Still no style apart
from another.

Update, Dec 21, 19:40 UTC (3,908 games): the two-Mega team's minimax went 100-100 (-3.5 ±13.5) and aggressive
111-84 (+4.5 ±13.2). Aggressive is the best of the four on both teams so far, but pooled over both it is 220-175,
+7.9 ±18.9 wins over expectation: z about 0.8, as likely luck as not, and the offline test of styles against real
replies put it last (`ENGINE.md`). The other pooled styles: greedy +2.6, minimax -1.8, lookahead -3.4 (each ±19).
No style is better than another yet, so none goes into a new version. With more games the two-Mega team's performance
rating has come down from about 1,635 to about 1,590 (427-368 against an average of 1,565), against Floette
Goodstuff's 1,568: the gap between the teams is now about 20 points, inside the noise.

Update, Dec 21, 17:40 UTC (3,591 games): the two-Mega team (Mega Floette + Mega Garchomp-Z, Dragapult) on v1.3,
by wins over expectation: greedy 113-87 (+1.6 ±13.3, the account's high of 1,844), lookahead 103-97 (-1.4 ±13.3),
minimax 42-36 so far (-0.3 ±8.3). Again every style is at its expectation. As a team, against the account's
opponents of the time: Floette Goodstuff 612-588 against an average of 1,561 (a performance rating about 1,570), the
two-Mega team 258-220 against 1,606 (about 1,635). The account's rating drifts between the two, so that gap is
suggestive, not proven; it agrees with the matchup work on the Indeedee-F opponent (`ENGINE.md`), where the
two-Mega team wins about 70% to Floette's 40%.

Update, Dec 21, 15:00 UTC (3,188 games; v1.3's Floette slate complete): **measure a combo by its wins over the Elo
expectation, not by its rating.** Every combo plays on the one account, so the rating a combo settles at is partly the
rating the combo before it left (Floette's six went 1,501, 1,522, 1,569, 1,644, 1,597, 1,583 in the order they
played). Wins over expectation (the sum over games of win minus 1/(1+10^((theirs-ours)/400)), with ±2 standard
deviations) take the opponent's rating into account game by game:

| Version | Team | Style | Games | Wins | Expected | Over | ±2 sd |
|---|---|---|---|---|---|---|---|
| 1.2 | Team S | lookahead | 214 | 120 | 109.1 | +10.9 | 14.0 |
| 1.2 | Team S | greedy | 250 | 130 | 124.1 | +5.9 | 15.0 |
| 1.2 | Gengar Perish | greedy | 249 | 123 | 127.2 | -4.2 | 15.2 |
| 1.3 | Floette | greedy | 200 | 102 | 101.0 | +1.0 | 13.5 |
| 1.3 | Floette | lookahead | 200 | 97 | 99.0 | -2.0 | 13.4 |
| 1.3 | Floette | minimax | 200 | 104 | 102.4 | +1.6 | 13.4 |
| 1.3 | Floette | aggressive | 200 | 109 | 105.5 | +3.5 | 13.5 |
| 1.3 | Floette | cautious | 200 | 98 | 100.3 | -2.3 | 13.6 |
| 1.3 | Floette | erratic | 200 | 102 | 100.9 | +1.1 | 13.5 |
| 1.3 | Floette + Garchomp-Z | greedy | 75 | 44 | 40.7 | +3.3 | 8.2 |

Every combo is inside its interval. On Floette the six styles span 5.8 wins in 200, under half of one interval: on
this team, the styles play at the same strength, and the account's level (about 1,600 to 1,700) is the engine's
and the team's, not a style's. Separating two styles by 2 points of win rate would need about 2,500 games each.

Update, Dec 21, 14:40 UTC (v1.3's Floette slate done but erratic): aggressive 109-91, minimax 104-96, greedy
102-98, lookahead 97-103, cautious 95-96 at 191. The spread is about one standard deviation of a 200-game record
(±7 wins), so the order isn't yet a finding. The offline test (`offeval st=`, 2,000 of our positions judged against
the real replies) doesn't reproduce it either: aggressive came out last there, -0.0042 [-0.0096, +0.0012] against
greedy, with every style inside the noise (`ENGINE.md`, "Play styles can't be told apart offline"). Until a team's
styles separate by more than that, pick by the rating each settles at, and don't spend ladder games tuning a style.

Update, Dec 21, 09:30 UTC (2,271 games on the ladder; v1.2's 964 and v1.3's first 358): the campaign's long combos
read, as plain win rates at the ratings they reached: v1.2 Team S greedy 130-120 (52%, around 1,600), Team S
lookahead 120-94 (56%, around 1,540), Taoka's Gengar greedy 123-126 (49%, around 1,460: dropped at 126 losses);
v1.3 Floette greedy 102-98 (51%, around 1,510), Floette lookahead 82-76 (52%, around 1,570). Each is within its
interval (about ±6 points) of the Elo expectation at its rating: once an account settles, wins and losses even out
by design, and **the comparison between versions is the rating where each combo settles**, not its win rate. The
fit's high figures for the styles with few games (aggressive and minimax, 70%) come mostly from early games while the
rating was still climbing, where the rating before the game is below the account's level: they overstate those
styles. v1.3 has played only Floette so far, which v1.2 played 14 times, so the two versions can't yet be compared
on one team; the campaign's slate will give pairs.

Update, Dec 21 later (1,273 games of v1.2 and pilots, 1,655 on the ladder in all; most new games are the combo
campaign's Team S with v1.2 greedy, 130-120, and lookahead, 113-92): against an equal-rated opponent, v1.2
aggressive 70%, minimax 70%, lookahead 65%, greedy 62%, cautious 61%, erratic 53%; pilots lookahead 42%, greedy
40%, erratic 39%, minimax 36%, aggressive 34%, cautious 30%. The order hasn't moved. Every team's best is still open:
Team S, at 711 games, puts aggressive first at P(best) 59% (5-0 so far), minimax second at 30% (3-3). Greedy and
lookahead, the two styles with hundreds of Team S games, read 53% and 56% there. The campaign's 250 games per combo
will settle Team S's aggressive and minimax cells, which now have five and six games.

Update, Dec 21 (774 games of v1.2 and pilots; `--version pilots+1.2`): against an equal-rated opponent, v1.2
aggressive 70%, minimax 70%, lookahead 66%, greedy 64%, cautious 61%, erratic 53%; pilots lookahead 42%, erratic
39%, greedy 38%, minimax 36%, aggressive 34%, cautious 30%. Every team's best is still open (P(best) 28-52%;
Team S, with 212 games, 52% for aggressive). The fit is close to additive, so a team's ladder "best" mostly repeats
the overall order. **Aggressive** is the robust choice: level first on the ladder, and within 0.6 points of the
best in the simulator. Minimax ties it on the ladder but is the simulator's worst by about 4 points, so the
earlier advice to drop it doesn't hold against people. The bullets below are the Dec 20 reading (89 v1.2 games),
kept for the record.

What the numbers say, plainly:

- **The engine's style barely matters; the team and the version do.** In the simulator (11 teams × 6 styles × 240
  games against `search:40:hp=0.9:max`), the best style beats the runner-up by 0.2 to 1.3 points on ten teams, and
  none of these gaps is significant when the games are paired by opponent. The spread between teams is 64% to 82%. Averaged over
  the teams: greedy 71.2, erratic 71.1, lookahead 71.0, cautious 70.7, aggressive 70.6, **minimax 67.1**.
- **Minimax is the one style to drop for the engine.** It is the worst or close to it on nine of eleven teams in the
  simulator (−13 on Sand, −8 on Pereira, −9 on Gardevoir). It ignores the human model (hp = 0). Against people that
  costs more than it saves. On the ladder so far it is level with the best (62%, 12 games): too few games to clear it.
- **v1.2 on the ladder**, a logistic fit for rating (win chance against an equal-rated opponent): aggressive 62%,
  lookahead 62%, minimax 62%, greedy 60%, cautious 54%, erratic 50%. Each team × style cell holds 1 to 3 games,
  so the per-team "best" in the ladder column is noise. Read only the overall line.
- **The heuristic pilots disagree between simulator and ladder.** In the Teams agent's simulator
  (`teambuilder/results/pilot-by-team.md`, 612 games a cell), minimax or lookahead wins on every team by 10 to 25
  points. On the ladder, the overall order is greedy 46%, erratic 45%, lookahead 45%, aggressive 44%, cautious 40%,
  minimax 40%. Their simulator's opponents are pilots too; people punish the pilots' minimax. **Lookahead** is the only pilot
  near the top in both.
- **Version beats style by a wide margin.** Against equal-rated people: v1.2 50-62% by style, v1.1 48-51%, pilots
  40-46%. The worst engine style beats the best pilot.
- **v1.1:** arm B (C's weights at 2,000 ms) is ahead of A on 8 of 11 teams, 51% to 48% overall. That is v1.2's base.

## What would settle the per-team question

A 5-point gap at one team needs about 300 games per style on the ladder (±5.6 at 95%). With twelve styles over
eleven teams that is about 40,000 games. The simulator can settle it but does not transfer to people (see the pilots).
If the goal is rating rather than measurement, play v1.2 aggressive on every team (Dec 21: first on the ladder's
overall line and level with the best in the simulator), and drop erratic and cautious, which are last on the ladder.

## How it was measured

- Simulator: `teameval` with `player=search:40[:style]` (minimax with `hp=0`), `opp=search:40:hp=0.9:max`,
  `games=240`, seed 77, the md candidate weights (`VGC_EVAL_WEIGHTS=data/candidates/vnet_md_weather.json`,
  `VGC_HUMAN=data/candidates/human_policy_md.json`), the gauntlet of ladder teams. Cells ±6.2 points; the paired
  test compares best and runner-up opponent by opponent.
- Ladder: `ladder/games/*.json` on `main`, fit by MAP logistic regression with the rating gap as an offset
  (team, style and team × style terms, priors 0.5 / 0.5 / 0.3).
