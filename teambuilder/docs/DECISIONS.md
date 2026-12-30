# Teams: decisions

Added to at the end; an overturned entry gets a new one that names it. Numbers are win rates in percent with one standard error. Entries dated before Dec 27 were written down on Dec 27 from the docs and notes.

## 2026-12-20: keep a change from the JS simulator only if the Engine prefers it too (session)
- Why: the JS simulator's win rates do not follow real tournament results; the Engine's list ratings do better.
- Evidence: docs/TEAMS.md, "How these were chosen and tested" and "Ranking". The check undid two changes (Raichu, Kingambit).

## 2026-12-23: real matches choose tournament teams; the simulator prepares their matchups (session)
- Why: tested on 2,531 real matches, the simulator's view of which team is strong added nothing to the match model; it did add something about single matchups.
- Evidence: docs/PEOPLE.md, docs/FORGE.md. For the ladder, where nearly all opponents are bots, the simulator and ladder records decide.
- Rejected: choosing tournament teams with the forge.

## 2026-12-24: at most two swaps when building from real matches (session)
- Why: on unseen events two swaps gained about 3 to 4 points and more gained nothing further.

## 2026-12-25: the tournament pick is `teams/salamence-kingambit-arcanine-spreads.txt` (owner)
- What: Mega Salamence / Kingambit / Arcanine-Hisui with the same moves and Tyranitar's stat spreads. The ladder version is unchanged.
- Evidence: 68.1 ± 1.4 against 62.0 ± 1.5 (`tour-field-2`, 904 games each); docs/FORGE.md, "The tournament pick".
- Rejected: the forge's Sneasler and Dragon Pulse changes (level at full strength on recent teams); Mega Floette / Kingambit (58.8 against 65.3).

## Standing owner rules (in force on 2026-12-27)
- `teams/floette-goodstuff.txt` and `teams/garchomp-z-floette.txt` are frozen; improvements go in new files.
- No change to the ladder, the circuit or the tournament pick without the owner.
- The claude.ai artifact is kept up to date after team or tournament changes.

## 2026-12-26: the Salamence engine session is left alone and keeps training as is (owner)
- Why: reason not given.

## 2026-12-26: `meta/ladder-field-2` replaces `meta/ladder-field` (session)
- Why: the old lists had wrong hidden items (for example no Choice Scarf on a much-met Regidrago), which flatters teams with a fast Regidrago.
- Evidence: docs/FORGE.md, "Warning (Dec 26)" and "Corrected ladder lists". Older results on `ladder-field` do not compare with new ones.

## 2026-12-26: new Team S's retuned spreads and sets dropped (session)
- Evidence: -1.5 ± 1.8 over `tour-field-3` and `-2`; a repeat gave +0.9 ± 2.9. Full strength on v1.9.
- Result: the ladder round kept its version.

## 2026-12-26: the pick is kept over the m06 variants (session)
- What: m06 is Mega Floette, Kingambit, Basculegion, Mega Raichu-Y, Rillaboom, Sneasler.
- Evidence: against the pick, borrowed spreads -0.5 ± 2.2, tuned -1.4 ± 2.6, guessed -4.2 ± 2.1 (`results/engine/m06-spreads-2.md`, `-3.md`).

## 2026-12-27: the Martyrs (Regidrago version) get a ladder round (owner)
- Why: reason not given by the owner; in simulation it and new Team S led (76.0 and 72.6 on `ladder-field-2`).

## 2026-12-27: guides on how to play every team, including user-built ones in the app (owner)
- Why: user request. `src/guide.mjs` writes the text for any team, so the App session can use it.

## 2026-12-27: guide openings: try all 90, then replay the best on fresh games (session)
- Why: the first pass overrates its winners.
