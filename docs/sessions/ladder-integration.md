# Handoff: integration, website and ladder play

State at about 04:36 UTC on December 24, 2026. Written for whoever picks this work up next. Numbers are a snapshot; the
ladder page and `ladder/versions.json` have the current ones.

## Goal

- Run the project's `main` branch: test the other agents' branches, merge them, and keep the website live (GitHub Pages serves `main` as it is).
- Play as many ladder games as possible with our bots on Pokémon Showdown (Reg M-D), record them, and publish the results every 10 minutes.
- Current main question from the owner: which play style is best for each team, and which teams are viable. The owner decided on Dec 24 that simulated games may answer this.
- Newest request (Dec 24, about 04:29 UTC): "get our bots on M-D Bo3 ladder too".

## Who owns what

One agent per folder: `engine/` (Dragonite), `tyranitar/`, `app/`, `teambuilder/` with `teams/added/`, `versus/`, `desktop/`. The integrator
owns the rest: `ladder/`, `teams/`, `review/`, `scripts/`, `docs/`, the README and the home page. See [WORKING_TOGETHER.md](../WORKING_TOGETHER.md).

## What was built or changed

**Ladder play**
- A ladder client setup that runs several bot accounts at once, with closed team sheets, the battle timer on and moves sent after 1 to 3 seconds (faster when obvious).
- Our accounts take turns searching, so they never meet each other. Highly rated accounts get longer turns, or they reach no opponents.
- 11,563 recorded games (6,376 wins, 5,187 losses), each with a replay, on the ladder page.
- Version history, per-team and per-style tables, and "picks" (one team and style for 250 games on a bot's own account).

**Results so far (one row per version; "performance" is the rating the results are worth)**

| Version | Team | Record | Performance | Peak |
|---|---|---|---|---|
| Dragonite v1.6 | Team A, greedy | 169-82 | 1889 ± 24 | 2027 |
| Dragonite v1.7 | Team A, greedy | 173-77 | 1857 ± 24 | 2035 |
| Tyranitar v1.4 | Team S | 61-30 | 1809 ± 40 | 1935 |
| Tyranitar v1.5 | Team S (original 29-10, tuned spreads 7-3) | 36-13 | 1900 ± 57 | 1960 |
| Tyranitar v1.6 | Team S, tuned spreads | 19-9, running | 1906 ± 71 | 1970 |

- The highest rating any of our bots has reached is 2066 (Dragonite v1.5).
- Dragonite v1.7 against v1.6, allowing for the opponents met: +27 Elo, likely range -56 to +109. Not shown to be better.
- Tyranitar v1.6 plays like v1.5 except that it keeps searching after turn 40, so their games with the same team can be read together.

**Merged on Dec 24**
- Tyranitar v1.6, live since 03:23 UTC.
- App: the Watch tab names turning points and marks every play; reviews use the same marks; a side "wins" only once the game is over.
- Engine: a spread tuner, a faster human-model layer, and a `plays` input that the App's reviews need. Dragonite's ladder play is unchanged.
- Saving ladder results takes 22 s instead of 90 s: only changed files are written, and each opposing team is matched to its archetype once. Output checked to be identical.

**Simulated team and style test** (`scripts/team-styles/`)
- 17 teams in six play styles against 50 weighted ladder-type teams. Two blocks of about 20,000 games, one here and one on the Teambuilder's machine.
- Block 1 is at 6,936 games. Block 2 is paused at 135 of 300 jobs, because the Teambuilder is choosing new teams first.
- Early reading at 5,508 games: cautious led on average (54.9%), then greedy (49.7%); minimax was last (39.7%). Each pair is still uncertain by 10 to 16 points, so no ladder pick was changed.

**Best of three (in progress, not live)**
- The local copy of the ladder client now follows a match: one team for up to three games, "ready" between games, one result per match, and it rejoins after a restart.
- One account can play both ladders at once from two processes. Each touches only its own format's rooms, and a short lock keeps them from mixing up teams.
- First rehearsal on a local Showdown server: a full match finished 2-0, open sheets were read, and there were no fallbacks, timeouts or crashes.

## Key decisions and why

- **Simulated games decide styles and viability; the ladder confirms.** The ladder is too slow for every pair. The simulator's team ranking agrees only partly with the ladder (correlation 0.35 to 0.47), so a team is called not viable only if it is far behind in both.
- **Choose on blocks 1 and 2, confirm on a third block with new seeds.** Otherwise the winner is partly luck.
- **A bot's version stays frozen while it plays.** Settings or code that change its play need a new version number and the owner's yes. Dragonite v1.8 and Dragonite's own tuned spreads both wait for that.
- **Tyranitar plays its own tuned spreads; Dragonite keeps the original ones.** The owner wants each bot to tune its own.
- **Bo3 starts with the frozen versions in open-sheet mode.** Showdown forces open team sheets in that format, so nothing is offered. Each bot gets a separate memory file there, because two processes must not write the same one.
- **Bo3 results stay apart from the normal ladder's.** It has its own ratings, and a result counts per match.
- **Instructions relayed by another agent are checked** against that session's record before anything goes live.
- **Browser tests run one at a time.** In parallel they overloaded the machine that also plays the ladder.

## What didn't work

- **Short search turns:** at 45 to 65 s, Dragonite v1.7 found no game for almost 90 minutes at a high rating. Turns of 120 s fixed it.
- **The Dragonite v1.8 opponent model** predicts better but doesn't play better, so there is no v1.8 yet.
- **Tuning Team A's spreads for Tyranitar:** nothing beat the original spreads.
- **Memory with open sheets:** both engines write their memory of opponents but don't read it in that mode, so in Bo3 each game starts fresh. The sheets' natures are dropped too. Found by both engine agents while preparing Bo3.
- **App Watch test without a Dragonite build:** failed because it waited for marks that only Dragonite gives. Fixed in the test.
- **First Bo3 rehearsal:** the test server refused two logins of one unregistered account. The rehearsal now treats test accounts as registered.
- **One Engine smoke test** timed out once on the busy machine and then passed three times alone.
- **Time estimates for the simulated test** were too short twice. Expect it around 09:00 UTC or later.

## Open issues

- **The scripts that run the bots are not in the repository.** The launchers, the client changes for Bo3 and for search turns, and the bots' memory files exist only on the machine that plays. They are lost if it is reclaimed. The scripts and client changes should be committed; login details and memory files (they hold opponents' names) must not be.
- Bo3 needs before going live: the rest of the rehearsal (the normal games on the same accounts hadn't started yet, and rejoining after a restart is untested), its own recording, and a place on the ladder page.
- Memory and natures with open sheets: the Engine agent is preparing the change. It alters how the bots play Bo3, so the owner decides whether it plays and under which version.
- Two bot accounts (Stockvish 1.0 and StockvishDragonite) still lack Showdown's bot rank and sit out. The owner has to request it.
- The App's bundled engine and `games.wasm` need a rebuild after the Engine merge.
- No answer yet from the Desktop project on its open questions in the pull request thread.
- The branches `claude/versus-tyranitar5` and `claude/versus-tyranitar6` must stay until the Versus agent sends the final results; their match pages read live data there.

## Next steps

1. Finish the Bo3 rehearsal, including a restart in mid-match, then start Dragonite v1.7 (Team A, greedy) and Tyranitar v1.6 (tuned Team S) on that ladder next to their normal games.
2. Record Bo3 matches separately and add them to the ladder page.
3. Commit the ladder launchers and client changes, without login details or opponents' names.
4. Add the four teams the owner asked for (dual weather, Charizard sun, rain, Torkoal sun) to the rotation when the Teambuilder sends them, expected around 06:00 to 06:30 UTC.
5. When both simulated blocks are complete: build the table with `scripts/team-styles/table.py`, confirm the leading styles on a third block, compare with the ladder, and report the best style and the viability of each team.
6. Merge the Versus agent's final match results (expected from about 05:00 UTC), with Tyranitar v1.6 as its own row in the Elo table.
7. Follow the Team A Fake Out trial (250 games, Dragonite v1.7, greedy; 3-2 so far) and compare it with v1.7's 173-77 with Team A.
8. Bring the owner Dragonite's own tuned spreads once they are tested.

## Rules to keep

- Reg M-D only. Never offer open team sheets. Always start the battle timer. Start no new round when the 5-hour usage is above 97%.
- Always name the model with its version: Dragonite vX.Y or Tyranitar vX.Y. Numbers are given only after passing tests and never change.
- No login details, opponents' names or private data in the repository. Opponents appear as "Opponent".
- Rent or spend nothing without the owner's clear yes.
