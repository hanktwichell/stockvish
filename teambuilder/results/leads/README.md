# Lead tests

What a team should bring and lead, tested by playing every choice instead of asking a pilot. `leadtest.rs` is the tool: put it in the Engine's `src/bin/`, build it, and run `leadtest TEAM.txt LISTS.txt OUT.tsv rounds=3 player=... seed=1`. It writes one line per game: round, list, our pick (positions in the paste, leads first), result, our four and theirs.

The lists choose their own preview, without knowing our lead. Within a round, every pick of ours meets the same preview and the same dice.

## Mega Salamence / Kingambit / Arcanine-Hisui against Regidrago + Charizard (Dec 25)

**Why.** On the ladder this team is 254-135 against teams with neither Pokémon and 27-53 against teams with both (Dragonite v1.4 and v1.5, Salamence v1.0, Tyranitar v1.8).

**First pass** (`salamence-regidrago-charizard.tsv`): all 90 picks against the nine lists in `meta/tour-field` and `meta/ladder-field` that have both, 27 games per pick, fast setting. Salamence won 43% when it led and 51% from the back.

**Fresh games** (`salamence-regidrago-charizard-confirm.tsv`): four picks from the top of the first pass, our old game plan's two leads, and the engine's own choice, 360 games each at full strength. The errors allow for the nine lists showing only 90 different previews.

| Leads | Back | All nine lists | Seven without Indeedee-F | Two with Indeedee-F |
|---|---|---|---|---|
| Kingambit + Rillaboom | Salamence + Arcanine-Hisui | 65.3 ± 4.0 | 66.8 ± 4.9 | 60.0 ± 6.5 |
| Kingambit + Raichu | Salamence + Arcanine-Hisui | 63.6 ± 4.8 | 67.9 ± 5.5 | 48.8 ± 7.9 |
| *the engine's own choice* | | 61.4 ± 4.2 | 66.4 ± 4.6 | 43.8 ± 8.4 |
| Salamence + Rillaboom (old default) | Kingambit + Arcanine-Hisui | 55.8 ± 5.5 | 50.0 ± 6.7 | 76.2 ± 5.5 |
| Salamence + Annihilape | Kingambit + Rillaboom | 55.8 ± 5.3 | 55.7 ± 6.1 | 56.2 ± 9.1 |
| Salamence + Arcanine-Hisui (old plan for Psychic Terrain) | Kingambit + Rillaboom | 55.3 ± 6.4 | 52.1 ± 7.6 | 66.2 ± 9.6 |
| Annihilape + Rillaboom | Salamence + Kingambit | 46.4 ± 3.6 | 44.3 ± 4.0 | 53.8 ± 7.0 |

- **Without Indeedee-F, Kingambit + Rillaboom beats the old default by 16.8 ± 7.2 points.** Over all nine lists the lead is 9.4 ± 6.4, which could still be luck. We split off the Indeedee-F lists after seeing the games, so the larger figure is the less certain one.
- **With Indeedee-F, the old default does best** (76%). Psychic Terrain blocks Fake Out, Sucker Punch and Extreme Speed, so the priority leads lose their point.
- **It is not better than the engine's own choice** (+3.9 ± 5.7). This helps a person with the preview; it does not make the bots stronger.
- **The first pass overrated its winners:** Kingambit + Rillaboom won 85% there and 65% in fresh games.
- **The ladder is harsher than the simulator.** The engines' own choices win 61% here and about a third of the real games against such teams. Leads alone don't explain that weakness.

**Again with the pick's new spreads** (`salamence-regidrago-charizard-new-spreads.tsv`, late Dec 25): the same seven choices with `teams/salamence-kingambit-arcanine-spreads.txt`, new dice, 180 games each at full strength.

| Leads | Back | All nine lists | Seven without Indeedee-F | Two with Indeedee-F |
|---|---|---|---|---|
| **Kingambit + Rillaboom** | Salamence + Arcanine-Hisui | **74.4 ± 4.4** | 72.9 ± 5.2 | 80.0 ± 7.6 |
| Kingambit + Raichu | Salamence + Arcanine-Hisui | 65.0 ± 4.9 | 65.0 ± 5.7 | 65.0 ± 7.5 |
| Salamence + Annihilape | Kingambit + Rillaboom | 62.8 ± 5.9 | 62.1 ± 6.8 | 65.0 ± 10.8 |
| Salamence + Rillaboom (default) | Kingambit + Arcanine-Hisui | 61.7 ± 6.3 | 59.3 ± 7.9 | 70.0 ± 7.7 |
| Salamence + Arcanine-Hisui | Kingambit + Rillaboom | 61.1 ± 6.3 | 55.0 ± 6.9 | 82.5 ± 9.7 |
| *the engine's own choice* | | 56.7 ± 4.9 | 60.7 ± 5.4 | 42.5 ± 10.4 |
| Annihilape + Rillaboom | Salamence + Kingambit | 55.0 ± 3.4 | 53.6 ± 3.6 | 60.0 ± 7.5 |

- **Kingambit + Rillaboom stays the lead for this matchup.** It was first or level with the first in both tests, and here it beats the default by 12.8 ± 6.6 and the engine's own choice by 17.8 ± 6.1.
- **Against the two Indeedee-F lists the order changed**, with 40 games per row here and 80 before. Kingambit + Rillaboom (60%, now 80%), Salamence + Rillaboom (76%, now 70%) and Salamence + Arcanine-Hisui (66%, now 82%) can't be told apart.

## The tournament pick against tournament teams in general (Dec 26)

**First pass** (`salamence-general.tsv`): all 90 picks of `teams/salamence-kingambit-arcanine-spreads.txt` against the 50 lists of `meta/tour-field`, 8,959 fast games (stopped at a time limit, 41 short). Bringing Salamence, Annihilape, Kingambit and Rillaboom looked clearly best: 66.7%, 11.5 ± 2.5 more than the other fours, and 72 to 75% with its best two leads.

**Fresh games** (`salamence-general-confirm.tsv`): four openings and the engine's own choice against the 44 other lists of `meta/tour-field-2`, 264 games each at full strength.

| Leads | Back | Win rate |
|---|---|---|
| *the engine's own choice* | | **67.0 ± 3.1** |
| Raichu + Kingambit | Arcanine-Hisui + Rillaboom | 66.3 ± 3.1 |
| Salamence + Rillaboom | Arcanine-Hisui + Kingambit | 64.8 ± 3.1 |
| Salamence + Annihilape | Kingambit + Rillaboom | 62.9 ± 3.1 |
| Salamence + Rillaboom | Annihilape + Kingambit | 62.1 ± 3.1 |

- **The first pass's favorite four did not hold up.** Its two openings came last here, though no gap is larger than its error (4.9 ± 4.7 at most, compared list by list).
- **There is no best opening against everyone.** Choose for the opponent. The engine does, and it most often brings Raichu and Arcanine-Hisui, the two that the first pass wanted left home.
- A fixed opening is worth preparing only for a known matchup, like the one above.
