# The forge: automated team improvement in the Engine

`scripts/forge.mjs` (driver) and `src/forge.mjs` (everything that does not need the Engine) take a seed team or an archetype and a game budget. They return the best team they can confirm, a log of every candidate and game, and the team's fit and held-out results. They automate the manual process in `results/engine/chompz-summary.md` (screen, confirm, single swaps, held-out check), with fixes for what went wrong there.

The Engine's `teameval` is the only rating used. The JS simulator in `src/` is never used for fitness.

**For tournaments, don't choose teams with this.** Tested on 2,531 real matches between people, the simulator's view of which team is strong adds nothing to what those matches say ([PEOPLE.md](PEOPLE.md)). Use the forge for the ladder, and `scripts/match-search.py` for tournaments.

## Version 3 (Dec 23)

The defaults changed after the simulator was compared with the ladder ([below](#does-the-simulator-predict-the-ladder-dec-22)):

- **The screening player expects people:** `search:20:hp=0.9:max:p=48:te=5` instead of `search:20`. It knows real matchups almost as well as full strength (0.30 against 0.37), and `search:20` does not (0.03). It takes about twice as long. Any player with `hp=` now gets the v13 value net and human model.
- **Each opponent as often as we really meet it.** The fit lists are the 50 most-met ladder teams (`meta/ladder-field`), and `--weights` splits every batch's games by their share. Lists get their expected number of game pairs rounded down or up, by a draw from the seed, so the plain win rate estimates the weighted one without bias. A batch with any list that has no weight draws lists at random, as before.
- **A change must also work at tournaments.** Almost all our ladder opponents are bots (below), so the ladder field alone would tune teams to beat bots. The guard, which the strong player plays before anything is adopted and which counts as much as the fit lists, is now `meta/tour-field`: 50 real top-8 lists weighted by what 18 Reg M-D events since Dec 14 played (70% of 1,971 teams), made by `scripts/tour-field.mjs`. The held-out lists are the tournament sets `holdout-dec` and `holdout-official`.
- **A stopped batch goes on where it was**, list by list, when lists have weights.
- A strong game counts as 2.5 fast ones in the budget (`--strong-cost`).

To resume or repeat a version 2 run, pass its settings: `--player search:20 --weights 0 --fit gauntlet,holdout,holdout-official,holdout-extra,ladder-fit --guard ladder-fit --holdout holdout-dec,ladder-hold --holdout-strong ladder-hold,holdout-dec,ladder-gardevoir`.

## Version 2 (Dec 21)

The proof run below used version 1 (commit `ca3a734e`). It showed where the search was weak, and version 2 changes the defaults:

- **Ladder opponents count.** The fit lists now include `meta/ladder-fit`: 26 of the 51 opponents our accounts met at least 20 times, rebuilt from the ladder logs. The other 25 are in `meta/ladder-hold` and are only reported. Opponents that share 5 or more species are kept on the same side (`scripts/ladder-opponents.py --split`).
- **The strong player has a vote.** The finalists also play 200 strong-setting games each on `ladder-fit` before anything is adopted. The mean of the fast and the strong paired difference has to clear 1.5 sd (it was 1 sd of the fast one alone). The fast player misses some matchups completely, such as the ladder's Indeedee-F team. A strong game counts as four in the budget.
- **Members from real lists.** Each real list that shares 3 or more species with the team offers its other members with their own sets. This is where Dragapult comes from; usage teammates alone never offered it.
- **Softer cuts.** Rungs are 72, 144 and 216 games. A candidate within half an sd of the cut stays in, up to half the field.
- **Fewer candidates instead of fewer games.** If the budget can't cover every rung, the least likely changes of each kind are dropped before the race.
- **Bug fixed: what gets raced again.** Version 1 did the opposite of what this page said. In round 2 it raced the changes that had been cut early again, and dropped the ones that had nearly made it. Now a change cut on the first rung stays out, and near misses get another try on the new team.

For version 1's settings, use the script at that commit. The step-by-step below describes version 1 where the two differ.

## How it works

Each round starts from the current team (the incumbent) and has four steps.

1. **Candidates from real data.** These are single changes to the incumbent (`neighborhood`). On the seed team they came to 63.
   - **Moves.** Each member gets its 4 most used moves that it can learn, from `engine/data/usage.json`, using its Mega forme's entry when it holds its stone. Physical attacks are left out for special sets and special attacks for physical sets. A new move replaces a move of its own type (Draco Meteor → Dragon Pulse), and also the set's least used move.
   - **Items.** The 3 most used items that the rest of the team does not already hold (Item Clause). A Mega keeps its stone. Choice items are only offered to sets with no status moves.
   - **Abilities and spreads.** Abilities with at least 10% usage. The 2 most used spreads that fit the set's attack style. Also `spreadopt`'s best proposal, if it keeps the attacking stat and wins at least 3 more points of its 1v1 races. **Focus Sash (since Dec 24):** usage counts spreads per species, not per item, so an attacker with a Sash used to be able to get a half-bulky spread meant for another item. Basculegion's 15 HP / 32 Atk / 3 Def / 2 SpD / 14 Spe is one: 112 Speed is 168 with a Choice Scarf, 1 more than max-Speed Charizard, Salamence and Staraptor. Such a member now gets the most used spread that suits a Sash, and so do sets built from tournament lists (`sashMisfit`). No Speed at all is left alone, because that is a choice for Trick Room.
   - **Members.** The 8 species the team's members are most often played with (usage teammates). Each one is tried in two slots: in place of the member it shares the most types with, and in place of the member the rest of the team is least often played with.
   - **Member sets.** A new member's set is the most typical real set in the pool. The pool is the 47 fit lists, `meta/sets-extra.txt`, our `teams/`, and Las Vegas (Dec 6). Nothing comes from `holdout-dec` or ladder lists. If that set's item clashes with the team, the item is swapped for the next most used free one. A species with no real set gets one built from usage data.
   - **Legality.** Every candidate passes `validateTeam` (Reg M-D, Species and Item Clause, 32/66 stat points), with at most two Mega Stones on the team.
2. **Race the singles (successive halving).** In each rung, every surviving candidate and the incumbent play the same number of games on one new seed, against the fit lists only (version 1: the 47).
   - `teameval` seeds each game by game number only. So every team in a batch meets the same opponent in game g, with the same battle seed.
   - A candidate's score is its paired difference to the incumbent, summed over all its rungs and taken list by list. Within one list the games are paired, so the luck of which opponents were drawn cancels.
   - The best third goes on to the next rung. The defaults are 47, 94 and 188 games.
3. **Combinations.** These are for interactions (lesson 4).
   - The forge takes the top 6 singles. It makes every compatible pair, and every compatible triple of the top 5. Two changes are incompatible if they touch the same move, item, spread or ability of one member, or if either replaces a member.
   - The combinations and the top 3 singles race again on new seeds: 94 games, then 235.
4. **Confirm on a new seed** (lesson 1). The top 3 finalists and the incumbent play 705 games each on a seed no step has used.
   - The best finalist is adopted only if it beats the incumbent there by at least one standard error of the paired difference.
   - Adoption uses only the confirm games. Selection games are never reused.
   - If nothing passes, the search stops.

**Next round.** The next round starts from the new incumbent. Changes that were cut in the first two rungs of an earlier round are not raced again.

**Budget.** The confirm cost is reserved first. The singles race gets 55% of the rest, and the combinations get what remains. A rung that would go over budget plays fewer candidates.

**Finals** (lessons 2 and 3). Every team in the chain of adopted teams, the seed, and any `--compare` teams play the same fresh seeds:
- the 47 fit lists at search:20 (940 games);
- the 47 fit lists at the strong setting (235 games). An earlier team in the chain replaces the last one only if it beats it here by one sd;
- held-out lists, never used to choose between teams (since Dec 22 they can veto a result, see the second run below): `holdout-dec` and `ladder-repeat` at search:20 (380 games each), and the ladder Indeedee-F rebuild (`ladder-indeedee-rep`) at the strong setting (120 games).

**Resume.** The run is deterministic given its Engine results. Every batch's matrix is written to `cache/` under its batch number, the teams, games, player and seed. A rerun of the same command replays every finished batch from disk in seconds and carries on from the first missing one. The floette run was killed and resumed twice this way.

## How to run

From `teambuilder/`:

```
ENGINE_BIN=/path/to/teameval ENGINE_DIR=/path/to/engine \
  node scripts/forge.mjs --seed teams/floette-goodstuff.txt --name floette --budget 22000 --threads 4 \
  --holdout holdout-dec,/abs/path/meta/ladder-repeat --compare teams/garchomp-z-floette.txt
```

**Seed team.** Use `--archetype "Floette-Mega, Incineroar, Rillaboom, ..."` in place of `--seed` to start from six species. Each species gets its most typical pool set.

**Options:**
- `--budget`: search games. Finals are extra: about 6,200 games for three teams.
- `--rounds`: the most rounds to run.
- `--rungs 47,94,188` and `--combo-rungs 94,235`: games per rung.
- `--keep 0.333`: the share of candidates kept after each rung.
- `--confirm-games 705` and `--min-z 1`: the confirm size and the bar for adoption.
- `--final-games 940`, `--final-strong 235`, `--holdout-games 380` and `--holdout-strong-games 120`: the finals.
- `--fit`, `--holdout` and `--holdout-strong`: list sets. Each is a folder under `meta/` or a path.
- `--weights FILE`: each list's share of the games; `0` turns it off.
- `--player` (default `search:20:hp=0.9:max:p=48:te=5`) and `--strong`: the two players. The strong player and any player with `hp=` also get the v13 value net and human model through `VGC_EVAL_WEIGHTS` / `VGC_HUMAN`.
- `--pool`: where real sets come from.
- `--spreadopt 0`: turns off spreadopt's spread proposals.
- `--lock "Pelipper,Charizard"`: these members are never swapped out and keep their ability. Their moves, items and spreads can still change. For a team that has to stay what it is, such as a weather team.
- `--records 1`: weigh member swaps by real tournament records (`results/records/ratings.json`, made by `scripts/record-rating.py`). A swap's prior grows by exp(5 × the gain in rating). It only decides which swaps are tried first; games still decide what is kept. Off by default.
- `--lists 1`: use whole sets from the 1,322 published Reg M-D tournament lists the app counted (`app/src/data/lists/`). Off by default. It does two things:
  - A new member gets the most used real set whose item is free. Without it, the most typical set of the small pool can be an odd one: Rillaboom came with Miracle Seed, while 690 of 800 real Rillaboom run one of two Assault Vest sets.
  - Each member also gets up to three whole-set changes (kind `set`), which replace moves, item and ability together. Single changes can only reach such a set one step at a time.
  - The lists don't publish stat points. A changed member keeps its own spread; a new one gets the most used spread that fits.
  - The counts include some of the `holdout-dec` events, so popular sets there are not fully unseen.

**Output** goes to `results/forge/<name>/`:
- `progress.log`;
- `log.tsv`: one row per team per batch, with stage, round, seed, player, lists, wins, games, win rate, ± and the paired difference to the incumbent with its ±;
- `state.json`: rounds, confirms, the chain of adopted teams, finals, games used;
- `teams/`: every candidate's paste;
- `cache/`: the Engine matrices;
- `report.md` and `best.txt`.

**Speed.** On 4 cores, search:20 runs at about 0.37 s a game and the strong setting at about 1.5 s. Other heavy jobs must stay off the machine while it runs. Both players are time-based, so a busy CPU quietly plays weaker games.

## The proof run: from Floette Goodstuff

Run: `results/forge/floette/`, 22,000-game budget, search:20, threads 4.

**Round 1** (13,254 games, 1.6 hours)
- 63 singles. Mega Garchomp-Z → Life Orb Kingambit led every rung: +8.5, then +11.3 and +7.9 cumulative.
- In the combinations, Kingambit plus a faster Sneasler spread led at +10.3 after 329 games.
- **Confirm** (705 games, seed 500006): Kingambit alone 72.5 against the incumbent's 66.1, **+6.4 ± 1.7**. Adopted. The Sneasler combination confirmed at only +2.4 ± 1.7: a winner's curse of 8 points, caught.

**Round 2** (8,366 games)
- 59 singles on the Kingambit team, with the budget tight.
- The best combination raced at +10.6 after 94 games and confirmed at **+0.6 ± 1.8**. That is below the bar, so the search stopped.

**Finals.** Fresh seeds: every team below played the same games in each column. ± is one sd. "Forge − X" is the paired difference.

| Team | 47 lists, search:20 (940) | 47 lists, strong (235) | holdout-dec (380) | ladder-repeat, search:20 (380) | ladder Indeedee-F, strong (120) | ladder Gardevoir, strong (150) |
|---|---|---|---|---|---|---|
| Floette Goodstuff (seed) | 62.1 ± 1.6 | 49.8 ± 3.3 | 65.8 ± 2.4 | 58.9 ± 2.5 | 36.7 ± 4.4 | 48.7 ± 4.1 |
| **forge: Kingambit for Garchomp-Z** (`teams/forge-floette-kingambit.txt`) | **69.9 ± 1.5** | **58.7 ± 3.2** | **70.3 ± 2.3** | 60.8 ± 2.5 | 38.3 ± 4.4 | **62.7 ± 3.9** |
| Manual result: `garchomp-z-floette` | 68.7 ± 1.5 | 54.9 ± 3.2 | 68.7 ± 2.4 | **65.0 ± 2.4** | **67.5 ± 4.3** | 6.0 ± 1.9 |
| Forge − manual (paired) | +1.2 ± 2.0 | +3.8 ± 4.3 | +1.6 ± 3.0 | −4.2 ± 3.2 | −29.2 ± 6.2 | +56.7 ± 4.4 |
| Forge − seed (paired) | +7.8 ± 2.0 | +8.9 ± 4.3 | +4.5 ± 3.0 | +1.8 ± 3.1 | +1.7 ± 6.3 | +14.0 ± 5.7 |

**Breakdown on the 47 lists, search:20:**

| Team | gauntlet | holdout | holdout-official | holdout-extra |
|---|---|---|---|---|
| forge | 81.5 | 68.8 | 55.3 | 65.0 |
| garchomp-z-floette | 72.5 | 59.1 | 67.9 | 70.0 |
| seed | 69.7 | 53.2 | 56.8 | 60.8 |

The ladder Gardevoir column is a separate `engine-rate.mjs` run after the finals (`results/forge/floette/ladder-gardevoir-strong.*`): one list, `meta/ladder-gardevoir` from the main checkout, seed 9101. It is reported only and was never used for selection.

**Did the confirmed gain hold up?**

| Measure | Forge − seed |
|---|---|
| Confirm (705 games) | +6.4 ± 1.7 |
| Finals, 47 lists, search:20 (fresh seed) | +7.8 ± 2.0 |
| Finals, 47 lists, strong | +8.9 ± 4.3 |
| Finals, holdout-dec | +4.5 ± 3.0 |

All of the confirmed gain held on the 47 lists at both strengths, and most of it held on holdout-dec. The one adoption was the only change that passed its confirm.

**Cost compared with the manual search:**

| | Manual two-Mega search (`chompz-summary.md`) | Forge |
|---|---|---|
| Games to the final team | 35,626 on the 47 lists, plus 6,650 held-out (42,276 in total, 3.6 h) | 13,254 (round 1, 1.6 h); 21,620 with the round that found nothing more (2.4 h) |
| Hand work | five rounds chosen by hand | none |
| Starting point | 52 starting teams, including the Dragon Pulse line from the earlier single-Mega search | Floette Goodstuff only |

## Independent re-test (Dec 22)

Run after the merge, on seeds the search never used (`results/engine/forge-check-*`; the ladder row for the other two teams is `ladder-repeat-floettes`, same seed and games).

| | forge (Kingambit) | `garchomp-z-floette` | Floette Goodstuff |
|---|---|---|---|
| 47 lists, search:20, seed 7301 (940) | 67.8 ± 1.5 | 69.6 ± 1.5 | 65.1 ± 1.6 |
| Finals above, search:20 (940) | 69.9 ± 1.5 | 68.7 ± 1.5 | 62.1 ± 1.6 |
| Both together (1880) | 68.9 ± 1.1 | 69.2 ± 1.1 | 63.6 ± 1.1 |
| `ladder-repeat`, strong, seed 11 (500) | 52.2 ± 2.2 | 52.4 ± 2.2 | 46.4 ± 2.2 |

The gain over the seed is about 5 points on both kinds of list, not the 8 of the first finals. The forge's team and the two-Mega team are level everywhere except in single matchups.

## Verdict

**On the 47 fit lists, the forge did as well or better with about a third of the games.**
- At search:20, on the same fresh games, the forge's team is level with the manual result: 69.9 against 68.7, a difference of +1.2 ± 2.0.
- Against the manual result's pooled 71.5 (2,350 games over three seeds), it is within the run-to-run swing. On these seeds, `garchomp-z-floette` itself scored 68.7.
- At the strong setting the forge's team is ahead: +3.8 ± 4.3.
- On holdout-dec it is level or slightly ahead: +1.6 ± 3.0.

**Against the ladder's repeat opponents the results go both ways.**
- On `ladder-repeat` (search:20) it is 4 points behind: −4.2 ± 3.2.
- Against the Indeedee-F rebuild at the strong setting it is far behind: 38% against 68%. That matchup was barely moved from the seed (36.7%). The manual team's Dragon Pulse and Dragapult are what fix it in the simulator (`indeedee-summary.md`).
- The 68% for `garchomp-z-floette` against the Indeedee-F rebuild is a simulator-only result. The ladder does not back it: that exact six is 1-5 against it on the ladder.
- Against the ladder's Mega Gardevoir + Talonflame six at the strong setting, it is far ahead: 62.7% against 6.0%, with the seed at 48.7%. Here the simulator reproduces a known ladder weakness: `garchomp-z-floette` is 1-14 on the ladder when that opponent leads Gardevoir + Talonflame, because Tailwind lets Mega Gardevoir's Hyper Voice OHKO both Dragapult and Mega Garchomp-Z. The forge's team has neither of them.

**So neither team dominates the other.** On the fit and holdout-dec lists they are level, with the forge's team slightly ahead. Against the ladder's repeat opponents they trade two big matchups. The forge's team is saved as a new alternative, `teams/forge-floette-kingambit.txt`, and no existing team file was changed. It is a one-Mega team: Life Orb Kingambit replaces Mega Garchomp-Z.

## What did not work, and what to change

- **Screens at 47 games are almost pure noise.**
  - In round 1's first rung, the spread of the 63 paired differences (sd 8.1 points) was no wider than their noise (about 9).
  - Dragon Pulse, which the manual search found, made the cut at rung 1. After rung 2 it ranked 8th of 21 (+6.4 cumulative) and missed the top 7 by under a point.
  - Chople Berry screened at −8.5 and was cut at once.
  - Successive halving with a hard one-third cut can lose real +3 to +5 changes. A confidence-based cut would help: keep everyone within one sd of the cut line. So would rung 1 at 94 games.
- **Pairing helps less than hoped.**
  - The paired sd of a difference at 940 games was 2.0, against about 2.1 unpaired. The shared opponent and battle seed remove the luck of the opponent draw, but games soon diverge.
  - `teameval` reports only per-list totals, so a per-game paired test is not possible.
- **Round 2 got too little budget.** Its singles race was cut to 3 candidates at rung 2, so round 2 was mostly a 47-game screen. A better rule: before a round starts, drop candidates by prior (usage share) until the full rung schedule fits.
- **The ladder matchups are not in the fitness.** On the 47 lists Kingambit is clearly better than Mega Garchomp-Z. Against the ladder's Indeedee-F team it is clearly worse, and the 47 lists cannot see that. If ladder results matter, a ladder-weighted fit set (with `ladder-repeat` and its own held-out split) should be part of the fitness, at the strong setting.
- **The member candidates are generic.** Usage teammates put Heatran, Kingambit, Raichu and Whimsicott at the top for almost any core. Dragapult, the manual search's best member, was never offered. A candidate source from real lists that share 3 or more members with the team would be more specific.
- **An overlapping job spoiled one finals run.** The first finals run of the two ladder columns overlapped the ladder Gardevoir run, two Engine jobs on 4 cores. Those results were thrown away and both columns replayed on an idle machine; the numbers above are the clean ones. Don't run two Engine jobs at once.

## Second run: from the ladder's Staraptor / Sylveon team (Dec 22)

Run: `results/forge/staraptor-sylveon/`, the v2 tool, 36,768 search games. Seed: the rebuilt ladder team `meta/ladder-hold/r26` (Staraptor / Sylveon / Kingambit / Basculegion / Primarina / Dragalge). The fit is the 47 lists and the 26 lists of `ladder-fit`.

Round 1 adopted two changes together: White Herb Sneasler for Dragalge and Black Glasses for Chople Berry on Kingambit (+6.6 ± 2.6 in the confirm). Round 2 confirmed nothing, so the search stopped.

| Finals (fresh seeds) | Seed (Dragalge) | Search result (Sneasler) | `r35` (Chandelure) | `garchomp-z-floette` |
|---|---|---|---|---|
| Fit, search:20, ±1.5 | 66.7 | 69.6 | 71.5 | 71.5 |
| Fit, strong, ±3.6 | 48.9 | 58.5 | 53.2 | 51.6 |
| holdout-dec, search:20, ±2.4 | 64.7 | 65.3 | 66.1 | 72.4 |
| ladder-hold, search:20, ±2.4 | 72.4 | 73.4 | 73.2 | 55.3 |
| ladder-hold, strong, ±3.2 | 62.1 | 52.9 | 60.4 | 51.2 |
| ladder Gardevoir, strong, ±3 | 68.3 | 73.3 | 55.4 | 12.1 |

**Not adopted as a team.** On the lists the search used, the changes help (+2.9 fast, +9.6 strong). On lists it never saw they add about 1 point with the fast player and lose 9.2 ± 4.4 on ladder-hold with the strong one. That is what fitting to the test lists looks like, so the tool's "best" is not our pick. `ladder-hold` includes the seed and `r35` themselves (2 of 25 lists).

**What it does show:** the core is strong against the teams we keep meeting on the ladder, with any of the three sixth members.

**Now a rule in the tool.** A search result is only named "best" if the held-out lists agree with it. It fails if any held-out set of three or more lists has it worse than the seed by more than 1.5 standard errors, or if those sets have it worse on average. Then an earlier team in the chain is tried, and finally the seed. Replayed on this run, the rule rejects the Sneasler team (mean −2.5 ± 2.0) and keeps the seed. The cost is that the held-out lists now make one yes/no choice, so a winner's held-out numbers are slightly flattering. `holdout-dec` is now also played at the strong setting in the finals.

## Choosing the next seed (Dec 22)

Five teams played 360 games each at the strong setting against `ladder-hold` and `holdout-dec` (`results/engine/next-seed-strong.md`, table in [TEAMS.md](TEAMS.md)). `r35` (Chandelure) came first at 60.0 and `r26` (Dragalge) second at 58.3, which is a tie at ±2.6. The third run starts from `r35`, with `--records 1` and 300 strong games per team in each confirm.

These games were on the held-out lists, so `r35`'s own held-out rating is a little flattering in that run. Differences between its variants are not affected.

## Third run: from the Chandelure version (Dec 22)

Run: `results/forge/staraptor-chandelure/`, 25,104 search games. **Nothing was adopted.** The seed is still the best version of this team.

| Round 1 confirm (fresh seeds) | Fast, 720 games on the 73 fit lists | Strong, 300 games on ladder-fit | Mean change |
|---|---|---|---|
| Seed | 77.5 | 49.0 | |
| Haze for Calm Mind on Primarina | 74.9 | 48.7 | −1.5 ± 2.1 |
| The same, Colbur Berry Chandelure and a new Primarina spread | 73.3 | 50.0 | −1.6 ± 2.1 |
| Swords Dance for Protect on Kingambit | 73.9 | 44.0 | −4.3 ± 2.2 |

- **Screen leads vanished.** The best four of 64 changes led by 12 to 15 points after 72 games. After 432 games the best of any change was +1.6.
- **Staraptor is the team.** Replacing it lost 10 to 36 points in the first rung, except for one Mega Dragonite swap that did not last.
- **Finals.** After the one-round search only the fast fit final was played (940 games: seed 70.9, `r26` 68.3, `garchomp-z-floette` 69.8, ±1.5). The strong and held-out finals were skipped, because there was no new team to judge.

**What this says about the method.** Two runs from good teams have found no single change or small combination that survives fresh games. Where the seed starts matters more than the polishing. The next step is a wider choice of seeds: the real top-8 teams of ten Reg M-D events, ordered by tournament records and tested in games.

## Real top-cut teams as seeds (Dec 22)

`scripts/top-cuts.mjs` takes the 77 published top-cut teams of ten Reg M-D events (Dec 4 to 19) and writes the 50 with the best record ratings to `meta/top-cuts/` (75 were legal and distinct). Each file names the event and place. Tournament lists give no stat points, so those are filled in from usage. Many of these teams share six species with a list we already test against.

**Fast screen** (`results/engine/top-cuts-screen.md`): 146 games each on the 73 fit lists, `search:20`, seed 9201, ±4. Below, the opponent list with the same six species is left out for each team.

| Team | Finish | Win rate |
|---|---|---|
| `t16` Froslass / Staraptor / Heatran / Rillaboom / Basculegion / Kingambit | 1st, MetaVGC Arena 6 | 71.5 |
| `t18` Raichu / Salamence / Rillaboom / Heatran / Sneasler / Basculegion | 1st, Donuts GCQ 1 | 68.1 |
| `t11` Floette / Garchomp / Incineroar / Rillaboom / Sneasler / Basculegion | 6th, Chadweezy 46 | 68.1 |
| `r35` Chandelure (reference) | | 67.1 |
| `t43` Staraptor / Raichu / Heatran / Rillaboom / Farigiraf / Sylveon | 7th, Donuts GCQ 1 | 67.1 |
| `t09` Salamence / Basculegion / Heatran / Sneasler / Kingambit / Rillaboom | 3rd, MetaVGC Arena 7 | 66.7 |
| `garchomp-z-floette` (reference) | | 64.4 |
| `t01` Raichu / Salamence / Kingambit / Rillaboom / Sneasler / Basculegion (best record rating) | 1st, Chadweezy 46 | 58.9 |

- **Tournament records and the simulator hardly agree** about these 50 teams (correlation 0.07). All of them did well for real, so the range of records is narrow, but it is a reason not to pick by either one alone.
- **The top of a 50-team screen is flattered by luck.** The order needs fresh games.
- **Next:** the best ten and `t01` play 192 games each at the strong setting on `ladder-fit`, with the same two references (seed 9301).

**Strong test** (`results/engine/top-cuts-strong.md`): 192 games each on `ladder-fit`, ±3.6. `t09` 69.3, `t16` 64.1, `t43` 59.4, `r35` 57.3, `t18` and `t12` 54.2, `garchomp-z-floette` 53.6, `t11` 52.6, `t01` 52.1, the three sand teams 48 to 51, `t24` 46.9.

- `t09` leads `r35` by 12.0 ± 4.9 and `t16` leads it by 6.8 ± 5.0. As the best of eleven, `t09`'s number is a little flattering. The held-out lists decide.
- Both share six species with ladder opponents our bot has trouble with: `r15` (our bot 29-31) and `r14` (26-37). Those two were also among the hardest lists in this test: they beat the 13 teams 67% and 64% of the time (`r40` 65%).
- Running: `t09`, `t16` and `r35` on `ladder-hold` and `holdout-dec` (440 games each, seed 9401), then `r15`, `r14`, `r40`, `r13` and `r32` on the same lists (264 games each).

**Held-out test** (`results/engine/top-cuts-heldout.md`): 440 games each at the strong setting. Mirror lists `r26` and `r35` are left out for every team (424 games, ±2.3).

| Team | All held-out | Ladder opponents (±3.2) | December lists (±3.4) | Strong test before it |
|---|---|---|---|---|
| **`t16` Froslass / Staraptor / Heatran / Rillaboom / Basculegion / Kingambit** | **65.3** | **61.4** | 70.2 | 65.4 |
| `t09` Salamence / Heatran / Sneasler / Kingambit / Rillaboom / Basculegion | 63.0 | 55.5 | 72.3 | 70.7 |
| `r35` Chandelure | 57.1 | 55.5 | 59.0 | 57.3 |

- **`t16` beats `r35` by 8.2 ± 3.3** and `t09` beats it by 5.9 ± 3.3. The two are a tie with each other here (2.3 ± 3.3).
- **`t16` is the pick for a ladder trial.** It came first in the fast screen, second in the strong test and first on lists not used to choose it. It is the better of the two against ladder opponents. It won its event, and ladder opponents with these six have beaten our bot 37-26.
- **`t09` is weak to Trick Room in these games:** 6-14 against `r16`, 4-12 against `r41`, 5-11 against `r33`. `t16` went 10-10, 12-4 and 4-12.
- **Limit:** the ladder has disagreed with the simulator before (the Salamence / Kingambit / Arcanine team).

**The five hardest ladder opponents as seeds** (`results/engine/hard-opps-heldout.md`): 264 games each, same lists, setting and seed. Everything below uses the same 39 lists (without the `r26`/`r35` mirrors and three lists that got no games in this shorter run).

| Team | All held-out | Ladder opponents | December lists |
|---|---|---|---|
| `r15`, ladder version of `t09` (Chople Kingambit, White Herb Sneasler, offensive Heatran) | 66.5 ± 3.0 | 56.9 | 76.6 |
| `t16` | 65.8 ± 2.3 | 61.5 | 71.2 |
| `t09` | 62.9 ± 2.4 | 56.0 | 71.7 |
| `r40` Salamence / Archaludon / Primarina / Kingambit / Sneasler / Basculegion | 60.6 ± 3.1 | 56.2 | 65.3 |
| `r35` | 56.9 ± 2.4 | 56.0 | 58.2 |
| `r13` | 54.7 ± 3.1 | 53.1 | 56.5 |
| `r14`, ladder version of `t16` | 54.3 ± 3.1 | 47.7 | 61.3 |
| `r32` | 49.6 ± 3.1 | 40.0 | 59.7 |

- **None beats `t16`.** `r15` ties it, so the Salamence / Heatran six is as good in its ladder version.
- **The same six can be 11 points apart** (`t16` against `r14`, ± 3.9). They differ in items (`t16`: Miracle Seed Rillaboom and Assault Vest Kingambit; `r14`: Assault Vest Rillaboom and Life Orb Kingambit) and in guessed stat points: `t16` has the faster Froslass and Heatran. So sets and spreads matter here, and all spreads in both are guesses.

**Fourth run:** from `t16`, `--records 1 --lists 1`, 300 strong games per team in each confirm, seed base 840. Started Dec 22, 17:55 UTC.

**`t16` on the real ladder (Dec 22): 57-43, performance rating 1669 ± 36.** That ties for 10th of the 16 qualifier combos and is well short of what its simulator score promised.

**Fourth run paused** after two rungs of round 1 (`forge-frostar` cache), until the check below is settled.

## Does the simulator predict the ladder? (Dec 22)

The qualifier gave 13 teams 100 ladder games each with the same engine version and pilot, and `t16` had its own 100. All 14 played 210 games each at the strong setting on `ladder-fit`, `ladder-hold` and `holdout-dec` (`results/engine/sim-vs-ladder.md`, seed 9501).

| Team | Ladder rating (±35) | Simulator, lists equal | Simulator, weighted by how often we meet each team |
|---|---|---|---|
| Snow | 1801 | 55.7 | 57.1 |
| Two-Mega Garchomp-Z | 1739 | 46.1 | 51.3 |
| Team A | 1739 | 53.8 | 61.0 |
| Gardevoir Trick Room | 1736 | 45.2 | 51.2 |
| Tyranitar Sand | 1706 | 55.1 | 52.8 |
| Team A-Volcarona | 1679 | 51.5 | 52.4 |
| Raichu / Staraptor | 1669 | 56.5 | 58.6 |
| Froslass / Staraptor (`t16`) | 1669 | 62.4 | 66.5 |
| Perish trap | 1658 | 43.7 | 43.1 |
| Salamence / Kingambit / Arcanine | 1650 | 50.8 | 46.5 |
| Team B | 1641 | 46.4 | 43.8 |
| Kingambit Floette | 1636 | 62.2 | 63.8 |
| Raichu / Salamence | 1635 | 51.7 | 41.0 |
| Froslass veil | 1632 | 52.9 | 52.9 |

- **Averaged over our lists, we found no link between the simulator and the ladder order** (14 teams can't rule out a modest one): correlation −0.09 (90% interval −0.51 to 0.34). Weighted by how often each opponent really appears it is 0.27 (−0.10 to 0.67). Noise hides part of it: with ±35 on the ladder and ±3.4 in the simulator, even a perfect simulator would show only about 0.6.
- **Single matchups carry some signal.** In 726 qualifier and trial games with an opponent from our lists, the simulator's view of that matchup (beyond how hard the list is for everyone) predicts the result: coefficient 0.43 ± 0.13. Older games agree less: 0.28 ± 0.16 in v1.2 and 0.08 ± 0.09 in v1.3 (two teams each). Pooled, it is real but modest.
- **Which lists are hard in the simulator does not match** which opponents are hard on the ladder (−0.28 ± 0.16). Other pilots play those teams, not our engine.
- **Our ladder opponents are nearly all bots.** Showdown matches a registered bot with other bots and with players who agreed to meet bots. The ladder session counted 1,245 of our last 1,300 games (96%) against 24 accounts with the bot rank. So a rating here says how a team does against other programs, and says less about people or tournaments.
- **The ladder is a small field.** 107 different sixes made up 1,881 games, and the 50 most common made up 92.6%.

**The follow-up (Dec 23): against the teams we really meet.** `scripts/ladder-opponents.py --field meta/ladder-field --since 2026-12-22T08:32 --top 50` rebuilds the 50 most-met teams with a weight for each (`weights.json`) and how they really open (`previews.json`). `engine-rate.mjs --weights` plays each list as often as we meet it. `scripts/sim-vs-ladder.py` then compares a simulator setting with 2,432 ladder games (Dragonite v1.4 and Dragonite v1.5) in two ways: does it rank the 14 teams, and does it know which matchups are good for which team, beyond the team's and the opponent's general strength (1 would be perfect, 0 useless)?

| Simulator setting (`results/engine/field-*`) | Games per team | Ranks teams (correlation) | Knows matchups (coefficient) | z |
|---|---|---|---|---|
| **Full strength** (`search:200:hp=0.9:max:p=480:te=5`) | 396 | 0.35 | **0.37 ± 0.07** | **4.9** |
| **Fast, expects people** (`search:20:hp=0.9:max:p=48:te=5`, `field-human-fast`) | 404 | 0.38 | **0.30 ± 0.07** | **4.3** |
| Middle (`search:20`, `field-middle`) | 404 | 0.46 | 0.03 ± 0.06 | 0.5 |
| Quick (`quick`) | 976 | 0.47 | 0.07 ± 0.05 | 1.4 |
| Quick against human-like play (`opp=human`) | 488 | 0.25 | 0.19 ± 0.06 | 3.2 |

- **What matters is not assuming perfect play, rather than thinking longer.** Both players with `hp=0.9` (their opponent model learned from people's games) know matchups, even though nearly all these opponents are bots. Plain `search:20` thinks as long as the fast one, used the same value net here, and does not. The fast one takes 0.8 s a game on 4 cores against 1.8 s at full strength.
- **The full-strength result is solid** (checked on the first 2,191 games). It holds without any one team (0.30 to 0.41). When each team is given another team's simulator record, 300 shuffles average z = -0.35 with a spread of 1.26 and never pass 3.4, so the real z is nearer 4 than 4.6.
- **No setting is good at ranking teams.** The correlations are too close, with 14 teams, to prefer one setting (90% intervals run from about 0 to 0.7). Real differences between the teams are about 40 rating points (standard deviation), so a perfect simulator would reach about 0.78. Most of these teams were picked with a simulator in the first place, which hides some of its skill. Every setting puts Perish last.
- **Real openings did not help** at the fast setting: letting the lists pick their four as the real teams do (`--leads`) gave 0.26 for ranking, and 0.08 together with `--opp human`, inside the noise of the 0.44 without.
- **Mind the engine version.** Against Charizard / Garchomp / Kingambit / Regidrago / Sneasler / Whimsicott all our teams together went 22-110 with v1.3 and 50-66 with Dragonite v1.4, where ratings predicted 49 wins both times. Matchup records from different versions must not be pooled.
- **Two faults found on the way.** Without `--weights` the Engine draws lists at random: with 200 games, 8 of the 50 lists got none in `field-strong-a`. And 16 sets on the rebuilt lists had a usage spread for the wrong attack stat (Garchomp with four physical moves and 32 Sp. Atk); fixed in `ladder-field`, `ladder-fit`, `ladder-hold` and `ladder-gardevoir`. Results before Dec 23 on those lists used the wrong spreads.

**What this means for the forge.** It used to screen with plain `search:20`, which does not see real matchups, so its early rounds partly sorted by noise. Version 3 (above) screens with the fast player that does. Teams still go on the ladder on ladder evidence; the simulator is for matchups and for checking changes to a team.

## Fifth run: from Team A, against the teams we really meet (Dec 23)

Run: `results/forge/team-a/`, 19,320 search games and 5,100 in the finals. The first run with version 3: the fast player that expects people, `ladder-field` weighted by how often we meet each team, and `tour-field` at full strength as the guard. **It adopted one change, and it held up on the held-out lists:** Sneasler takes White Herb and Fake Out (Close Combat / Dire Claw / Fake Out / Protect) for Life Orb and Rock Slide. The other five stay as they are. The team is `results/forge/team-a/best.txt`.

Round 1 confirm (fresh seeds, ladder field 720 games, tournament field 300 at full strength):

| Version | Ladder field | Tournament field | Mean change |
|---|---|---|---|
| Team A | 58.6 | 57.0 | |
| **White Herb and Fake Out** | 68.6 | 66.7 | **+9.8 ± 2.2** |
| Fake Out only (still Life Orb) | 68.9 | 65.0 | +9.1 ± 2.2 |
| Fake Out only, and Flip Turn on Basculegion | 66.0 | 65.7 | +8.0 ± 2.2 |

Finals (fresh seeds, the same games for every team in a column):

| Team | Ladder field, fast (600) | Ladder field, full strength (300) | December lists, fast (200) | Official events, fast (200) | December lists, full strength (200) | Official events, full strength (200) |
|---|---|---|---|---|---|---|
| Team A | 59.8 | 67.3 | 57.5 | 50.0 | 51.5 | 45.5 |
| **With the change** | **63.8** | **70.7** | **62.5** | **60.0** | **64.5** | **60.0** |
| Team A-Volcarona | 58.2 | 60.3 | 54.5 | 49.0 | 56.0 | 57.5 |

- **In these finals the gain is about 4 points on the ladder field** (+4.0 ± 2.8 and +3.4 ± 3.8) **and about 10 on the held-out tournament lists** (+10.6 ± 2.3 over the four columns). The confirm's 10 points helped choose the change, so they flatter it.
- **Fake Out does the work; the item hardly matters.** On another 698 fresh games per team at full strength on the ladder field (`results/engine/team-a-fakeout-strong.md`, seed 8701): White Herb and Fake Out 66.5 ± 1.7, Life Orb and Fake Out 66.0 ± 1.7, Team A 58.6 ± 1.8. We keep White Herb, the version with the held-out results.
- **All fresh ladder-field games after the choice together** (+4.0, +3.4 and +7.9): +5.6 ± 1.7.
- **Real matches between people hardly tell the two apart:** 49.2 ± 2.6 for the new version, 48.4 ± 2.4 for Team A (`scripts/match-model.py`). It stays a ladder team. White Herb with these four moves is the most common Sneasler set of all at tournaments (429 of 1,556 White Herb Sneasler).
- **Known clash:** Psychic Terrain from our own Indeedee-F stops Fake Out against targets on the ground.
- **The budget ran out before round 2**, so further changes on top of this one have not been tried.

## Weather teams (Dec 24)

One run for each weather team on the ladder, with a new `--lock` for its weather setter: 9,000 search games, one round, then 2,320 fresh games.

**Rain: nothing proven, so the ladder team stays as it is.** Run: `results/forge/weather-rain/` (`seed.txt` is the team on the ladder). The search picked Modest Pelipper with 11 Speed for Bold, and Protect for Feint on Raichu (+5.1 ± 2.7 when it was chosen). `best.txt` has both changes. On fresh games most of the gain is gone:

| Team | Ladder field, fast (400) | Ladder field, full strength (200) | December lists, fast (200) | Official events, fast (200) | Official events, full strength (160) | All 1,160 |
|---|---|---|---|---|---|---|
| On the ladder | 56.0 | 60.0 | 54.5 | 52.0 | 45.6 | |
| Changed | 59.8 | 56.5 | 56.5 | 50.5 | 48.1 | +1.1 ± 2.1 |

**Charizard sun: nothing confirmed, so it stays too.** Run: `results/forge/weather-charizard-sun/`. Single changes looked 11 to 12 points better in the search. That was luck: the best of 18 in only 144 games each. On fresh games (480 fast on the ladder field, 200 at full strength on the tournament field) every finalist was behind:

| Version | Ladder field, fast | Tournament field, full strength | Mean change |
|---|---|---|---|
| On the ladder | 54.2 | 60.0 | |
| Steel Roller for Iron Head on Metagross, Relaxed Indeedee-F | 54.8 | 55.0 | -2.2 ± 2.7 |
| Steel Roller on Metagross, White Herb Sneasler | 52.9 | 54.0 | -3.6 ± 2.7 |
| Earth Power Regidrago, Kingambit for Metagross | 51.7 | 46.0 | -8.3 ± 2.7 |

The ladder team itself rates 50.5 ± 3.5 at full strength on the ladder field in 200 fresh games, after 55.6 ± 3.0 when it was picked; both together are about 53.

**Dual weather: better against the ladder's teams, worse against tournament teams, so the forge kept the current one.** Run: `results/forge/weather-dual/`. The finalist has Choice Scarf Garchomp (Dragon Claw / Earthquake / Rock Slide / Stomping Tantrum) and Scorching Sands on Charizard. It gained 4.9 ± 2.8 when it was chosen. On fresh games:

| Team | Ladder field, fast (400) | Ladder field, full strength (200) | December lists, fast (200) | Official events, fast (200) | Official events, full strength (160) |
|---|---|---|---|---|---|
| On the ladder | 46.3 | 49.5 | 55.5 | 63.5 | 55.6 |
| Changed | 56.8 | 49.0 | 55.5 | 45.0 | 48.1 |

That is +6.8 ± 2.9 on the ladder field, all of it with the fast player, and -8.7 ± 2.8 on the held-out lists.

**Torkoal sun (Dec 25): the search liked a change, fresh games barely did, so the ladder team stays.** Run: `results/forge/weather-torkoal-sun/`. `best.txt` has Assault Vest Rillaboom for Mega Delphox, White Herb Sneasler with Fake Out and Dire Claw, and Heat Wave for Eruption on Torkoal. It gained 8.7 ± 2.8 when it was chosen from three finalists. On fresh games:

| Team | Ladder field, fast (400) | Ladder field, full strength (200) | December lists, fast (200) | Official events, fast (200) | Official events, full strength (160) | All 1,160 |
|---|---|---|---|---|---|---|
| On the ladder | 48.3 | 50.0 | 55.0 | 51.5 | 50.6 | |
| Changed | 50.5 | 50.5 | 56.0 | 54.5 | 52.5 | +1.8 ± 2.1 |

It is a little ahead in all five sets, but within the noise, and it still wins only about half its games. The forge's own rule kept the change, because it asks only that the held-out lists agree.

**All four runs together:** each found gains of about 5 to 12 points in its search, and none proved itself in the final games. Only dual weather's change kept its gain against the ladder's teams, and it lost more than that against tournament teams. One round of 9,000 games is good at throwing out bad ideas and poor at measuring small gains.

## The tournament pick: Mega Salamence / Kingambit / Arcanine-Hisui (Dec 25)

One finished round of 14,784 search games against 50 real top-8 lists (`tour-field`), then 1,500 fresh games per team. Salamence, Kingambit and Arcanine-Hisui were locked. Run: `results/forge/salamence-kingambit-arcanine/` (`seed.txt` is the current team, `best.txt` the new one).

**The gain held on fresh games, as Team A's did and the weather teams' did not.** `best.txt` has two changes: Sneasler (White Herb; Close Combat, Dire Claw, Fake Out, Protect) for Annihilape, and Dragon Pulse for Draco Meteor on Salamence.

| Team | Tournament field, fast (400) | Tournament field, full strength (300) | December lists, fast (200) | December lists, full strength (200) | Official events, fast (200) | Official events, full strength (200) | All 1,500 |
|---|---|---|---|---|---|---|---|
| Current | 59.0 | 60.7 | 63.0 | 71.0 | 56.0 | 54.0 | 60.4 |
| Changed | 63.0 | 62.3 | 78.0 | 79.5 | 70.5 | 59.0 | 67.5 |

It is ahead in all six sets, by 7.1 ± 1.7 points over all games. The gain is larger on the lists the search never saw (+10.8 ± 2.2) than on the field it was fitted to (+3.0 ± 2.6).

**The finalist that looked best did not last.** Dragon Pulse with Black Glasses on Kingambit was 7.5 ± 2.9 ahead in 480 fast games, then 1.0 ± 3.7 behind in 300 at full strength.

**People play the Sneasler version, and nobody plays ours.** In 20,003 real matches the same six with Sneasler is 132-54. One player has 93-30 of that; the other ten are 39-24. Theirs carries Grassy Seed and Acrobatics, not White Herb and Fake Out. No team with Mega Salamence, Kingambit and Annihilape appears at all, so our Annihilape rests on the simulator alone. The model of real matches can't separate the two: Sneasler is 2.5 ± 1.8 points worse, or 1.4 ± 2.5 better if the exact six gets a weight of its own. There is no support from people for Dragon Pulse: Mega Salamence is 100-103 with it and 1,995-1,723 with Draco Meteor, though those are different teams and players.

**Side by side at full strength, the gain is gone against current teams.** Six versions, 506 fresh games each against the 50 lists of `tour-field` (`results/engine/salamence-sneasler.md`, seed 9101), and 270 each against nine lists with Regidrago and Charizard (`salamence-sneasler-rz.md`, seed 9102):

| Version | Tournament field | Regidrago + Charizard lists |
|---|---|---|
| Current | 61.5 ± 2.0 | 52.6 ± 3.0 |
| Only Dragon Pulse | 61.2 ± 2.1 | 59.3 ± 3.0 |
| Both changes (`best.txt`) | 61.0 ± 2.0 | 55.9 ± 3.0 |
| Only Sneasler with White Herb | 60.6 ± 2.0 | 54.1 ± 3.0 |
| Only Sneasler with Grassy Seed | 59.6 ± 2.1 | 59.6 ± 3.0 |
| The list people play (spreads are guesses) | 57.5 ± 2.0 | 45.9 ± 3.0 |

So the +7.1 above came from the fast setting and from the older held-out lists. At full strength against recent top-8 teams the two are level over 806 fresh games. Not adopted. The deciding test is on `meta/tour-field-2`: 44 more top-8 lists from the same 22 events (`tour-field.mjs --skip`), none used in any search.

**The deciding test: the spreads matter more than the improver's changes.** 904 fresh games each at full strength against the 44 lists of `tour-field-2` (`results/engine/salamence-final.md`, seed 9103):

| Version | Second tournament field |
|---|---|
| Current six with the stat spreads Tyranitar uses on the ladder | 68.1 ± 1.4 |
| Both changes (`best.txt`) | 65.2 ± 1.5 |
| Both changes, with Tyranitar's spreads | 64.6 ± 1.5 |
| Current | 62.0 ± 1.5 |

Tyranitar's spreads are 6.1 ± 2.1 ahead of the current ones.

**It held on the first field.** The same spreads, with the games of the side-by-side test above (`salamence-spreads.md`, seed 9101, 506 games; `salamence-spreads-rz.md`, seed 9102, 270 games):

| Version | Tournament field | Second tournament field | Regidrago + Charizard lists |
|---|---|---|---|
| Current six, Tyranitar's spreads | 66.0 ± 2.0 | 68.1 ± 1.4 | 53.7 ± 3.0 |
| Both changes, Tyranitar's spreads | 63.2 ± 2.0 | 64.6 ± 1.5 | 59.6 ± 3.0 |
| Both changes (`best.txt`) | 61.0 ± 2.0 | 65.2 ± 1.5 | 55.9 ± 3.0 |
| Current | 61.5 ± 2.0 | 62.0 ± 1.5 | 52.6 ± 3.0 |

Over both tournament fields the new spreads gain 5.5 ± 1.7. They do nothing for the bad matchup with Regidrago + Charizard (+1.1 ± 4.2). On the ladder Tyranitar v1.8 went 162-90 with this exact version (1897 ± 28, after taking out the ladder's drift: TEAMS.md), but no engine has played both sets of spreads there, so that record doesn't compare them. Stat Points aren't public, so real matches can't test it either.

The changes: Annihilape 32 HP / 2 Def / 32 SpD Careful (was 2 HP / 32 Atk / 4 Def / 28 SpD Adamant), Mega Raichu-Y 27 HP / 7 SpD / 32 Spe (was 2 HP / 32 SpA / 32 Spe), Arcanine-Hisui 1 HP / 31 Atk / 3 SpD / 31 Spe (was 32 HP / 32 Atk / 2 Def), Rillaboom 20 HP / 32 Atk / 14 SpD (was 29 HP / 32 Atk / 5 Def). Kingambit moves two points and Salamence none. The paste is `teams/salamence-kingambit-arcanine-spreads.txt`.

**All four changes together make the gain.** With one Pokémon put back to its old spread, on the 44 lists and seed of the deciding test (`salamence-one-spread.md`, 904 games each), the new version's 68.1 becomes:

| Back to the old spread | Win rate | Cost |
|---|---|---|
| Arcanine-Hisui | 66.9 ± 1.5 | 1.2 ± 2.1 |
| Mega Raichu-Y | 66.5 ± 1.5 | 1.6 ± 2.1 |
| Annihilape | 66.0 ± 1.5 | 2.1 ± 2.1 |
| Rillaboom | 66.0 ± 1.5 | 2.1 ± 2.1 |
| All of them (the current team) | 62.0 ± 1.5 | 6.1 ± 2.1 |

No single one is proven, but none is better undone, and all four of these versions beat the current team by 4 to 5 points.

**Dragonite's spreads for the same team are not as good.** On the same opponents and seeds they won 64.7 ± 1.5 on the second tournament field and 59.9 ± 2.0 on the first (`salamence-dragonite-2.md`, `salamence-dragonite-1.md`): 4.4 ± 1.7 behind Tyranitar's over both, and level with the current spreads (+1.2 ± 1.7). In the engine's own tests over nine teams the two sets of spreads were level, so this says something about this team, not about the two tuners.

**Adopted (Dec 25, approved by the owner): Tyranitar's spreads, as `teams/salamence-kingambit-arcanine-spreads.txt`, are our tournament pick.** The older file is unchanged.

**The same spreads on three other tournament teams: a large gain for two, a loss for one.** Full strength against the 44 lists of `tour-field-2`, 506 games each (`tour-teams-spreads.md`, seed 9104):

| Team | Original spreads | Tyranitar's spreads | Difference |
|---|---|---|---|
| Mega Floette / Kingambit | 57.7 ± 2.0 | 65.6 ± 2.1 | +7.9 ± 2.9 |
| Mega Raichu-Y / Mega Staraptor | 49.2 ± 2.1 | 59.3 ± 2.1 | +10.1 ± 3.0 |
| Mega Raichu-Y / Mega Salamence | 58.5 ± 2.1 | 54.6 ± 2.1 | −3.9 ± 3.0 |

So tuned spreads need a test per team before anyone takes them. Mega Floette / Kingambit comes close to our pick (68.1 ± 1.4 on the same lists, other games). So both played the same kind of fresh games against `tour-field` (`pick-vs-floette.md`, seed 9105, about 700 each):

| Team | Win rate |
|---|---|
| **Our pick** | **65.3 ± 1.7** |
| Mega Floette / Kingambit, Tyranitar's spreads | 58.8 ± 1.7 |
| Mega Floette / Kingambit, original spreads | 56.6 ± 1.8 |

**The pick stays, 6.5 ± 2.4 ahead**, and its 66.0 from the first test on these lists held (65.3). Floette's gain from the new spreads shrank to 2.2 ± 2.5; over both fields it is 4.6 ± 1.9.

**Three teams from the Dragonite session (Dec 26): not better against tournament teams.** Dragonite's own test (1,504 games each, half against ladder teams, half against `tour-field-2`) had them 14 to 15 ± 3.4 points ahead of Team A with Fake Out. Our check, full strength against the other 50 tournament lists (`dragonite-members.md`, seed 9107, 506 games each):

| Team | Win rate | Behind Team A with Fake Out |
|---|---|---|
| Team A with Fake Out | 64.4 ± 2.0 | |
| The Martyrs + Staraptor + Regidrago | 62.5 ± 2.0 | 1.9 ± 2.8 |
| Our tournament pick | 62.3 ± 2.0 | 2.1 ± 2.8 |
| Team S + Basculegion + Regidrago | 59.5 ± 2.0 | 4.9 ± 2.8 |
| Ladder list 6424 (Mega Charizard-Y, Garchomp) | 54.2 ± 2.1 | 10.2 ± 2.9 |

The two tests differ in how our four are chosen, which explains most of it (see the end of this page). Real matches between people rate the three teams at 51.6 (Team S version), 49.7 (Martyrs) and 43.0 (6424), our pick at 61.6. The ladder is the trials' purpose, so the same five teams go against `ladder-field` next. The pick's three results on these 50 lists are now 66.0, 65.3 and 62.3.

**The same check by the Dragonite session, with its v1.9 search** (600 games each against the same 50 lists, ± 3.9): The Martyrs + Staraptor + Regidrago 61.5, Team S + Basculegion + Regidrago 61.2, Team S with Dragonite's spreads 60.7, Team A with Fake Out 52.7. The two new teams score as in our run; Team A with Fake Out is 12 points lower. The reason is how our four are chosen, not the engine's version (see the end of this page).

**Moves and items of the tournament pick (Dec 26): keep them.** The Dragonite search prefers other sets for this team. Each change alone and all together, full strength against the 44 lists of `tour-field-2` (`pick-sets.md`, seed 9106, 506 games each):

| Version | Win rate | Against the pick |
|---|---|---|
| **The pick as it is** | **69.2 ± 2.0** | |
| Kingambit: Black Glasses and Low Kick for Life Orb and Brick Break | 68.5 ± 2.0 | −0.7 ± 2.8 |
| Salamence: Dragon Pulse for Draco Meteor | 67.6 ± 2.0 | −1.6 ± 2.8 |
| Annihilape: Storm Throw for Drain Punch | 66.6 ± 2.0 | −2.6 ± 2.8 |
| Raichu: Encore for Focus Blast | 64.4 ± 2.1 | −4.8 ± 2.9 |
| All of Dragonite's sets (Storm Throw, Encore, the Kingambit change, and Flamethrower for Protect on Salamence) | 61.2 ± 2.1 | −8.0 ± 2.9 |

No single change is proven worse, but none is better, and all of them together are clearly worse. The pick's three results on these lists agree: 68.1 before, 69.2 now, and 67.0 in the openings test.

**The three Dragonite teams against ladder teams (Dec 26): behind Team A with Fake Out again.** Our older Dragonite build, full strength, the 50 lists of `ladder-field`, 488 games each (`dragonite-members-ladder.md`, seed 9108):

| Team | Win rate | Behind Team A with Fake Out |
|---|---|---|
| Team A with Fake Out | 70.1 ± 2.0 | |
| Our tournament pick | 63.4 ± 2.1 | 6.7 ± 2.9 |
| Team S + Basculegion + Regidrago | 62.3 ± 2.0 | 7.8 ± 2.8 |
| The Martyrs + Staraptor + Regidrago | 61.6 ± 2.0 | 8.5 ± 2.8 |
| Ladder list 6424 (Mega Charizard-Y, Garchomp) | 59.8 ± 2.1 | 10.3 ± 2.9 |

The Dragonite session's test puts them ahead of it. The next section explains why.

**The pick with Sneasler instead of Annihilape, on fresh lists (Dec 27).** The six with Sneasler won 156 of 218 real matches (53 of 84 without its main player), so we tested two versions on two fields, 500 games a team each, Dragonite v1.9, opponents choosing like people. `people` is the set as people play it; `herb` has White Herb.

| Team | 36 lists of Dec 22-26 (`tour-field-4`, seed 9125) | 48 lists (`tour-field-3`, seed 9123) | Mean |
|---|---|---|---|
| Pick, Sneasler with White Herb | 76.4 | 72.3 | 74.4 ± 1.4 |
| New Team S (Basculegion, Regidrago) | 74.1 | | |
| Pick, Sneasler as people play it | 70.9 | 77.1 | 74.0 ± 1.4 |
| **Pick as it is** | 72.1 | 75.7 | 73.9 ± 1.4 |
| The Martyrs + Staraptor + Regidrago | 69.2 | | |

No version beats the pick: each Sneasler version is ahead on one field and behind on the other, and the means are level. The pick stays. New Team S is level with the pick on tournament lists nobody tuned on (+2.0 ± 2.8); the model of real matches between people still prefers the pick (61.8 to 52.0). `results/engine/fresh-field.md`, `fresh-field-3.md`.

**The simulator sees the Martyrs' bad matchup (Dec 27).** On the ladder they are 12-20 against one bot's Basculegion / Delphox / Kingambit / Salamence / Sneasler / Sylveon and 9-2 against everyone else. 300 simulated games each against that list (`meta/ladder-field-2/f14*`), with the fours the bot really brings against them, Dragonite v1.9 at full strength, seed 61: the Martyrs win 25.0 ± 4.9%, the new Team S 72.0 ± 5.1%. So a search can repair this matchup. Next: forge from the Martyrs with that list weighted up, after the guide games.

**New Team S does better with Kingambit + Ceruledge in front than with Regidrago (Dec 27, for its guide).** Four candidate openings against the 16 common tournament teams of `guides/meta`, 16 fresh games each (256 an opening), `search:50` on both sides, weighted by how common the opponent is: Kingambit + Ceruledge with Basculegion + Staraptor 79.0%, Regidrago + Staraptor with Basculegion + Kingambit 68.3%, Regidrago + Kingambit with Basculegion + Staraptor 67.3%, Kingambit + Staraptor with Basculegion + Regidrago 63.8%, the engine's own choice 72.2% (all ± 3.0). Its weak spot is rain (5 of 16). The engine picks that opening rarely, on the ladder too, so its preview choice may be costing this team games. That is one for the Dragonite session. A second test limits this: the Dragonite session played the same opening every game against letting Dragonite v1.12 choose by opponent, on the 36 lists of `tour-field-4` (64 games a plan, same dice, lists evenly weighted), and it did 9.2 ± 4.5 points worse, worst against Archaludon lists (84-88% down to 34-56%). v1.12 mostly led Ceruledge or Regidrago with Staraptor, Basculegion + Kingambit behind. So the guide says to choose by opponent and never to use it against rain or Archaludon.

## Who chooses the four matters more than the engine's version (Dec 26)

The Dragonite session's team test (`engine/tools/swarm/confirm.sh`) had our side draw its four from the human preview model (`pv=h`). Our bots on the ladder search for the best four instead, and so do the tests on this page. Both sessions found this on their own. Here are both ways on the current engine (v1.9's search and networks, `search:50`), against the 44 lists of `tour-field-2`, whose four are always drawn from the human model. 506 games per cell, same seed (`v19-check.md`, `v19-preview.md`):

| Team | We search for the four | We bring what people would | Difference |
|---|---|---|---|
| Team S + Basculegion + Regidrago | 69.4 ± 1.9 | 59.8 ± 2.1 | 9.6 ± 3.4 |
| Team A with Fake Out | 68.7 ± 2.0 | 51.3 ± 2.1 | **17.4 ± 3.3** |
| **Our tournament pick** | 67.8 ± 2.0 | **63.6 ± 2.0** | **4.2 ± 2.4** |
| Mega Floette / Kingambit, Tyranitar's spreads | 65.8 ± 2.0 | | |
| The pick with its old spreads | 63.4 ± 2.0 | | |

- **For our bots, the first three are level.** The 14 to 15 points that the new Team S led by came from the human preview: Team A with Fake Out loses most when its four aren't searched.
- **On these lists the pick loses least with an ordinary four** (it did not hold on 48 others, see below). It loses least with an ordinary four and is first then, 3.8 ± 2.9 ahead of the new Team S and 12.3 ± 2.9 ahead of Team A with Fake Out. Real matches between people say the same: 61.6 against 51.6 and 49.3.
- **The pick's new spreads hold up on the current engine:** 4.4 points better than the old ones (± 2.8; ± 3.7 list by list), after 5.5 ± 1.7 on the older build.
- Team tests for the ladder should let the engine choose our four.

**On 48 fresh lists the pick is last of four when the engine chooses.** Dragonite v1.9 at full strength (`search:200`, a second for the preview) against `tour-field-3`, which none of these teams was tuned or tested on. The lists bring what people would. 506 games each (`v19-final.md`, seed 9110):

| Team | Win rate | Against the pick |
|---|---|---|
| **Team S + Basculegion + Regidrago** | **77.5 ± 1.9** | +6.6 ± 2.8 (± 3.6 list by list) |
| Mega Floette / Kingambit, Tyranitar's spreads | 74.0 ± 2.0 | +3.1 ± 2.8 |
| Team A with Fake Out | 72.4 ± 2.0 | +1.5 ± 2.8 |
| Our tournament pick | 70.9 ± 2.0 | |

Over both fields on v1.9 the new Team S is about 4 ± 2 points ahead of the pick. So for a bot at a tournament the new Team S is the better choice. The case for the pick is a person playing it: it rests on real matches between people (61.6 against 51.6), not on this simulator.

**With the four people bring, on the same 48 lists, the pick is only sixth of ten.** Both sides draw their four from the human model (`people-preview.md`, v1.9's networks, `search:50`, seed 9111, 506 games each). The m teams were built from real matches (`meta/match-teams`):

| Team | Win rate | Real matches |
|---|---|---|
| Mega Floette / Kingambit, Tyranitar's spreads | 61.3 ± 2.1 | 59.0 ± 1.7 |
| m07: Raichu / Floette / Kingambit / Incineroar / Rillaboom / Sneasler | 60.9 ± 2.0 | 59.3 ± 2.0 |
| m06: Kingambit / Floette / Basculegion / Raichu / Rillaboom / Sneasler | 60.0 ± 2.1 | 60.5 ± 2.5 |
| m01: Basculegion / Kingambit / Raichu / Incineroar / Salamence / Sneasler | 59.3 ± 2.1 | 64.2 ± 2.6 |
| m08: Incineroar / Basculegion / Golisopod / Sneasler / Raichu / Sinistcha | 56.6 ± 2.1 | 57.6 ± 1.9 |
| **Our tournament pick** | 55.5 ± 2.1 | 61.3 ± 2.8 |
| m02, m04, m03, m05 | 54.0, 54.0, 53.8, 51.8 | 64.1, 62.8, 62.8, 61.4 |

Mega Floette / Kingambit is 5.8 ± 3.0 ahead of the pick here and 3.1 ± 2.8 at full strength, 2.0 ± 2.8 behind on `tour-field-2`, and level with it in real matches. On the older build it was behind. The choice between the two is open again.

**This setting is no more like real tournaments than the old one.** Against real matches (`../results/matches/sim-people-preview.md`, 3,069 matches) it scores 0.16 ± 0.05, where 1 is full agreement; the old build with its own preview scores 0.22 ± 0.05 (2,986 matches). Beside the people model it adds nothing certain (0.08 ± 0.06). So bringing people's fours is not a way to choose a team for a person: real matches stay the guide.

**The Martyrs + Staraptor + Regidrago are level with the new Team S.** The same 48 lists, seeds and settings as above:

| Team | We search for the four, v1.9 at full strength (`v19-final.md`, `v19-final-2.md`) | We bring what people would (`people-preview.md`, `people-preview-2.md`) |
|---|---|---|
| Team S + Basculegion + Regidrago | 77.5 ± 1.9 | 63.1 ± 2.0 |
| **The Martyrs + Staraptor + Regidrago** | **76.7 ± 1.9** | **66.3 ± 2.0** |
| Mega Floette / Kingambit, Tyranitar's spreads | 74.0 ± 2.0 | 61.3 ± 2.1 |
| Team A with Fake Out | 72.4 ± 2.0 | 54.2 ± 2.1 |
| Our tournament pick | 70.9 ± 2.0 | 55.5 ± 2.1 |

The Dragonite session's own test with the engine choosing the four has the two level as well (72.6 and 72.4 ± 2.3 over ladder and tournament lists), ahead of Team A with Fake Out (67.7). Real matches between people put them at 49.7 and 51.6, so this is a case for the ladder, not for a person at a tournament.

**Review of the tournament pick on v1.9 (Dec 26): it stays for now.** Full strength against the 50 lists of `tour-field`, 506 games each (`pick-review.md`, seed 9112):

| Team | Win rate | Against the pick (list by list) |
|---|---|---|
| m06: Kingambit / Floette / Basculegion / Raichu / Rillaboom / Sneasler | 76.6 ± 1.9 | +2.9 ± 2.8 |
| **Our tournament pick** | 73.7 ± 2.0 | |
| Mega Floette / Kingambit, Tyranitar's spreads | 72.5 ± 2.0 | −1.2 ± 3.2 |
| m07 | 71.5 ± 1.9 | −2.2 ± 3.1 |
| m01 | 69.3 ± 2.0 | −4.4 ± 2.7 |

Over all three tournament fields with the engine choosing the four, Mega Floette / Kingambit is level with the pick: 0.0 ± 2.1. In real matches the two are level as well, so there is no reason to change. m06 is the only one ahead of the pick here and with people's fours (4.5 ± 2.9), and level in real matches (60.5 ± 2.5 against 61.3 ± 2.8). It was the best of several, so it gets fresh games on the two other fields (`m06-check-2`, `m06-check-3`) before we say more.

**m06 on fresh games: level with the pick.** Full strength on v1.9, about 700 games each per field (`m06-check-2.md`, `m06-check-3.md`):

| Field | m06 | Our pick | Difference (list by list) |
|---|---|---|---|
| `tour-field-2` | 73.6 ± 1.6 | 73.8 ± 1.6 | −0.3 ± 2.8 |
| `tour-field-3` | 73.6 ± 1.7 | 71.9 ± 1.7 | +1.7 ± 3.1 |
| Both | | | **+0.6 ± 2.1** |

So its lead in the review was mostly luck, and the pick stays. m06 still has guessed spreads, which were worth about 5 points to the pick when tuned. Its spreads are being tuned against `tour-field` only (the Dragonite engine's `spreadtune`); the two other fields judge the result, together with a version that borrows tuned spreads from our other teams (`../results/candidates/m06-spreads`).

**m06 with better spreads: still no better than the pick, which stays.** Full strength on v1.9, 506 games per version and field (`m06-spreads-2.md`, `m06-spreads-3.md`). The last column is the difference from the pick, list by list, over both fields:

| Version | `tour-field-2` | `tour-field-3` | Against the pick |
|---|---|---|---|
| Our pick | 74.5 ± 1.9 | 75.7 ± 1.9 | |
| m06, spreads borrowed from our other teams | 73.2 ± 2.0 | 75.7 ± 1.9 | −0.5 ± 2.2 |
| m06, tuned with `spreadtune` | 73.2 ± 1.9 | 74.1 ± 1.9 | −1.4 ± 2.6 |
| m06, guessed spreads | 68.0 ± 2.0 | 73.7 ± 2.0 | −4.2 ± 2.1 |

The new spreads probably help m06 (borrowed over guessed: +3.4 ± 2.0; tuned over guessed: +2.0 ± 1.8), but neither is proven. With the earlier 1,400 games, guessed m06 is 1.8 ± 1.5 behind the pick. If someone wants to play m06, use the borrowed spreads (`../results/candidates/m06-spreads`). Tuning one Pokémon at a time did no better than borrowing.

**New Team S with the Dragonite session's retuned spreads and sets: not better here.** Same six Pokémon (`../results/candidates/team-s-retuned`). At 50 ms a move their own test had it +3.0 ± 2.8 ahead of the ladder version. Full strength on v1.9, 506 games per version and field (`team-s-retuned-3.md`, `team-s-retuned-2.md`; the ladder version on `tour-field-3` is the `v19-final` cell, same lists and seed):

| Field | Retuned | Ladder version | Difference (list by list) |
|---|---|---|---|
| `tour-field-3` | 74.3 ± 2.0 | 77.5 ± 1.9 | −3.2 ± 2.6 |
| `tour-field-2` | 75.0 ± 2.0 | 74.8 ± 1.9 | +0.2 ± 2.6 |
| Both | | | **−1.5 ± 1.8** |

The ladder version's 77.5 was the best of several, so the first row probably flatters it; the second is fresh for both. Either way there is no sign of a gain, and the ladder round keeps its version.

**Warning (Dec 26): `meta/ladder-field` has wrong items that never show.** The Dragonite session found that the ladder bot which played 99 of the new Team S's first 141 games holds a Choice Scarf on Regidrago, while our rebuilt lists give it Life Orb or Dragon Fang from usage. Their simulator gave us 87% against one of its sixes; the real score is 17-16. Results on `ladder-field` therefore flatter teams with a fast Regidrago, the new Team S included, by an amount nobody has measured yet. Start no long run or forge search on `ladder-field` until the corrected lists arrive. `tour-field`, `tour-field-2` and `tour-field-3` are not affected: their items and moves are the published ones, and only the spreads are guesses.

The new Team S's ladder rating does not rest on that bot alone: against it 55-44 (its average rating 2217), against everyone else 36-6. A plain performance rating is about the same either way (2258 ± 36 and 2264 ± 78, without the correction for the ladder's rise).

**Corrected ladder lists: `meta/ladder-field-2`.** 60 teams met since Dec 26 02:00 UTC (98.8% of 2,074 games), from the Dragonite session (`engine/tools/swarm/now`, commit fd0e23edc). Items that showed are certain; the others are the likeliest from damage, speed and turn order in up to 60 of our games. On these lists the new Team S beats the strong bot's four teams 62.4% of the time in their simulator, against 55.6 ± 9.8% on the ladder, so most of the error is gone. `forge.mjs` now uses these lists by default. Older results on `ladder-field` are not comparable with new ones.

**The leading teams on the corrected ladder lists (Dec 26, the Dragonite session's run).** 2,000 games a team over ten seeds against the 60 lists of `ladder-field-2`, Dragonite choosing our four, the opponents bringing the fours they really brought. Its table is at the end of `engine/docs/ENGINE.md` on its branch. The other side is played by our own engine, so read the order, not the percentages.

| Team | Won | Behind the Martyrs |
|---|---|---|
| The Martyrs + Staraptor + Regidrago | 76.0% | |
| New Team S (Basculegion, Regidrago) | 72.6% | 3.5 ± 2.6 |
| Ladder list 5438 | 70.2% | 5.8 ± 1.7 |
| Ladder list 7264 | 69.8% | 6.2 ± 3.2 |
| Team S, Dragonite's spreads | 68.8% | 7.2 ± 3.1 |
| Team A with Fake Out | 67.0% | 9.1 ± 4.2 |
| Floette Goodstuff, retuned sets | 66.2% | 9.9 ± 3.2 |
| Team A with Fake Out, retuned | 64.1% | 11.9 ± 2.6 |

So the two newest teams stay on top with the hidden items corrected, and the Martyrs' lead over the new Team S is not settled. On tournament teams the two were level (76.7 and 77.5, both ± 2, `tour-field-3`). The tournament pick was not in this run.

**The Martyrs + Staraptor + Regidrago finished theirs too (Dec 27): 130-120 (52%)**, Dragonite v1.9, cautious, like the new Team S's 159-91 (64%) below. The simulator had them level; the ladder does not.

**The new Team S finished its ladder round (Dec 27): 159-91 on Dragonite v1.9, rating 2118 ± 27, the highest of any round.** The next best is Team S with Tyranitar's spreads, 2002 ± 30 on Tyranitar v1.9. Engine, team and shared memory all changed since the older rounds, so the gap is not the team's alone. The second half was weaker than the first (91-50, then 68-41, partly against lower-rated opponents). Plain performance rating, without the correction for the ladder's rise: 2258 ± 36 against the bot that played 99 of the games, 2108 ± 31 against everyone else (104-47). So the earlier statement that the rating is the same with and without that bot no longer holds: it is lower without it, and still the best we have. The Martyrs' round began just before 05:00 UTC on Dec 27 with the same engine, settings and memory.
