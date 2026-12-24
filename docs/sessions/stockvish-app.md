# Session handoff: Stockvish app

State as of 24 December 2026. Covers the session that built and maintains `app/`. Fuller reasoning is in `app/docs/DESIGN.md`, measurements in `app/docs/BENCHMARKS.md`, plans in `app/docs/ROADMAP.md`, and how to use it in `app/README.md`.

## Goal

An app the user can run on a laptop with the engine. Pick a regulation and it finds the best teams. Give it both teams, with open or closed team sheets, and it says the best four and lead, and the best move for any board. It grew from there at the user's request: game reviews, puzzles, practice, teams read from pictures, and an eval bar beside a video of a match.

The user named it **Stockvish**. The logo is Dracovish: logo A in the website header, icon B as the app icon. They asked for the `.md` files to be kept current while working, and for work to be coordinated with the other agents.

## What was built

- **Local app and web build.** `src/server.ts` with `web/` runs on the laptop. `npm run build:web` makes the committed static copy in `app/site`, which runs in the browser with no server.
- **Team Finder,** ranked by quick simulated games and real tournament results, with tuned sets and stat points. Deep search uses a stronger player for the last rounds. Also "Test my team", "Beat their team" and comparing two versions.
- **Battle Assistant:** team preview, best move, damage and speed panel, replay import, analysis board, practice with a coach, puzzles, game log, next game of a best-of-three, sharing by link.
- **Two engines:** the Engine project's Rust simulator ("Stockvish Dragonite", WebAssembly) for Champions regulations, and the older TypeScript search ("Built-in search") for the rest.
- **Teams from pictures,** read on the user's device.
- **Watch tab:** a YouTube video (by sharing the tab), a video file or a shared window, with an eval bar, both sides' best plays and a graph. It reads the battle screen and the game's messages.

### Latest work

1. **Turning points of a watched match** (live). Up to three turns that moved the bar by 12 points or more, with what happened and how both plays were marked, and a table of every play. `src/engine/watch-story.ts`, `web/watch.js`.
2. **chess.com's marks** (live): Brilliant, Great, Best, Good, Book, Miss, Mistake, Blunder, in the Watch tab, both reviews and the coach. All rules are in `src/engine/grades.ts`.
3. **Marking plays the engine didn't look at** (not live, see below):
   - Dragonite's `best` now takes `plays`, choices to value even if its search would leave them out. The Engine session added it (commit `2a1a788cd`, on main).
   - The review, coach, puzzles, best move on an imported replay, and the Watch tab ask about the play that was made. The Watch tab does so when it has time, and shows "Thinking…" until then.
   - With one Pokémon left, Dragonite's choices had no names ("move 4"). Fixed in `position-log.ts`.
   - A replay move now counts as aimed at whoever stood there when the turn began, not at a Pokémon that switched in. If Follow Me drew it, or a Pokémon on that side had just fainted, it's marked only if both possible targets give the same mark.
   - A move seen in a video without a Mega Evolution is no longer marked as the one with it.
   - Of 587 fully seen plays in 60 top games, 586 got a value, up from 421. This was measured on a private engine build with the same change.

## Where things stand

- **Live:** `main` has the app up to `b0f064e94` (items 1 and 2). The Watch test passed on the live site.
- **Pushed, not handed over:** `claude/nice-fermi-jbh448` at `b5f897d30` has the source for item 3, without a rebuilt site.
- **Only in the session's container:** a local merge of `main` with the new engine (`2e9d05500`) and a rebuilt `app/site`, uncommitted. Nothing is lost if the container goes: merge `main`, build the engine and rebuild the site.
- **Tests on that rebuilt version:** typecheck and all 13 suites pass. So do the UI and picture tests on the local app and the web build, the finder test on the web build, and the Watch test on the web build. **The Watch test on the local app failed once** (open issue 1).

## Key decisions, and why

- **Marks go by win chance given up,** with the Engine project's own cut-offs (3, 7 and 15 points). Costs count half in decided positions. A play the engine mixes in at least 10% of the time is never below Good, since doubles turns are guessing games.
- **Brilliant and Great mean "few would find it"** (at most 3% and 10% of players, by Dragonite's model of human play) and the usual play is much worse. chess.com asks for a sacrifice, which doesn't carry over to this game.
- **No Inaccuracy,** because the user's list left it out. Plays costing 3 to 7 points show no mark but still lower the accuracy.
- **A turning point is a swing of the bar, not a bad mark.** A critical hit or a good read turns a match too, and the page says when neither play was a mistake.
- **Leave out rather than guess.** Unknown targets, unreadable lines and hidden choices stay unknown. A half-seen play is marked only if 80% of what it can have been gets the same mark.
- **Private by design.** Pictures and video frames are read on the device and never uploaded. The app doesn't download videos.
- **One owner per folder.** This session edits only `app/`. Changes elsewhere are asked for, as with `plays`. The integrator session merges to `main`, which deploys the site.

## What didn't work, or was corrected

- **How real a "cost" is.** 60 top games suggested that giving up 10 points goes with winning about 8.5 points less often. A larger sample (1,306 plays, 575 games) says about 3, and only just beyond luck. The Engine project found about 56% of the size on 983 games. The marks are useful, but don't oversell them.
- **A false alarm.** In the 60 games, players won 67% after the newly valued "mistakes". Many were the same opening in the same matchup. In the larger sample those plays' costs mean as much as any other's.
- **Marking turns where one Pokémon's choice is hidden.** Tried on known plays: only 24% could be marked, and 88% of those were right. The review leaves such turns out.
- **"The right side wins" in mid-game,** when the engine was merely sure. Only a finished game is won now.
- **A browser test that needed Dragonite.** It failed where the engine isn't built. Test with it, with `BUILT_IN=1`, and with an empty `VGC_ENGINE_DIST`.
- **YouTube playback** can't be tried from the development container. A drawn match in a stand-in player is used, and no way around the block was attempted.

## Open issues

1. **`test/watch.cjs` on the local app timed out once** (90 s, at line 165) waiting for the play the engine had left out. It ran beside three other test lanes. The same step passed on the web build in that run, and on the local app with the private engine build. The cause isn't known: it may be load, or a real gap in how `web/watch.js` comes back to such a play (`wanted`, `asked` and `failed` in `judge`, `think` and `markTurn`). Settle this before handing over.
2. **The coverage count (586 of 587)** was being repeated on the merged engine when this was written. No result yet.
3. **In the same run the local UI test's team preview used the built-in search,** where earlier runs used Dragonite. The test passed. Not looked into.
4. **Not covered by marks:** turns where a Pokémon fainted or was stopped before it moved, and a match's last turn.
5. **Brilliant is barely tested:** about 10 cases in 586 plays.
6. **Never tried on real playing streams:** how many messages are caught, other overlays, and where the left side's ability banner sits.
7. **Unanswered question to the user:** is "Built-in search" a good name for the older engine? It stays unless they say otherwise.

## Next steps

1. Run the local Watch test on its own a few times with `UI_DEBUG=1`, and fix what it shows (issue 1). Look at issue 3.
2. Commit the merged and rebuilt `app/site`. Keep the new `site/engine/SOURCE.txt` this time, because the engine really changed. Usually it's restored after a build.
3. Push, and give the integrator the commit, what changed and which tests ran. Run the Watch test against the live site once it's merged.
4. After that, from the roadmap: try the Watch tab on real streams, read other broadcasts' team sheets, correct a misread turn in place, and say how a watched game ended.

## Practical notes

- Build the engine with `node engine/web/build.js`, the fast games with `node scripts/build-games.mjs` (in `app/`), and the site with `npm run build:web`. Rebuild the fast games when `tyranitar/` changes. The integrator checks that `games.wasm` rebuilds to the same bytes, which needs the same checkout path.
- `app/scratch/` is git-ignored and holds throwaway scripts and measurements. Public battle logs used for measuring contain player names, so they stay out of the repository.
