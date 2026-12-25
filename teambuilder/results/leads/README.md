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
