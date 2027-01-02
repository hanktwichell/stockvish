# Versus: matches between our engines

Internal matches, for every pairing of our teams. Watch them at https://hanktwichell.github.io/stockvish/versus/.

- [Tyranitar v1.11 against Dragonite v1.9 and Salamence v1.4](#tyranitar-v111-against-dragonite-v19-and-salamence-v14), with open sheets (`tyranitar13`, `tyranitar14`) and closed ones
  (`tyranitar15`, `tyranitar16`), each in `results/` and with a page of the same name
- [Metagross v0.2 against Dragonite v1.9, Salamence v1.4 and Tyranitar v1.10](#metagross-v02-against-dragonite-v19-salamence-v14-and-tyranitar-v110), with open sheets (`metagross1`, `metagross2`,
  `metagross3`) and closed ones (`metagross4`, `metagross5`, `metagross6`), each in `results/` and with a page of the same name
- [Salamence v1.4 against Dragonite v1.9 and Tyranitar v1.10](#salamence-v14-against-dragonite-v19-and-tyranitar-v110), with open sheets (`salamence19`, `salamence20`) and closed ones
  (`salamence21`, `salamence22`), each in `results/` and with a page of the same name
- [Dragonite v1.9, Tyranitar v1.10 and Salamence v1.2](#dragonite-v19-tyranitar-v110-and-salamence-v12), all three pairs, with open sheets (`tyranitar11`, `salamence15`,
  `salamence16`) and closed ones (`tyranitar12`, `salamence17`, `salamence18`), each in `results/` and with a page of the same name
- [Salamence v1.2 against Dragonite v1.8 and Tyranitar v1.9](#salamence-v12-against-dragonite-v18-and-tyranitar-v19), with open sheets (`salamence11`, `salamence12`) and closed ones
  (`salamence13`, `salamence14`), each in `results/` and with a page of the same name
- [Dragonite v1.8, Tyranitar v1.9 and Salamence v1.1](#dragonite-v18-tyranitar-v19-and-salamence-v11), all three pairs, with open sheets (`salamence7`, `tyranitar9`,
  `salamence8`) and closed ones (`salamence9`, `tyranitar10`, `salamence10`), each in `results/` and with a page of the same name
- [Dragonite v1.8, Tyranitar v1.8 and Salamence v1.0 with closed team sheets](#dragonite-v18-tyranitar-v18-and-salamence-v10-with-closed-team-sheets), as on the normal ladder: Dragonite v1.8 against Salamence v1.0
  (`results/salamence5/`, `salamence5/`), Dragonite v1.8 against Tyranitar v1.8 (`results/tyranitar8/`, `tyranitar8/`), Salamence v1.0 against Tyranitar v1.8
  (`results/salamence6/`, `salamence6/`)
- [Dragonite v1.8, Tyranitar v1.8 and Salamence v1.0 in sets of three](#dragonite-v18-tyranitar-v18-and-salamence-v10-in-sets-of-three), open team sheets: Dragonite v1.8 against Salamence v1.0 (`results/salamence3/`, `salamence3/`),
  Dragonite v1.8 against Tyranitar v1.8 (`results/tyranitar7/`, `tyranitar7/`), Salamence v1.0 against Tyranitar v1.8 (`results/salamence4/`, `salamence4/`)
- [Salamence v1.0 against Tyranitar v1.7](#salamence-v10-against-tyranitar-v17), under ladder conditions (`results/salamence2/`, `salamence2/`)
- [Dragonite v1.7 against Salamence v1.0](#dragonite-v17-against-salamence-v10), under ladder conditions (`results/salamence1/`, `salamence1/`)
- [Dragonite v1.7 against Tyranitar v1.5](#dragonite-v17-against-tyranitar-v15), the same games as v1.7 against v1.4 (`results/tyranitar6/`, `tyranitar6/`)
- [Dragonite v1.7 against Tyranitar v1.4](#dragonite-v17-against-tyranitar-v14), under ladder conditions (`results/tyranitar4/`, `tyranitar4/`)
- [Dragonite v1.6 against Tyranitar v1.4](#dragonite-v16-against-tyranitar-v14), the same games as v1.7 against v1.4 (`results/tyranitar5/`, `tyranitar5/`)
- [Dragonite v1.6 against Tyranitar v1.3](#dragonite-v16-against-tyranitar-v13), under ladder conditions (`results/tyranitar3/`, `tyranitar3/`)
- [Dragonite v1.5 against Tyranitar v1.1](#dragonite-v15-against-tyranitar-v11), open teams (`results/tyranitar2/`, `tyranitar2/`)
- [Dragonite v1.5 against v1.4](#dragonite-v15-against-v14), under ladder conditions (`ladder/`, `results/v15/`, `v15/`)
- [Dragonite v1.4 against Tyranitar v1.0](#dragonite-v14-against-tyranitar-v10), open teams in one simulator (`src/`, `results/`, `site/`)

The pages link only to the matches between the newest versions, as the owner asked on December 24, 2026. The pages of older matches are still at the addresses above.

Version numbers, from December 23, 2026:

- A new design gets the next whole number (v2.0), an improvement of the same design the next 0.1.
- A version gets its number once it has passed its tests. Until then it is a candidate.
- A number never changes afterwards.

Commit messages from before that day use other numbers for some versions; the list is at the top of `engine/docs/ENGINE.md`.

`viz/` (the page) and `report.py` serve both; `match.json` next to the games says who played.

`setup.sh` prepares a machine, `live.sh` keeps the page up to date; `RUNNING.md` has the steps for playing a match on a machine of its own.

## Elo

`python3 elo.py ../ladder/games.json elo/elo.json` works out one Elo for every engine version, from the ladder games and the matches
between versions together, for the page in `elo/`. The matches are listed at the top of the script. From Dragonite v1.8 on, only matches with closed sheets go in: the ladder
games are played that way, and open sheets change who wins (Salamence does 6 to 10 points better with them).

## Salamence v1.8 against the newest versions, without AMX

Running since January 2, 2027: Salamence v1.8 (`1a6589c9`) against Dragonite v1.17 (`9b7b26e7`), Tyranitar v1.14 (`fa6ba893`) and Metagross v0.6 (`5a9042b7`), 2,250 games with closed sheets each, and against Dragonite v1.16 (`176bfa58`), Tyranitar v1.14 and Metagross v0.3 (`54f7c92e`), 675 sets of three with open sheets each. Played like the rounds below.

Salamence v1.8 is v1.7 with a second opinion: each time its search adds a position, a larger network judges that one too, and a quarter of the position's value comes from it. It also no longer forgets a turn when a Pokémon has to be replaced, so it learns from that turn about its opponent. In its own test at shorter thinking times it won 2.5 points more than v1.7 on the same games (between 0 and 4.9). With open sheets its own test put it level with v1.7: 1,013 of 2,000 sets of three (50.6% ± 1.8).

## Metagross v0.6 against the newest versions, closed sheets, without AMX

Played January 2, 2027: Metagross v0.6 (`5a9042b7`) against Dragonite v1.17 (`9b7b26e7`), Salamence v1.7 (`a8775b4b`) and Tyranitar v1.14 (`fa6ba893`), 2,250 games with closed sheets each, played like the rounds below.

Metagross v0.6 is v0.5.1 with a new network: the same design and size, trained from scratch on 900,000 of its own games instead of 600,000. In its own tests that network won 51.2% (± 0.9) against the old one at equal steps, so expect a small difference.

- **Dragonite v1.17 beat Metagross v0.6 1,292-958 (Metagross 42.6% ± 2.1) with closed sheets.** v0.5.1 had won 41.8%, so the gain is within chance. See `results/metagross31/RESULTS.md`.
- **Salamence v1.7 beat Metagross v0.6 1,362-888 (Metagross 39.5% ± 2.3) with closed sheets.** v0.5.1 had won 38.5%, so the gain is within chance. See `results/metagross32/RESULTS.md`.
- **Tyranitar v1.14 beat Metagross v0.6 1,242-1,008 (Metagross 44.8% ± 2.2) with closed sheets.** v0.5.1 had won 44.6%. Over its three matches v0.6 gained 0.7 points (± 1.7) on v0.5.1, within chance, and 5.7 (± 1.6) on v0.4. See `results/metagross33/RESULTS.md`.

## Metagross v0.5.1 against the newest versions, closed sheets, without AMX

Played January 1 and 2, 2027: Metagross v0.5.1 (`8b60c72b`) against Dragonite v1.17 (`9b7b26e7`), Salamence v1.7 (`a8775b4b`) and Tyranitar v1.14 (`fa6ba893`), 2,250 games with closed sheets each, played like the rounds below.

Metagross v0.5.1 replaced v0.5 on the normal ladder that day. Its one change: on turn 1 against an opponent who led the same two before, it partly expects what they did then.
In its own tests it did 3.8 points better with this than without [-0.1, +7.8] against Salamence v1.3, so the gain is likely but not proven. Both sides of our matches remember earlier games, so it is at work here.

- **Salamence v1.7 beat Metagross v0.5.1 1,384-866 (Metagross 38.5% ± 1.9) with closed sheets.** v0.5.1 did 3.2 points better (± 2.5) than v0.5 did. See `results/metagross29/RESULTS.md`.
- **Dragonite v1.17 beat Metagross v0.5.1 1,310-940 (Metagross 41.8% ± 2.2) with closed sheets.** v0.5 had won 42.3%, so there is no gain here. See `results/metagross28/RESULTS.md`.
- **Tyranitar v1.14 beat Metagross v0.5.1 1,246-1,004 (Metagross 44.6% ± 2.3) with closed sheets.** v0.5 had won 43.8%. Over its three matches v0.5.1 gained 1.2 points (± 1.6) on v0.5, which is within chance. See `results/metagross30/RESULTS.md`.

## Metagross v0.5 against the newest versions, closed sheets, without AMX

Played January 1, 2027: Metagross v0.5 (`0d18ce28`) against Dragonite v1.17 (`9b7b26e7`), Salamence v1.7 (`a8775b4b`) and Tyranitar v1.14 (`fa6ba893`), 2,250 games with closed sheets each, played like the rounds below.

Metagross v0.5 replaced v0.4 on the normal ladder that day. It has a network of a new design, which is told directly who outspeeds whom and how much damage they do to each other, and no longer leans its team preview toward what ladder opponents tend to bring.
In its own tests without AMX the new network won 52.5% (± 1.3) against the old one. It wasn't tested with open sheets, so v0.3's matches stay the current ones there.
The ladder's machine has had AMX since December 31, 2026. We still play without it, so the scores compare with the earlier rounds.

- **Dragonite v1.17 beat Metagross v0.5 1,299-951 (Metagross 42.3% ± 2.1) with closed sheets.** v0.5 did 5.8 points better (± 2.8) than v0.4 did. See `results/metagross25/RESULTS.md`.
- **Salamence v1.7 beat Metagross v0.5 1,456-794 (Metagross 35.3% ± 2.0) with closed sheets.** v0.4 had won 32.9%, so the gain is within chance. See `results/metagross26/RESULTS.md`.
- **Tyranitar v1.14 beat Metagross v0.5 1,265-985 (Metagross 43.8% ± 2.3) with closed sheets.** v0.5 did 3.4 points better (± 2.7) than v0.4 did, and 3.9 points (± 1.6) over its three matches. See `results/metagross27/RESULTS.md`.

## Dragonite v1.17 against the newest versions, closed sheets, without AMX

Played December 31, 2026 and January 1, 2027: Dragonite v1.17 (`9b7b26e7`) against Salamence v1.7 (`a8775b4b`), Tyranitar v1.14 (`fa6ba893`) and Metagross v0.4 (`ef59aac2`), 2,250 games with closed sheets each, played like the rounds below.

Dragonite v1.17 is v1.16 with one setting changed: at team preview, what its own network thinks of the matchup counts for 0.6 instead of 0.3. Its own test found it about as strong as v1.16 (618-582), so expect a small difference at most.
With open sheets it lost its own test to v1.16 narrowly (595-605), so v1.16 stays the version for those and v1.17 plays closed sheets only.

- **Salamence v1.7 beat Dragonite v1.17 1,232-1,018 (Dragonite 45.2% ± 1.8) with closed sheets.** v1.16 had won 47.4%, so v1.17 shows no gain here. See `results/salamence34/RESULTS.md`.
- **Dragonite v1.17 beat Metagross v0.4 1,430-820 (63.6% ± 2.2) with closed sheets.** v1.16 had won 63.8%. See `results/metagross24/RESULTS.md`.
- **Dragonite v1.17 and Tyranitar v1.14 are close to level with closed sheets: 1,149-1,101 (Dragonite 51.1% ± 2.1).** v1.16 had won 51.2%. See `results/tyranitar42/RESULTS.md`.

## Salamence v1.7 against the newest versions, without AMX

Played December 31, 2026: Salamence v1.7 (`a8775b4b`) against Dragonite v1.16 (`176bfa58`), Tyranitar v1.14 (`fa6ba893`) and Metagross (v0.4, `ef59aac2`, with closed sheets and v0.3, `54f7c92e`, with open ones):
2,250 games with closed sheets and 2,025 games in sets of three with open sheets for each pair, played like the rounds below.

Salamence v1.7 is v1.6 with a new battle network and a few repairs. Its own test found it level with v1.6. Dragonite v1.16 lets this same program make its moves, so those two differ mostly in team preview and in how they remember opponents.

- **Dragonite v1.16 and Salamence v1.7 are level with open sheets: 1,018-1,007 (Dragonite 50.3% ± 2.1)**, and 344-331 in sets. See `results/salamence33/RESULTS.md`.
- **Salamence v1.7 is slightly stronger than Dragonite v1.16 with closed sheets: 1,184-1,066 (Dragonite 47.4% ± 2.0).** The versions before them gave the same (47.2%). See `results/salamence32/RESULTS.md`.
- **Salamence v1.7 beat Metagross v0.3 1,155-870 (57.0% ± 1.9) with open sheets**, and 392-283 in sets. v1.6 had won 55.9%. See `results/metagross22/RESULTS.md`.
- **Salamence v1.7 beat Tyranitar v1.14 1,081-944 (53.4% ± 2.2) with open sheets**, and 376-299 in sets. v1.6 had won 51.8%. See `results/tyranitar40/RESULTS.md`.
- **Salamence v1.7 beat Metagross v0.4 1,509-741 (67.1% ± 2.0) with closed sheets.** v1.6 had won 65.1%. See `results/metagross23/RESULTS.md`.
- **Salamence v1.7 beat Tyranitar v1.14 1,229-1,021 (54.6% ± 2.0) with closed sheets.** v1.6 had won 52.0%. See `results/tyranitar41/RESULTS.md`.

## Dragonite v1.16 against the newest versions, without AMX

Played December 31, 2026: Dragonite v1.16 (`176bfa58`) against Tyranitar v1.14 (`fa6ba893`) and Metagross (v0.4, `ef59aac2`, with closed sheets and v0.3, `54f7c92e`, with open ones):
2,250 games with closed sheets and 2,025 games in sets of three with open sheets for each pair, played like the rounds below. Its matches against Salamence v1.7 are in the section above.

Dragonite v1.16 is v1.14.1 with a new mover: Salamence v1.7's program (`a8775b4b`), which has a new battle network. Unlike v1.15 it leaves every move to that mover. Its own test found it about as strong as v1.14.1 with open sheets too (621-579).

- **Dragonite v1.16 beat Metagross v0.4 1,436-814 (63.8% ± 2.1) with closed sheets.** It did 11.2 points better (± 3.1) than v1.15 did. See `results/metagross20/RESULTS.md`.
- **Dragonite v1.16 and Tyranitar v1.14 are close to level with closed sheets: 1,152-1,098 (Dragonite 51.2% ± 2.1).** It did 6.8 points better (± 3.0) than v1.15 did. See `results/tyranitar38/RESULTS.md`.
- **Dragonite v1.16 beat Tyranitar v1.14 1,102-923 (54.4% ± 1.9) with open sheets**, and 370-305 in sets. It did 3.9 points better (± 2.9) than v1.14.1 did. See `results/tyranitar39/RESULTS.md`.
- **Dragonite v1.16 beat Metagross v0.3 1,178-847 (58.2% ± 2.6) with open sheets**, and 404-271 in sets. v1.14.1 had won 56.0%. See `results/metagross21/RESULTS.md`.

## Tyranitar v1.14 against the newest versions, without AMX

Played December 31, 2026: Tyranitar v1.14 (`fa6ba893`) against Dragonite (v1.14.1, `669ed34f`, with open sheets and v1.15, `30ceec1c`, with closed ones), Salamence v1.6 (`8b0896f8`) and Metagross
(v0.3, `54f7c92e`, with open sheets and v0.4, `ef59aac2`, with closed ones): 2,025 games in sets of three with open sheets and 2,250 games with closed sheets for each pair, played like the two rounds below.

Tyranitar v1.14 is v1.13 with its predictors of ladder players' moves and team previews fitted again on newer games; its search and its judge are v1.13's. Its own tests found it about as strong as v1.13 (48.9% ± 3.5 against it).
With open sheets Metagross v0.4 would play as v0.3 did but for a repair, so v0.3 plays there, as against v1.13.
In all six matches together it did as well as v1.13: from 2.6 points worse to 2.8 better, 0.2 worse on average.

- **Dragonite v1.14.1 and Tyranitar v1.14 are level with open sheets: 1,023-1,002 (Dragonite 50.5% ± 2.0)**, and 336-339 in sets. Tyranitar did as well as v1.13 had (0.2 points better, ± 2.8). See `results/tyranitar36/RESULTS.md`.
- **Salamence v1.6 and Tyranitar v1.14 are close to level with open sheets: 1,048-977 (Salamence 51.8% ± 1.9)**, and 353-322 in sets. Tyranitar did as well as v1.13 had (0.5 points worse, ± 2.9). See `results/tyranitar34/RESULTS.md`.
- **Tyranitar v1.14 beat Metagross v0.3 1,095-930 (Metagross 45.9% ± 2.2) with open sheets**, and 375-300 in sets. Tyranitar did about as well as v1.13 had (1.4 points worse, ± 2.7). See `results/metagross18/RESULTS.md`.
- **Tyranitar v1.14 beat Metagross v0.4 1,342-908 (Metagross 40.4% ± 2.2) with closed sheets.** Tyranitar did 2.8 points better (± 2.8) than v1.13 did, at the edge of chance. See `results/metagross19/RESULTS.md`.
- **Salamence v1.6 did slightly better than Tyranitar v1.14 with closed sheets: 1,171-1,079 (52.0% ± 1.9).** Tyranitar did as well as v1.13 had (0.1 points better, ± 2.7). See `results/tyranitar35/RESULTS.md`.
- **Tyranitar v1.14 beat Dragonite v1.15 1,250-1,000 (Dragonite 44.4% ± 2.1) with closed sheets.** Tyranitar did 2.6 points worse (± 2.6) than v1.13 did, at the edge of chance. See `results/tyranitar37/RESULTS.md`.

## Metagross v0.4 against the newest versions, closed sheets, without AMX

Played December 30 and 31, 2026: Metagross v0.4 (`ef59aac2`) against Dragonite v1.15 (`30ceec1c`), Salamence v1.6 (`8b0896f8`) and Tyranitar v1.13 (`b259b8a7`), 2,250 games with closed sheets for each pair,
played like the round below.

Metagross v0.4 replaced v0.3 on the normal ladder that day. It is v0.3 with a team preview that expects, for half, what ladder opponents tend to bring (`pk=0.5`), and a repair for the move Imprison.
That preview was learned from people on the ladder, so matches between engines may not show what it gains. There are no matches with open sheets: there v0.4 would play as v0.3 did, but for the repair, and the ladder still has v0.2.

- **Salamence v1.6 beat Metagross v0.4 1,464-786 (65.1% ± 1.9) with closed sheets.** v0.4 did 1.8 points worse (± 2.5) than v0.3 did, which is within chance. See `results/metagross16/RESULTS.md`.
- **Tyranitar v1.13 beat Metagross v0.4 1,278-972 (Metagross 43.2% ± 2.0) with closed sheets.** v0.4 did 3.9 points better (± 2.7) than v0.3 did. See `results/metagross17/RESULTS.md`.
- **Dragonite v1.15 did slightly better than Metagross v0.4 with closed sheets: 1,184-1,066 (52.6% ± 2.2).** v0.4 did 1.2 points worse (± 2.9) than v0.3 did, which is within chance. See `results/metagross15/RESULTS.md`.

## Tyranitar v1.13 and Metagross v0.3 against the newest versions, without AMX

Played December 30, 2026: Tyranitar v1.13 (`b259b8a7`) and Metagross v0.3 (`54f7c92e`) against each other, against Dragonite (v1.14.1, `669ed34f`, with open sheets and v1.15, `30ceec1c`, with closed ones) and against
Salamence v1.6 (`8b0896f8`): 2,025 games in sets of three with open sheets and 2,250 games with closed sheets for each pair.

All of it is played without AMX, which the ladder's machine lacks: `SAL_NOTILES` and `MG_NOTILES` turn it off, and Salamence's program stops a preview at 35 searches.
Metagross's preview has no such limit and takes its full 8 s, and these machines are faster than the ladder's. Tyranitar v1.13 is v1.12 with a network of its own that chooses the moves to search; its match settings are v1.12's.
Metagross v0.3 is v0.2 with a memory of returning opponents, for closed sheets only. With open sheets, where the ladder still has v0.2, v0.3 plays without any memory, and its project hasn't tested it there.

- **Salamence v1.6 beat Metagross v0.3 1,132-893 (55.9% ± 2.0) with open sheets**, and 392-283 in sets. See `results/metagross11/RESULTS.md`.
- **Dragonite v1.14.1 beat Metagross v0.3 1,135-890 (56.0% ± 2.3) with open sheets**, and 389-286 in sets. See `results/metagross9/RESULTS.md`.
- **Dragonite v1.14.1 and Tyranitar v1.13 are level with open sheets: 1,027-998 (Dragonite 50.7% ± 2.0)**, and 343-332 in sets. Tyranitar did 3.1 points better (± 2.9) than v1.12 did. See `results/tyranitar32/RESULTS.md`.
- **Salamence v1.6 and Tyranitar v1.13 are level with open sheets: 1,037-988 (Salamence 51.2% ± 2.3)**, and 346-329 in sets. See `results/tyranitar30/RESULTS.md`.
- **Tyranitar v1.13 beat Metagross v0.3 1,124-901 (Metagross 44.5% ± 2.1) with open sheets**, and 389-286 in sets. See `results/metagross13/RESULTS.md`.
- **Salamence v1.6 beat Metagross v0.3 1,424-826 (63.3% ± 2.0) with closed sheets.** See `results/metagross12/RESULTS.md`.
- **Tyranitar v1.13 beat Metagross v0.3 1,365-885 (Metagross 39.3% ± 2.1) with closed sheets.** See `results/metagross14/RESULTS.md`.
- **Dragonite v1.15 and Metagross v0.3 are about level with closed sheets: 1,157-1,093 (Dragonite 51.4% ± 2.4).** Dragonite won 47.6% of rounds 1 to 5 and 55.2% of rounds 6 to 10. See `results/metagross10/RESULTS.md`.
- **Salamence v1.6 did slightly better than Tyranitar v1.13 with closed sheets: 1,174-1,076 (52.2% ± 2.1).** See `results/tyranitar31/RESULTS.md`.
- **Tyranitar v1.13 beat Dragonite v1.15 1,309-941 (Dragonite 41.8% ± 2.1) with closed sheets.** Tyranitar did 3.8 points better (± 3.0) than v1.12 did. See `results/tyranitar33/RESULTS.md`.

## Dragonite v1.15 against Salamence v1.6 and Tyranitar v1.12, without AMX

Played December 29, 2026: Dragonite v1.15 (`30ceec1c`) against Salamence v1.6 (`8b0896f8`) and Tyranitar v1.12 (`fb5280ef`), 2,250 games with closed sheets for each pair, played like the round below.
There are no matches with open sheets, as v1.15 is made for closed ones only: with open sheets v1.14.1 stays the newest.

Dragonite v1.15 keeps v1.14.1's team preview, planned by Salamence v1.6's program with Dragonite's patches, but chooses its battle moves itself again. Its session chose that because those moves do better against what
ladder players really reply (0.63 ± 0.34 points a move). In its own test between engines it lost to v1.14.1 148-252, so it is expected to do worse than v1.14.1 here. `moved` in `games.jsonl` is 1 a game, the team preview. It plays its cautious style, as on the normal ladder; its memory
has the settings of our matches (`mw=0.9/4`), not the ladder's.

- **Salamence v1.6 beat Dragonite v1.15 1,387-863 (Dragonite 38.4% ± 2.2) with closed sheets.** Dragonite did 8.8 points worse (± 2.9) than v1.14.1 did. See `results/salamence31/RESULTS.md`.
- **Tyranitar v1.12 beat Dragonite v1.15 1,224-1,026 (Dragonite 45.6% ± 2.2) with closed sheets.** Dragonite did 8.5 points worse (± 3.0) than v1.14.1 did. See `results/tyranitar29/RESULTS.md`.

## Dragonite v1.14.1 against Salamence v1.6 and Tyranitar v1.12, without AMX

Played December 28 and 29, 2026: Dragonite v1.14.1 (`669ed34f`) against Salamence v1.6 (`8b0896f8`) and Tyranitar v1.12 (`fb5280ef`), played like the rounds below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets for each pair.

Dragonite v1.14.1 replaces v1.14 for machines without AMX, such as the ladder's. Salamence v1.6's program, with Dragonite's patch, chooses its battle moves and team preview. Salamence v1.6 is v1.5 for such machines, with two repairs.
So AMX is turned off here (`SAL_NOTILES=1`) and both stop a preview at 35 searches, a little under what the ladder's machine usually manages (`preview` in `games.jsonl`). Battle moves still go by the clock, and these machines are faster than
the ladder's. The results are for play without AMX: don't put them beside the rounds below without saying so.

- **Dragonite v1.14.1 and Salamence v1.6 were level, 1,006-1,019 (49.7% ± 2.2), with open sheets.** See `results/salamence29/RESULTS.md`.
- **Salamence v1.6 beat Dragonite v1.14.1 1,188-1,062 (Dragonite 47.2% ± 1.7) with closed sheets.** See `results/salamence30/RESULTS.md`.
- **Dragonite v1.14.1 beat Tyranitar v1.12 1,090-935 (53.8% ± 2.1) with open sheets.** See `results/tyranitar27/RESULTS.md`.
- **Dragonite v1.14.1 beat Tyranitar v1.12 1,217-1,033 (54.1% ± 2.1) with closed sheets.** See `results/tyranitar28/RESULTS.md`.

## Dragonite v1.14 against Salamence v1.5 and Tyranitar v1.12

Played December 28 and 29, 2026: Dragonite v1.14 (`57d75356`) against Salamence v1.5 (`79534031`) and Tyranitar v1.12 (`fb5280ef`), played exactly like the rounds below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets for each pair.

In these matches Salamence v1.5's program chooses all of Dragonite v1.14's battle moves and its team preview, with a patch of Dragonite's: 0.3 of a network trained on our ladder games is mixed into the preview
(`engine/patches/salamence_v15_look.patch`). The memory of opponents is Dragonite's own, so against Salamence v1.5 it plays a close relative. Its book of openings is left out, as for v1.13.
Its own tests against v1.13 had it ahead with closed sheets (554-446) and level with open ones (199-201). `moved` in `games.jsonl` counts the choices, team preview included.
The machines of these matches have AMX, a processor feature Salamence's program needs to be fast. The ladder's machine doesn't: there v1.14's preview gets far fewer searches (a median of 17.5 in 8 s), so these matches show
it at its best, not as it would play on the ladder.

- **Dragonite v1.14 and Salamence v1.5 were level, 1,016-1,009 (50.2% ± 2.0), with open sheets.** Dragonite did 4.9 points better (± 2.9) than v1.13 did. See `results/salamence27/RESULTS.md`.
- **Dragonite v1.14 beat Tyranitar v1.12 1,112-913 (54.9% ± 2.0) with open sheets.** Dragonite did 4.5 points better (± 2.8) than v1.13 did, and about as well as Salamence v1.5. See `results/tyranitar25/RESULTS.md`.
- **Salamence v1.5 beat Dragonite v1.14 1,171-1,079 (Dragonite 48.0% ± 1.8) with closed sheets.** Dragonite did 3.2 points better (± 3.0) than v1.13 did. See `results/salamence28/RESULTS.md`.
- **Dragonite v1.14 beat Tyranitar v1.12 1,244-1,006 (55.3% ± 2.2) with closed sheets.** Dragonite did 3.0 points better (± 2.8) than v1.13 did. See `results/tyranitar26/RESULTS.md`.

## Dragonite v1.13, Salamence v1.5 and Tyranitar v1.12

Played December 28, 2026: Dragonite v1.13 (`c3614310`), Salamence v1.5 (`79534031`) and Tyranitar v1.12 (`fb5280ef`) against each other, played exactly like the rounds below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets for each pair.

Dragonite v1.13 is Dragonite's team preview and memory with Salamence v1.4's moves: every move in battle is chosen by Salamence v1.4's program (`moved` in `games.jsonl` counts them), so against Salamence v1.5 it plays a close relative.
Salamence v1.5 has new networks for the battle and for team preview. It isn't on the ladder, as its preview is too slow on the ladder's machine; the machines of these matches have the processor it needs. Its own tests had it
level with v1.4 on Showdown (+1.5 points, -2.0 to +5.0). Tyranitar's settings are those of the round below.

- **Salamence v1.5 beat Dragonite v1.13 1,108-917 (54.7% ± 2.0) with open sheets**, a smaller gap than between v1.4 and v1.12 (4.8 points, ± 2.9). See `results/salamence25/RESULTS.md`.
- **Dragonite v1.13 and Tyranitar v1.12 were level, 1,021-1,004 (50.4% ± 2.3), with open sheets.** Dragonite did 8.1 points better (± 2.8) than v1.12 did. See `results/tyranitar21/RESULTS.md`.
- **Salamence v1.5 beat Tyranitar v1.12 1,138-887 (56.2% ± 2.3) with open sheets.** Salamence did 4.6 points better (± 2.9) than v1.4 did. See `results/tyranitar23/RESULTS.md`.
- **Salamence v1.5 beat Dragonite v1.13 1,243-1,007 (55.2% ± 2.2) with closed sheets**, a much smaller gap than between v1.4 and v1.12 (9.3 points, ± 2.8). See `results/salamence26/RESULTS.md`.
- **Dragonite v1.13 came out slightly ahead of Tyranitar v1.12, 1,176-1,074 (52.3% ± 2.0), with closed sheets.** Dragonite did 8.9 points better (± 2.9) than v1.12 did. See `results/tyranitar22/RESULTS.md`.
- **Salamence v1.5 beat Tyranitar v1.12 1,294-956 (57.5% ± 2.2) with closed sheets.** Salamence did 2.4 points better than v1.4 did, which is within chance (± 3.0). See `results/tyranitar24/RESULTS.md`.

## Tyranitar v1.12, Dragonite v1.12 and Salamence v1.4

Played December 27 and 28, 2026: Tyranitar v1.12 (`fb5280ef`), Dragonite v1.12 (`c4dcef45`) and Salamence v1.4 (`a2f16218`) against each other, played exactly like the rounds below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets for each pair.

Tyranitar v1.12 plays with exactly v1.11's match settings. Its changes are made for the ladder, and its session expects no gain against engines. Dragonite v1.12 mostly changes team preview: its race is played
by Salamence's policy, and a network trained on our ladder games has a say. Its book of openings for two ladder teams is left out, as none of our 15 teams is in it. Its session expects little of the gap to Salamence to close.
- **Salamence v1.4 beat Dragonite v1.12 1,206-819 (59.6% ± 2.3) with open sheets**, 426-249 in sets (63.1% ± 3.8). Dragonite did as well as v1.9 (-0.1 points ± 2.8). See `results/salamence23/RESULTS.md`.
- **Tyranitar v1.12 beat Dragonite v1.12 1,168-857 (57.7% ± 2.1) with open sheets**, 406-269 in sets (60.1% ± 3.3). The gap is the same as between v1.11 and v1.9 (± 2.8 points). See `results/tyranitar17/RESULTS.md`.
- **Salamence v1.4 and Tyranitar v1.12 are about level with open sheets: 1,044-981** (51.6% ± 2.2 for Salamence), 348-327 in sets. Tyranitar did about as well as v1.11 (1.1 points fewer, ± 2.9). See `results/tyranitar18/RESULTS.md`.
- **Salamence v1.4 beat Dragonite v1.12 1,453-797 (64.6% ± 2.1) with closed sheets.** Dragonite did no better than v1.9 (1.8 points fewer, ± 2.8). See `results/salamence24/RESULTS.md`.
- **Tyranitar v1.12 beat Dragonite v1.12 1,275-975 (56.7% ± 2.3) with closed sheets.** The gap is about the same as between v1.11 and v1.9 (0.8 points smaller, ± 2.9). See `results/tyranitar19/RESULTS.md`.
- **Salamence v1.4 beat Tyranitar v1.12 1,241-1,009 (55.2% ± 2.2) with closed sheets.** Tyranitar did about as well as v1.11 (1.3 points fewer, ± 2.9). See `results/tyranitar20/RESULTS.md`.

## Tyranitar v1.11 against Dragonite v1.9 and Salamence v1.4

Played December 27, 2026: Tyranitar v1.11 (`61d36946`) against the newest versions of the other two, played exactly like the rounds below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets against each. Dragonite v1.9 against Salamence v1.4 is two rounds below.

Tyranitar v1.11 always plays the action it thinks likeliest to be best, doesn't count on its predictions of the opponent during turns (on the ladder it still does), judges positions with a larger network and
finishes a turn correctly after a switch in the middle of it. It beat v1.10 888-712 in its own test. It plays through the harness of its own commit, as its session asked; v1.10 played through v1.9's, so a
difference from v1.10's results may come partly from the newer harness.
- **Tyranitar v1.11 beat Dragonite v1.9 1,170-855 (57.8% ± 2.3) with open sheets**, 403-272 in sets (59.7% ± 3.7). It did 3.1 points better (± 2.9) than v1.10. See `results/tyranitar13/RESULTS.md`.
- **Salamence v1.4 and Tyranitar v1.11 are level with open sheets: 1,021-1,004** (50.4% ± 2.2 for Salamence), 330-345 in sets. Tyranitar did 4.5 points better (± 2.8) than v1.10. See `results/tyranitar14/RESULTS.md`.
- **Tyranitar v1.11 beat Dragonite v1.9 1,292-958 (57.4% ± 2.4) with closed sheets.** It did 5.7 points better (± 3.0) than v1.10. See `results/tyranitar15/RESULTS.md`.
- **Salamence v1.4 beat Tyranitar v1.11 1,212-1,038 (53.9% ± 1.9) with closed sheets.** Tyranitar did 6.1 points better (± 2.3) than v1.10. See `results/tyranitar16/RESULTS.md`.

## Metagross v0.2 against Dragonite v1.9, Salamence v1.4 and Tyranitar v1.10

Played December 26 and 27, 2026: Metagross v0.2 (`7c52c5f2`) against the newest version of each other engine, played exactly like the rounds below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets against each. Tyranitar v1.11 (`61d36946`) came out while they played, so Metagross also played it on December 27
(`metagross7` with open sheets, `metagross8` with closed ones).

Metagross is a fourth engine written from scratch. It is a candidate: it never took its final test, and its development stopped on December 26. It keeps no memory of its opponents, while the
other three remember it, for a set with open sheets and for the whole match with closed ones. It always plays the move it thinks likeliest to be best. With closed sheets it guesses hidden sets from a book of real
teams, here the one all engines get, without our 15 teams. Its own tests were against Dragonite v1.8, Tyranitar v1.8 and Salamence v1.1.
- **Metagross v0.2 beat Tyranitar v1.10 1,099-926 (54.3% ± 2.1) with open sheets**, 378-297 in sets (56.0% ± 3.3). See `results/metagross3/RESULTS.md`.
- **Metagross v0.2 beat Dragonite v1.9 1,130-895 (55.8% ± 2.4) with open sheets**, 388-287 in sets (57.5% ± 3.9). See `results/metagross1/RESULTS.md`.
- **Salamence v1.4 beat Metagross v0.2 1,069-956 (52.8% ± 2.3) with open sheets**, 375-300 in sets (55.6% ± 3.5). The lead is small and may not hold for other teams. See `results/metagross2/RESULTS.md`.
- **Salamence v1.4 beat Metagross v0.2 1,521-729 (67.6% ± 2.4) with closed sheets.** See `results/metagross5/RESULTS.md`.
- **Tyranitar v1.10 beat Metagross v0.2 1,282-968 (57.0% ± 2.2) with closed sheets**, the other way round from open sheets. See `results/metagross6/RESULTS.md`.
- **Dragonite v1.9 beat Metagross v0.2 1,329-921 (59.1% ± 2.6) with closed sheets**, the other way round from open sheets. See `results/metagross4/RESULTS.md`.

With closed sheets Metagross v0.2 did 11 to 15 points worse against each opponent than with open ones. Why wasn't tested: hidden sets, its opponents' longer memories and other settings all change at once.
- **Tyranitar v1.11 and Metagross v0.2 are about level with open sheets: 1,038-987** (51.3% ± 2.0 for Tyranitar), 347-328 in sets. Tyranitar did 5.5 points better (± 2.5) than v1.10. See `results/metagross7/RESULTS.md`.
- **Tyranitar v1.11 beat Metagross v0.2 1,414-836 (62.8% ± 2.1) with closed sheets.** It did 5.9 points better (± 2.6) than v1.10. See `results/metagross8/RESULTS.md`.

## Salamence v1.4 against Dragonite v1.9 and Tyranitar v1.10

Played December 26, 2026: Salamence v1.4 (`a2f16218`) against the newest versions of the other two, played exactly like the round below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets against each. Dragonite v1.9 against Tyranitar v1.10 is in that round.

Salamence v1.4 leans on networks and habits learned from public ladder games: what ladder opponents choose (new in v1.3) and what they bring (new in v1.4). In its own tests
both were level with v1.2 against engines; the changes are made for people. Version 1.3 wasn't matched here, as v1.4 followed within hours. The memory it shares with the
other bots on the ladder is left out: every memory starts empty.

Our own bots are one side of every ladder game v1.4 learned from. By its session's account the models were trained only on the opponents' choices, and none of those opponents was
one of our accounts, so they weren't shown Dragonite's or Tyranitar's choices. 14,371 of the 17,446 games were against other people's bots, which may be why the models suit engine
opponents (not tested). They also saw how opponents answered our ladder teams. In its session's matches on teams new to it, v1.4 won 60.3% against Dragonite v1.9 and 58.8% against Tyranitar
v1.10 (600 games each), close to the closed-sheet results here.
- **Salamence v1.4 beat Tyranitar v1.10 1,112-913 (54.9% ± 2.1) with open sheets**, 378-297 in sets (56.0% ± 3.7). That is level with v1.2 (1.2 points fewer, ± 2.7). See `results/salamence20/RESULTS.md`.
- **Salamence v1.4 beat Dragonite v1.9 1,204-821 (59.5% ± 2.1) with open sheets**, 429-246 in sets (63.6% ± 3.6). It did 3.0 points better (± 2.7) than v1.2. See `results/salamence19/RESULTS.md`.
- **Salamence v1.4 beat Tyranitar v1.10 1,349-901 (60.0% ± 2.0) with closed sheets.** It did 4.8 points better (± 2.7) than v1.2, more in the first half of the match than in the second. See `results/salamence22/RESULTS.md`.
- **Salamence v1.4 beat Dragonite v1.9 1,412-838 (62.8% ± 2.4) with closed sheets.** It did 6.7 points better (± 2.8) than v1.2. See `results/salamence21/RESULTS.md`.

## Dragonite v1.9, Tyranitar v1.10 and Salamence v1.2

Played December 26, 2026: the newest version of each engine at its start, Dragonite `1d1c9eba`, Tyranitar `c1970a17` and Salamence `97528904`, played exactly like the
rounds below. Open sheets: 675 sets of three, 2,025 games a match. Closed sheets: 10 games of every pairing, 2,250 games a match.

Dragonite v1.9 mends what the engine is told of the battle and remembers what a game showed of an opponent's stat points; its own test against v1.8 was level (50.9% ± 2.3).
What it learns from the other bots' games on the ladder is left out here: every memory starts empty. Tyranitar v1.10 judges positions with a network taught by the results of quick
games; it beat v1.9 849-751 in its own test. Its program plays through v1.9's harness, as in that test: the harness of its commit has Dragonite v1.9's changes, which aren't its own.

- **Tyranitar v1.10 beat Dragonite v1.9 1,107-918 (54.7% ± 2.2) with open sheets**, 383-292 in sets (56.7% ± 3.3). That is level with the versions before them (0.9 points, ± 3.0). See `results/tyranitar11/RESULTS.md`.
- **Salamence v1.2 beat Dragonite v1.9 1,144-881 (56.5% ± 2.1) with open sheets**, 395-280 in sets (58.5% ± 3.2). Dragonite did 2.6 points better (± 2.5) than v1.8 did. See `results/salamence15/RESULTS.md`.
- **Salamence v1.2 beat Tyranitar v1.10 1,137-888 (56.1% ± 2.3) with open sheets**, 403-272 in sets (59.7% ± 3.7). Tyranitar did 2.5 points better (± 2.8) than v1.9 did. See `results/salamence16/RESULTS.md`.
- **Dragonite v1.9 and Tyranitar v1.10 are about level with closed sheets**: Tyranitar won 1,163-1,087 (51.7% ± 2.3), against 52.8% for the versions before them. See `results/tyranitar12/RESULTS.md`.
- **Salamence v1.2 beat Tyranitar v1.10 1,242-1,008 (55.2% ± 2.1) with closed sheets.** Tyranitar did 2.1 points better (± 2.8) than v1.9 did. See `results/salamence18/RESULTS.md`.
- **Salamence v1.2 beat Dragonite v1.9 1,262-988 (56.1% ± 2.3) with closed sheets.** Dragonite did 4.1 points better (± 2.8) than v1.8 did. See `results/salamence17/RESULTS.md`.

## Salamence v1.2 against Dragonite v1.8 and Tyranitar v1.9

Played December 25 and 26, 2026: Salamence v1.2 (`97528904`) against the newest versions of the other two, played exactly like the round below:
2,025 games in sets of three with open sheets and 2,250 games with closed sheets against each. Dragonite v1.8 against Tyranitar v1.9 is in that round.

Salamence v1.2 is the first Salamence that remembers its opponents: what they led, brought and showed, and how its own plans did. It also guesses hidden sets better
and learns more from its search at team preview. In its own test it won 719 of 1,200 games against Dragonite v1.7 and Tyranitar v1.6, v1.1 660 of the same games. Its settings for
open sheets are untuned: the memory settings the other two use there.

- **Salamence v1.2 beat Tyranitar v1.9 1,188-837 (58.7% ± 2.1) with open sheets**, 416-259 in sets (61.6% ± 3.5). Salamence did 5.3 points better (± 2.5) than v1.1 against the same Tyranitar. See `results/salamence12/RESULTS.md`.
- **Salamence v1.2 beat Dragonite v1.8 1,196-829 (59.1% ± 2.0) with open sheets**, 419-256 in sets (62.1% ± 3.6). Salamence did 3.3 points better (± 2.7) than v1.1 against the same Dragonite. See `results/salamence11/RESULTS.md`.
- **Salamence v1.2 beat Tyranitar v1.9 1,289-961 (57.3% ± 2.0) with closed sheets**. Salamence did 9.6 points better (± 3.2) than v1.1 against the same Tyranitar. See `results/salamence14/RESULTS.md`.
- **Salamence v1.2 beat Dragonite v1.8 1,354-896 (60.2% ± 2.3) with closed sheets**. Salamence did 12.3 points better (± 3.2) than v1.1 against the same Dragonite. See `results/salamence13/RESULTS.md`.

## Dragonite v1.8, Tyranitar v1.9 and Salamence v1.1

Played December 25, 2026: the newest version of each engine, Dragonite `47d7aeb9`, Tyranitar `a47ea9f0` and Salamence `58886938`, played exactly like
the two rounds below. Open sheets: 675 sets of three, 2,025 games a match. Closed sheets: 10 games of every pairing, 2,250 games a match.

Tyranitar v1.9 judges positions with a new network, taught largely by Salamence's. Salamence v1.1 corrects the length of sleep and four damage
estimates; its own tests show no gain in strength over v1.0.

- **Tyranitar v1.9 beat Dragonite v1.8 1,089-936 (53.8% ± 2.2) with open sheets**, 374-301 in sets (55.4% ± 3.4). Dragonite did 6.9 points worse (± 3.1) than against v1.8. See `results/tyranitar9/RESULTS.md`.
- **Salamence v1.1 beat Tyranitar v1.9 1,081-944 (53.4% ± 2.4) with open sheets**, 367-308 in sets (54.4% ± 4.0). The older pair, v1.0 and v1.8, gave Salamence 59.4%. See `results/salamence8/RESULTS.md`.
- **Salamence v1.1 beat Dragonite v1.8 1,130-895 (55.8% ± 2.5) with open sheets**, 393-282 in sets (58.2% ± 3.8), about the same as v1.0's 57.2%. See `results/salamence7/RESULTS.md`.
- **Tyranitar v1.9 beat Dragonite v1.8 1,189-1,061 (52.8% ± 2.3) with closed sheets**. Dragonite did 5.6 points worse (± 2.8) than against v1.8. See `results/tyranitar10/RESULTS.md`.
- **Tyranitar v1.9 beat Salamence v1.1 1,176-1,074 (52.3% ± 2.9) with closed sheets**, just within the error. They were level in rounds 1 to 5; Tyranitar's memory made the difference after that. See `results/salamence10/RESULTS.md`.
- **Dragonite v1.8 beat Salamence v1.1 1,172-1,078 (52.1% ± 2.8) with closed sheets**, inside the error and about the same as against v1.0 (53.1%). See `results/salamence9/RESULTS.md`.

## Dragonite v1.8, Tyranitar v1.8 and Salamence v1.0 with closed team sheets

Played December 24 and 25, 2026: every ordered pairing of the 15 teams, 10 games each (2,250 games a match), played like the earlier matches under
ladder conditions, with the settings each version has on the normal ladder.

With closed sheets Dragonite v1.8 is meant to play like v1.7, and Tyranitar v1.8 is v1.7 with a new Team S, which isn't among our 15 teams. So the two matches
against Salamence repeat pairs of players already matched below, and their games can be counted together. Dragonite v1.8 against Tyranitar v1.8 was new:
the closest before it was v1.7 against v1.5.

- **Dragonite v1.8 beat Salamence v1.0 1,195-1,055 (53.1% ± 2.8)**; with v1.7's run 2,330-2,170, 51.8% ± 2.0. See `results/salamence5/RESULTS.md`.
- **Dragonite v1.8 beat Tyranitar v1.8 1,186-1,064 (52.7% ± 2.1)**; see `results/tyranitar8/RESULTS.md`.
- **Salamence v1.0 and Tyranitar v1.8 are level, 1,141-1,109 (50.7% ± 2.4)**; with v1.7's run 2,360-2,140 for Salamence, 52.4% ± 1.7. See `results/salamence6/RESULTS.md`.

## Dragonite v1.8, Tyranitar v1.8 and Salamence v1.0 in sets of three

Played December 24 and 25, 2026. Dragonite v1.8 (`47d7aeb9`) and Tyranitar v1.8 (`dd989051`) improve best-of-three play with open team sheets, and with
hidden teams are meant to play like the versions already matched below. So these matches use the best-of-three ladder's rules: each side sees the other's
items, moves and natures, and remembers the earlier games of the set (Salamence remembers nothing).

- Every ordered pairing of the 15 teams, 3 sets each: 675 sets, 2,025 games. All three games of a set are played, whatever the score.
- Both players have a new name each set, so nothing is remembered from one set to the next.
- `ladder/match.js` with `SETS=3`; the settings are in each match's `run.sh`.
- **Salamence v1.0 beat Tyranitar v1.8 1,203-822 (59.4% ± 2.3), 422-253 in sets (62.5% ± 3.6)**; see `results/salamence4/RESULTS.md`.
- **Salamence v1.0 beat Dragonite v1.8 1,158-867 (57.2% ± 2.3), 405-270 in sets (60.0% ± 3.4)**; see `results/salamence3/RESULTS.md`.
- **Dragonite v1.8 beat Tyranitar v1.8 1,076-949 (53.1% ± 2.1), 373-302 in sets (55.3% ± 3.8)**; see `results/tyranitar7/RESULTS.md`.

## Salamence v1.0 against Tyranitar v1.7

**Salamence won 1,219-1,031 (54.2% ± 2.4)**; see `results/salamence2/RESULTS.md`.

Salamence `c25e1e54` against Tyranitar `9347bdc0`, with the same teams, order and sides as the matches below, Salamence in Dragonite's seat.
Tyranitar has its ladder setting for unknown players (`TYR_TRUST`) and remembers earlier games; Salamence keeps nothing. With hidden teams v1.7
plays like v1.5.

## Dragonite v1.7 against Salamence v1.0

**Dragonite won 1,135-1,115 (50.4% ± 2.7)**: level; see `results/salamence1/RESULTS.md`.

Dragonite `6a9105eb` against Salamence `c25e1e54`, with the same teams, order and sides as the matches against Tyranitar below. Salamence's
engine is built for the processor it plays on and needs one with AMX to be at full strength (`salamence/docs/HANDOFF.md`).

- Dragonite remembers earlier games, Salamence keeps nothing. Salamence's models of other engines stay off.
- The two do well with quite different teams, so the result depends on the teams more than in the other matches.

## Dragonite v1.7 against Tyranitar v1.5

**Dragonite won 1,172-1,078 (52.1% ± 2.3)**, which can still be chance; see `results/tyranitar6/RESULTS.md`.

The games of v1.7 against v1.4 below, with Tyranitar `fcac2454`: same teams, order, sides and opponent. Tyranitar v1.5 did 1.6 points better than
v1.4 (± 2.9), so it isn't shown to be stronger.

## Dragonite v1.7 against Tyranitar v1.4

**Dragonite won 1,209-1,041 (53.7% ± 2.0)**; see `results/tyranitar4/RESULTS.md`.

Dragonite `6a9105eb` against Tyranitar `2f1f2624`, played like v1.6 against v1.3 below (`results/tyranitar4/run.sh`).

- **Both remember**: the other side's sets, picks and leads, and how their own plans did. Each starts with nothing, so round 1 is close to a
  match without memory and later rounds show what remembering adds.
- Each side meets every team 70 to 80 times, far more often than on the ladder, so the total counts memory for more than it is worth there.

## Dragonite v1.6 against Tyranitar v1.4

**Tyranitar won 1,200-1,050 (Dragonite 46.7% ± 2.2)**; see `results/tyranitar5/RESULTS.md`.

The games of v1.7 against v1.4 above, with Dragonite `14e7b1fa`: same teams, order, sides and opponent. **v1.7 won 7.1 points more (± 2.8)**.

## Dragonite v1.6 against Tyranitar v1.3

**Dragonite won 1,241-1,009 (55.2% ± 2.4)**; see `results/tyranitar3/RESULTS.md`.

Each side's newest version on December 23, 2026: Dragonite `14e7b1fa`, Tyranitar `f5af5501`. Played as on the ladder, like v1.5 against v1.4
below: Showdown's simulator, hidden teams, 2 s a move. `results/tyranitar3/run.sh` has the settings.

- Both guess hidden sets from the same file of real teams, without our own 15. At team preview Dragonite takes 8 s, Tyranitar 7.5 s.
- **Dragonite learns during the match**, about the opponent (`mem=`) and from its own earlier games in a pairing (`own`), so its early and
  late rounds can differ. Its memory lasts all ten rounds, one for each half of Tyranitar's teams. Tyranitar keeps none.
- Tyranitar has studied the choices of older Dragonites, not of v1.6. Dragonite hasn't studied Tyranitar's.

## Dragonite v1.5 against Tyranitar v1.1

**Tyranitar won 1,346-904 (Dragonite 40.2% ± 2.2)**; see `results/tyranitar2/RESULTS.md`.

Tyranitar v1.1 (`28d4b24f`, the first with a search; `tyranitar/docs/PLAYER.md`) against v1.5 (`059d7bc3`) in the match program below, with
every team, spread and pick visible to both, 2 s a move each. `results/tyranitar2/run.sh` has the settings.

- This Tyranitar can't guess hidden sets, so this can't be played as on the ladder. v1.5's set guesses and memory have
  nothing to do here; what is left of it is the longer preview.
- Tyranitar learned to predict from 7,421 of Dragonite's own decisions. Dragonite hasn't studied it back.
- At team preview Dragonite takes 8 s and Tyranitar 2.4 s.
- The networks are also given by environment (`run.sh`): at this commit the spec's `m=` and `hm=` don't reach team preview.

## Dragonite v1.5 against v1.4

**v1.5 won 1,184-1,066 (52.6% ± 1.9)**; see `results/v15/RESULTS.md`.

v1.5's gains are in how it handles what it can't see: a longer team preview, set guesses, and memory of opponents. So this
match is played as on the ladder, unlike the one below.

- **Referee:** Pokémon Showdown (`6b6a5c7b`), Regulation M-D, through `engine/harness/battle.js`.
- **Players:** v1.5 at `059d7bc3` and v1.4 at `d26eae8d`, each from its own checkout with its own harness, network files
  and ladder settings (`results/v15/run.sh`): 2 s a move for both, at team preview 8 s for v1.5 and 2.4 s for v1.4.
- **Closed sheets:** neither sees the other's sets, spreads or picks. v1.5 guesses sets from a file of real teams; our own
  15 are taken out of it, or it would look them up.
- **Memory:** 10 blocks of 225 games, each every ordered pairing once in a shuffled order. Both start a block remembering
  nothing and meet each team 15 times in it, on both sides equally often. v1.5 is player 1 in every other block.

`setup.sh` builds all of this on a new machine. `ladder/match.js` plays a block and carries on after a stop, memories included. `live.sh` updates a running
match's page every five minutes.

## Dragonite v1.4 against Tyranitar v1.0

Between the repository's two engines.

- **Referee:** `engine/`'s simulator, the one tested game by game against Showdown.
- **Dragonite:** the search player of `engine/` (`arena`'s player spec), with its ladder settings.
- **Tyranitar:** the pilot inside `tyranitar/` (`pilot::choose`, team preview from `bring::scout`). Tyranitar is a spread
  tuner; this pilot plays its test games and was never built to be a ladder player. `src/convert.rs` hands it each position.
- **Even terms:** both see both full teams, spreads and picks included; both play the same pastes; each pairing alternates who
  is player 1. Neither has an opponent memory. They don't think equally long: Dragonite takes about 2 s a move, Tyranitar
  about 1 ms.

Read a result with these in mind (the first three are from Dragonite's session):

- Dragonite searches with the simulator that referees, so any rule that simulator gets wrong favours Dragonite.
- `hp=0.9` makes Dragonite expect a human-like opponent, which is tuned for the ladder and costs it a little here; `ad`
  corrects for it during a game.
- Its team preview used the repository's default networks, not v1.4's: the spec's `m=` and `hm=` don't reach it at this commit.
  Found after the match; what it cost Dragonite wasn't measured.
- Ten games say little about one pairing (about ±30 points). The total over all pairings is the result.
- Open teams and no memory of opponents aren't ladder conditions.

```bash
cd versus && cargo build --release && ./teams.sh > teams.txt
```

```bash
./target/release/versus teams.txt games.jsonl games=10 dragonite=search:2000:hp=0.9:p=2400:te=5:ad:max:m=../engine/data/candidates/vnet_v14.json:hm=../engine/data/candidates/human_policy_v14.json
```

```bash
python3 report.py games.jsonl > RESULTS.md
```

A stopped run carries on where it left off. `only=I,J log=1` plays one pairing (numbered from 0) and keeps every choice.

### Watching the games

The runner also saves each game's replay (the simulator's log and the full state after every step) next to the games file, as
`GAMES.replays.jsonl`, and Dragonite's estimate of its result each turn (`eval`). `viz/` turns them into a page: dozens of
games at once as evaluation bars with the record in the middle, and any game played back move by move.

```bash
python3 viz/export.py GAMES.jsonl OUTDIR --planned 2250
```

```bash
python3 -m http.server -d OUTDIR 8000
```

The bars are Dragonite's own opinion, not a neutral one. The sprites come from Pokémon Showdown and are not kept in the repository.
Recording changes nothing in the games: 225 games against `greedy` were identical with and without it.

### The match of December 22, 2026

`results/` holds it: `teams.txt` (the 15 teams on `main` that day), `run.sh` (the exact settings), `games.jsonl` (one line a game).
Dragonite is v1.4 (`d26eae8d`), Tyranitar `3b5b5abc` with the setting its own session measured as its best (`width=12:200:0`,
5,000 preview games). **Dragonite won 1,507-743 (67.0% ± 1.9)**; see `results/RESULTS.md`. 225 pairings, 10 games each, same spreads on both sides. Tyranitar is built to tune spreads; its pilot
looks one turn ahead and takes about 10 ms a move against Dragonite's 2 s, so this measures the two pilots, not Tyranitar's spreads.
