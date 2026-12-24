# Handoff: Reg M-D team builder (as of Dec 24, 2026, 04:35 UTC)

Work is on branch `claude/bold-rubin-02so0h`, in `teambuilder/`. All finished work is committed and pushed there. Main gets it when the ladder ("integrator") session merges. Paths below are relative to `teambuilder/` unless they start with another top folder.

## Goal

Find the best Pokémon Champions VGC Reg M-D doubles teams, test them, and show why they are good: for tournaments against people, and for the Showdown ladder, where our bots play. Keep the owner's private results page (built from `site/`) up to date after team or tournament changes.

**Newest request (Dec 24):** add four teams to the ladder rotation: dual weather, Charizard sun, rain and Torkoal sun. This is in progress.

## Best teams so far

| Use | Team | Evidence |
|---|---|---|
| Tournament | Mega Salamence / Kingambit / Arcanine-Hisui (`teams/salamence-kingambit-arcanine.txt`) | 62.1 ± 2.5% by real matches against recent top-8 teams, 58% against the new Salamence core |
| Tournament, untried by people | Two match-built sixes: Mega Salamence, Basculegion, Incineroar, Kingambit, Sneasler with Mega Floette or Mega Raichu-Y (`meta/match-teams/m02*`, `m01*`) | 63.5 and 62.9%, but the search's own ratings run 5 to 8 points too high |
| Ladder | Team A | 173-77 on Dragonite v1.7, performance about 1857 ± 24 (reported by the integrator) |
| Ladder, on trial | Team A Fake Out (`teams/added/team-a-fake-out.txt` in the repo root) | +5.6 ± 1.7 points over Team A in the simulator on fresh games |

## What was built or changed

- **Forge** (`scripts/forge.mjs`, `docs/FORGE.md`): improves a team by simulated games and checks changes on held-out lists. Its last run turned Team A into the Fake Out version: Sneasler with Fake Out and White Herb instead of Rock Slide and Life Orb.
- **Real matches between people** (`meta/matches`, 18,609 matches from 146 online events) and a model of them (`scripts/match_model.py`, `match-model.py`). `match-search.py` builds teams from it, `match-sets.py` compares sets, `match-prep.py` writes matchup guides. See `docs/PEOPLE.md`.
- **New on Dec 24:**
  - `match-model.py --unseen`: predicts new events from the others. On 872 new matches, teams given a 62%+ chance should have won 66.5% and won 69.0 ± 3.7% (`results/matches/unseen.md`).
  - `scripts/match-core.py`: how a group of Pokémon does and what beats it (`results/matches/core.md`).
  - Ratings, team search and tournament forecast rerun with the new events; page and docs updated.
  - 33 weather team candidates in `results/candidates/weather/`: real tournament lists, plus three opponents' teams that did well against our bots (`*-ladder.txt`).
  - Four versions of the Salamence team with Basculegion for Rillaboom in `results/candidates/salamence-basculegion/`.

## Key decisions and why

- **Real matches choose tournament teams; the simulator prepares their matchups.** Tested on 2,531 real matches, the simulator's view of which team is strong added nothing to the match model. It did add something about single matchups.
- **For the ladder, the simulator and ladder records decide.** Nearly all opponents there are bots. The simulator is still a weak guide (correlation with ladder results about 0.35 to 0.47).
- **Two swaps at most when building from matches.** On unseen events, two swaps gained about 3 to 4 points and more gained nothing further.
- **The eight match-built teams stay as they are.** With the new data, 8 of 12 searches ended at the same two sixes.
- **Weather teams are chosen by both the simulator and opponents' real ladder records.** Those records come from only one or two bots each, so the pilot may explain part of them.
- **The play-style test was paused for the weather teams**, because simulated players are limited by time and share the processor.

## What didn't work

- The simulator as a judge of tournament teams (above), and a six's own win-loss record, which is mostly noise.
- More than two swaps, or searching without a real team to start from.
- Changing moves and natures by the match model: only 0.2 to 0.4 points on unseen events.
- Some early changes from this folder's own simulator hurt in the Engine and were undone (for example Specs Gholdengo for Mega Raichu-Y on the Salamence team).
- Nothing common beats the Mega Salamence / Kingambit / Basculegion / Sneasler core. Mega Metagross, Farigiraf and Life Orb Regidrago come closest, at 47 to 49%.

## In progress when this was written

These runs and their partial files are **only in this session's container**, not in the repository. If it is gone, start them again.

1. **Weather screen:** 30 candidates and Team A, 196 games each against `meta/ladder-field` with the fast player. No results yet. Output: `results/engine/weather-screen.*`.
2. **Weather test at full strength:** starts by itself after the screen, with the best two of each kind, the three ladder teams and Team A, about 250 games each. Output: `results/engine/weather-strong.*`.
3. **Every team in every play style, block 2** (`scripts/team-styles/run.py 2` in the repo root), for the integrator: paused at 138 of 300 jobs. The same command with the same `--out` folder resumes it.

Settings for 1 and 2, with an Engine build and data from main at `8f1c92ec1`:

```bash
ENGINE_BIN=path/to/teameval ENGINE_DIR=path/to/engine \
VGC_EVAL_WEIGHTS=data/candidates/vnet_v13.json VGC_HUMAN=data/candidates/human_policy_v13f.json \
node scripts/engine-rate.mjs --candidates DIR --against ladder-field --weights meta/ladder-field/weights.json \
  --games 200 --player search:20:hp=0.9:max:p=48:te=5 --seed 77 --out results/engine/weather-screen
```

Full strength: `--games 250 --player search:200:hp=0.9:max:p=480:te=5 --seed 78 --out results/engine/weather-strong`. `--candidates` is a folder of team files; an interrupted run resumes with the same command as long as its `.parts` folder is there.

## Open issues

- **Stat points are guesses** on the match-built and weather teams: tournaments don't publish them, and ladder opponents' are inferred. They are the first thing to tune on a team that earns a place.
- **Torkoal sun looks weakest** of the four: 47% at best by real matches, and opponents' Torkoal teams did worse against our bots than their ratings predict.
- **The three ladder weather teams are also in the test field**, so they meet copies of themselves in the simulator.
- **The Mega Raichu-Y + Mega Salamence (match-built) ladder trial** stood at 47-30 on Dragonite v1.5, with only about 77 games across six styles.
- **Salamence engine** (another session): training has stopped after three rounds without gain, and its final matches are due on Dec 24, about 13:00 UTC and 18:00 UTC. The owner wants its 65% target and setup left alone and will decide what follows.

## Next steps

1. Finish the weather tests. Pick one team per kind from the simulator and the ladder records, tune its stat points if time allows, and validate it.
2. Add the four pastes to `teams/added/` and give the integrator the file names; the owner has asked for them in the rotation. Then update the docs and the page.
3. Resume block 2, commit it as `results/team-styles/block-2.tsv` and tell the integrator. Choose styles on some blocks and confirm them on others: one block is only good to about ±3.5 points per team and style.
4. Test the four Basculegion versions against the current Salamence team on `meta/tour-field`.
5. When the Team A Fake Out trial ends (250 games, started 04:26 UTC on Dec 24), compare it with Team A's 173-77 on the same version, style and account.
6. Collect new tournaments. Run `--unseen` on them before using them for anything else, then rerun the ratings.

## Rules to keep

- Never change `teams/floette-goodstuff.txt` or `teams/garchomp-z-floette.txt`: they are frozen. Improvements go in new files.
- No change to the ladder rotation without the owner's approval.
- Never put ladder opponents' names in the repository. `meta/matches` keeps players as numbers only.
- Run one Engine job at a time and keep other work light. Search players are limited by time, so a busy machine makes them play worse.
