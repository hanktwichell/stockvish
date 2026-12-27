# Stockvish roadmap

This is a living plan. Move items between sections as they land or get reprioritized, and record the reasoning behind decisions in [DESIGN.md](DESIGN.md).

## Done

- Team Finder for every VGC regulation from 2024 on (Champions Reg M-B/M-C/M-D, SV Reg G/I), with restricted limits.
- **Team Finder on real results:** about 15 times as many games in the same time, tournament records in every comparison, an expected real win rate as the headline, and a “Who really wins” table.
- Team preview: bring-4 and lead, the opponent's likely picks, and a 1-on-1 matchup grid.
- Best move for any board state, with open or closed team sheets, a Nash mix and win chances.
- Board effects: Encore, Substitute, Perish Song, Taunt, Disable, confusion, Leech Seed, Salt Cure, Yawn, Throat Chop, charging two-turn moves and recharge. All are enforced by the engine.
- Stockvish branding: logo A in the header, icon B as favicon, Apple touch icon and installable PWA.
- Live **Damage & speed** panel under the board:
  - Every active matchup, with damage ranges, KO chances and "if Mega" / "if Tera" variants.
  - The speed order, with Mega Speed, closed-sheet max Speed, priority moves and ties.
- **Replay / battle-log import:**
  - Load any turn of a Showdown game onto the board, with inferred sets.
  - Compare the engine's pick with what the player clicked.
- **Thinking time slider:** from speed to depth like on chess sites, with an answer at once that gets steadier while the engine thinks, and Stop.
- **Revival Blessing:** the board, both kinds of search and the Showdown player choose whom to bring back, and remember that the move is spent.
- Browser test of the main flows (`npm run test:ui`).
- **Benchmark** against top-rated replays (`npm run benchmark`, [BENCHMARKS.md](BENCHMARKS.md)). The first tuning rounds took top-1 agreement from 7.9% to 18.0%.
- **Second-turn lookahead** for the leading plays, with common random numbers. Top-1 agreement rose to 23.6% and per-Pokémon agreement to 44.9%.
- **Game review** ("Stockvish analysis"): every turn of a replay marked in chess.com's classes, Brilliant to Blunder, with an accuracy score.
- **Eval graph** in the game review: position score turn by turn, with the swing turns marked.
- **Player review**: a player's recent games reviewed together, with accuracy, mistake patterns ranked by cost, and the costliest turns.
- **Switch-in calcs** in the damage panel, for both benches, with Intimidate on entry.
- **Phone layout**, and `HOST=0.0.0.0` to open the app from a phone on the same Wi-Fi.
- **Why this play:** the calc and speed facts behind each recommended action.
- **Crits toggle** in the damage panel.
- **Saved teams** in the browser, per regulation.
- **Share position:** a link that opens a board and both teams in anyone's Stockvish (nothing uploaded).
- **Compare engines:** Salamence, Dragonite and Stockvish's own search side by side on one board.
- **Stockvish Salamence** as a second engine for Best move, in the browser: one that expects the best reply, where Dragonite plays to people's habits ([DESIGN.md](DESIGN.md#layout-and-ui-conventions), [BENCHMARKS.md](BENCHMARKS.md#salamence-in-the-browser)).
- **Opponent notes** per opponent team, in the browser, with a **game log** (leads and picks from the board or an imported replay) that team preview learns from: their likely picks lean toward what they did before, most of all after a game they won ([BENCHMARKS.md](BENCHMARKS.md#what-earlier-games-say)).
- **Next game** of a best-of-three: from a logged game straight to the next preview, with the score and your last pick beside the new ones.
- **Watch out for:** the TS search names the opponent reply behind each play's worst case.
- **Test my team:** your own team against the metagame, with every matchup, its biggest threats, the swaps worth trying and set tweaks (another item, or one attack for another), all played with the same luck as your team.
- **Revealed sets in the game log:** what their Pokémon showed in your logged games, which closed-sheet set guesses then start from.
- **Replay turn links:** a short link that opens a Showdown replay at a turn, from a side.
- **Beat their team:** teams built to beat a given opponent's team.
- **Compare two versions** of a team against the same metagame.
- **Speed tiers** with Mega Speed, Scarf, Tailwind and Trick Room views.
- **Real sets:** new regulations use the full lists from their own online tournaments, in every part of the app, and top cuts load with their exact lists.
- **Tuned stat points:** the finder's teams run the points that won the most for each set, not the usual ones, and Test my team tries them on yours. Worth about 1.3 points on the third of teams it changes, in games against teams it hadn't seen ([BENCHMARKS.md](BENCHMARKS.md#tuning-stat-points)).
- **Tuned sets:** the finder gives each Pokémon the version of its set that won the most over thousands of games, and says what it changed. Test my team tries every common set, item and move, status moves included.
- **Analysis board:** play a turn with any two plays and the board moves to the result (switch choices included), with Back and a reroll for other luck. **Practice mode:** the engine picks their replies in secret, so you can play a game out against it, with **grades** for each of your plays and a running accuracy.
- **Game plan:** a printable one-page plan for a matchup after team preview: the bring and lead, plan B, their likely leads, the speed order, and how to handle each of their Pokémon.
- **Puzzles:** guess the play on real turns from top-rated games, scored against the engine and the player, plus a **daily puzzle** with a streak.
- **Browse top games** for the selected regulation in the app (top 30 public replays by rating), no links to paste.
- **Stockvish on the web:** a static build at the project site's `/app/`, with the engine in Web Workers and no server ([DESIGN.md](DESIGN.md#static-web-build-app)). It works offline after the first visit.
- **Two engines:** Best move can use the Engine project's Rust simulator (WebAssembly, in the tab) for Champions regulations; boards typed in by hand become a Showdown log + request for it. Team preview uses its model of human play for the opponent's likely picks, and quick games against those for yours: 58.1% against the engine's own preview over 480 games ([BENCHMARKS.md](BENCHMARKS.md#team-preview-which-four-to-bring)). So do the game and player reviews (in the desktop app and the web build alike). It's the default since the benchmark scored it through our converter: 26.6% / 29.3% top-1 (open / closed) against 17.6% / 20.7% for the TS search.
- **UI pass:** a one-row top bar, recommendation callouts, sprite chips in pick tables, a sticky board action bar, compact bench cards, HP-coloured sliders, board keyboard shortcuts, sprite strips for opposing teams in the finder and Test my team, and no sideways scrolling on phones ([DESIGN.md](DESIGN.md#layout-and-ui-conventions)).
- **Finish my team:** the Team Finder keeps the Pokémon you pick from your pasted team, with your exact sets, and fills the other places. Any number of fixed Pokémon now gives several different teams (two or more used to give one), and the results say how far luck alone can move a win rate.
- **Surer, faster team ranking:** finalists race, so the leading teams get most of the games, and each win rate shows its margin of luck.
- **Bars in the options tables**, for mixes, likelihoods and win chance given up.
- **Tournament teams** in the Team Finder: the team builder's tested teams and recent event top cuts, each one click from the Battle Assistant. The finder also tests its teams against those top cuts: up to half its metagame is real tournament teams.
- **Teams from pictures:** a screenshot of the game's team screen, or a post on X with one, becomes either team, in any of the game's languages, with exact stat points from the Stats tab ([DESIGN.md](DESIGN.md#teams-from-pictures)).
- **Watching a match with an eval bar:** a YouTube video or stream, a video file or a shared window, read turn by turn, with the bar, both sides' best plays and a graph. The game's messages give stat changes, used-up items and what closed sheets hide. Open sheets are read off current broadcasts; closed ones are guessed ([DESIGN.md](DESIGN.md#watching-a-match)).
- **Turning points of a watched match:** the turns that moved the bar most, why, and every play of both sides marked Brilliant to Blunder ([DESIGN.md](DESIGN.md#the-story-of-a-match)).
- **Correcting a misread turn** in place, with the later turns worked out again ([DESIGN.md](DESIGN.md#correcting-a-turn)).
- **Stat points off a watched match:** hits and turn orders read off the screens narrow down both teams' points, for the page to show and the bar to use ([DESIGN.md](DESIGN.md#hits-and-turn-orders-off-the-screen)).
- **How a watched game ended:** who won, when and with how many left, the last turn's marks, and the score over several games. Where the video doesn't tell, the page asks ([DESIGN.md](DESIGN.md#how-a-game-ended)).
- **Why this lead:** the preview's lead against each of their likely ones, its weak spot, what does better there, and which parts of it matter ([DESIGN.md](DESIGN.md#why-this-lead)). First part of the coach for tournament players.
- **Guided review:** your costliest turns, one at a time: choose, then see what was better and why. The turns come back as **Your puzzles** ([DESIGN.md](DESIGN.md#guided-review)).
- **Guided review of a watched match:** the same from a video, with the video standing at each turn ([DESIGN.md](DESIGN.md#guided-review)).
- **Guided review of a whole best-of-three:** one review over all its games, the costliest turns first, from a Showdown link or a video.
- **Coach tab:** what to do next, an opening book for your team against the teams the next major should bring, your puzzles, and the habits your reviews keep finding ([DESIGN.md](DESIGN.md#the-coach-tab)).
- **Reviews use your own team** when you've pasted it, so they no longer recommend moves you don't run.

- **Play:** whole battles against bots with a character of their own and against the versions of our engines, on one difficulty scale ([DESIGN.md](DESIGN.md#playing-against-the-bots)).
- **Why this lead** uses what a best-of-three has shown of their stat points.
- **The meta forecast:** what people will bring to the next major, what does well against it, and every Champions major so far. Blind-tested on 16 majors: 88.6% of team slots right ([META.md](META.md)). The Team Finder tests against the forecast field, 94 real teams.
- **Fair play:** a tab that compares a player's choices with what strong people and engines do in the same positions, and says how unusual they are. With it, how accurate the best tournament players are, and what a match gives away about stat points ([DESIGN.md](DESIGN.md#fair-play), [BENCHMARKS.md](BENCHMARKS.md#fair-play)).
- **The opponent's stat points over a best-of-three:** worked out from saved replays and from hits and turn orders added on the board, shown as ranges, and up to three likely spreads of each Pokémon for the engines to play with for the rest of the set ([DESIGN.md](DESIGN.md#their-stat-points)).
- **A whole best-of-three from one link:** any of its games, or the match room, brings all of them, to switch between and to save to the notes together ([DESIGN.md](DESIGN.md), "Replay import").

## Next up

0. **Their stat points, next steps.**
   - Ask the Engine project to read `spreads` in its own worker, and the desktop app to pass them to its native engine. Until then the desktop app's best moves use the usual points.

0. **Fair play, next steps.**
   - People known to have had help. The followers it learned from are simulated.
   - More strong bots written by others: nine were tested, and only one plays clearly better than people do.
   - Closed sheets: the guessed sets make honest people look engine-like too often.
   - Refit it when Dragonite or its model of human play changes: `scripts/fairplay/`. Then also let its second look vary the opponent's stat points, which the engine doesn't get yet.
   - Somebody who only lets an engine stop their worst blunders (1 turn in 12) rarely shows, even after 20 matches. More matches a player, or a judge closer to the truth, might help.
   - A curve for the score with the longer upper tail it really has, so that "1 in N" fits high scores too.
   - Scarlet/Violet would need a stronger judge: the built-in search hardly tells people from engines.
   - Learn from more games: a season of tournament logs would tell the best players from the rest more surely.

0. **The meta forecast, next steps.**
   - Score the January 2027 forecast once Atlanta, Sydney, Mérida and Birmingham are played, then refresh weekly with new online events.
   - Bring in what kind of event it is: Worlds, with its invited field, was the worst forecast.
   - Rate teams nobody has played yet: join the matchup ratings with the finder's simulated games, and check on later majors whether both together say more than either.
   - Battle logs of large online tournaments, if enough players' replays are public.

0. **Playing against the bots, next steps.**
   - Teams of the bots' own for older regulations; there they play tournament lists.
   - Ratings against people: the bots are measured against each other and our engines only.
   - A rating of your own from your results.

0. **How to play this team.** A guide for any saved or pasted team: what to lead and bring against the common tournament teams, and where each Pokémon belongs. The Teams project writes the text (`teambuilder/src/guide.mjs`), the app plays the matchups.

0. **The coach, next steps.**
   - The guided review of a watched match on real recordings: so far it is tested on drawn screens.

0. **Watching a match, next steps.**
   - Read more of the hits: 50% count now, two on the same Pokémon included. The biggest group left out is attacks whose target isn't clear.
   - Take what was learned along to the Battle Assistant with **Open this turn on the board**.
   - Check it on real streams that play, not only stills: how many messages are caught, where the left side's ability banner is, other overlays, cameras over the game, phone recordings.
   - Team sheets in other broadcasts' styles (NAIC and Worlds 2026 look different), and in other languages.
   - Put in a turn the page missed. A misread turn can be corrected or taken out, but not added.
   - See what broadcasts really show when a game ends. No real picture of it was found, so the page goes by the faints. A result screen that names the winner would settle forfeits too.
   - Tell who lost when both sides' last Pokémon faint in one turn. The page asks for now.
   - Tune the Brilliant limit on more games: 9 plays in 421 are too few to check it.

1. **Raise benchmark agreement further.** The weight sweeps on the 30-game set have hit a plateau (see [BENCHMARKS.md](BENCHMARKS.md)), so the next gains need new information, not new weights:
   - **Behavioural priors** (the main reason the Engine agrees more; see BENCHMARKS): learn from many top replays how often each species Protects, switches or uses each move in comparable spots (turn number, HP, speed matchup), and use that as the opponent model's prior instead of a flat heuristic.
   - **Per-player adaptation** during a match: shift the opponent's mix toward what this player has done so far (moved up from "Later").
   - Benchmark Reg I and both players' sides, to check the findings carry over.
2. **Close the gap to the Engine on the shared Reg M-D set** (see [BENCHMARKS.md](BENCHMARKS.md#shared-reg-m-d-set-with-the-engine)). The gap is its human-play policy. Its policy is now our opponent prior, validated on open and closed sheets: across four runs, top-1 is +62 / −44 and top-3 +87 / −50 positions (p = 0.10 and 0.002). Next:
   - Use the prior in the TS team preview and game review too.
   - Fit our own policy on Reg M-A/M-B replays, for formats the Engine doesn't cover.
   - Try a softened open-sheet mode (sheet sets plus a usage-sampled world).
3. **Benchmark on real ladder games.** The repo's `ladder/` now records the engine's live Reg M-D games with full logs. Use those logs (and the Engine's shared 30-game set) as benchmark sets alongside the top-replay set.
4. **Web build follow-ups.**
   - Rebuild `site/` whenever the engine or usage stats change (usage is baked in at build time).
5. **Closed-sheet follow-ups.**
   - Refresh the teams as the regulation moves: the Engine project's `tools/logs/refresh_meta.sh`, then `npx tsx scripts/fetch-teams.ts` and rebuild the site.
   - Collect teams for Reg M-C (its lists are here; its open-sheet ladder battles aren't).
   - Stat points aren't on any sheet. Damage and turn order during the game say something about them; the Engine's ladder player already infers them.
6. **Team preview follow-ups.**
   - Use it for the built-in engine as well, which still solves its own damage-and-speed table.
   - Learn from teams nobody has logged: public battles say what people really bring with a given six, which predicts better than the model does.
   - Opponents learn too: they saw your picks. How much a real one adjusts to yours hasn't been measured.
   - Tried and dropped: four drawn teams for the engine's preview search (0.9 points for four times the wait, within the noise).
7. **Review calibration follow-ups.** Check the TS search's review losses against final game results, and set its limits from that. Correct the win estimate for opponent rating (it runs about 10 points high against 1,650+ players and 5-10 low under 1,450), once replays carry ratings into the review.
8. **Player review follow-ups.**
   - Patterns that need board context, such as "Protected into a setup move" or "attacked into Wide Guard". They need the opponent's actual action on that turn, which the replay has.
9. **Team Finder follow-ups.**
   - Done: games on Tyranitar's battles, and real tournament records in every comparison.
   - Propose changes by the tournament ratings and the games so far, instead of drawing newcomers by usage alone.
   - After new events: `npx tsx scripts/fetch-lists.ts`, `npx tsx scripts/tune-sets.ts` (about 15 minutes a regulation), `npx tsx scripts/tune-spreads.ts` (about an hour, needs Rust), then rebuild the site.
   - Done: the Engine project's set data. Its usage file wasn't better than the app's, but the ladder teams behind it are, weighted by how many Pokémon they share with the opponent (see [BENCHMARKS.md](BENCHMARKS.md#guessing-a-closed-teams-sets)).
   - Use the ladder teams in the finder too: for what's most common (then re-run `tune-sets.ts`) and for the metagame it tests against.
   - Ratings by set: the lists make it possible, but few sets have enough teams yet.
   - Re-run `scripts/finder-vs-tournaments.ts` and `.py` when a regulation has a few new events, and check the weights still hold.
   - The quick games overrate Indeedee-F with Armarouge (52% where real teams won 45% in Reg M-C). Find out which habit of the pilots causes it.
   - Tuned sets fit the metagame, not the team they're on. Fitting them to one team needs far more games than anyone waits for; the desktop app could do it in the background.
   - Done: sets and stat points tuned again for Reg M-D on 4,798 lists (121 Pokémon instead of 70, 74 better stat points). With a strong player they win 1.5 points more than the first tuning (see [BENCHMARKS.md](BENCHMARKS.md#the-second-tuning-against-the-first)). Repeat it when the metagame moves.
   - Tried: a strong player picking among the quick one's favourite items and moves. It mostly agrees, and its other picks win no more ([BENCHMARKS.md](BENCHMARKS.md#letting-a-strong-player-pick-the-items-and-moves)). Sets are about as good as this kind of tuning gets.
   - Done: a better player for the finder's last rounds, at Deep only. It adds 0.2 to 0.4 points to the best team and stops its games flattering it; at Fast and Normal luck hides the difference ([BENCHMARKS.md](BENCHMARKS.md#a-better-player-for-the-finders-last-race)). More would need a better quick player: it still picks who gets that far.
   - Stat points for one exact team: Tyranitar's optimizer does it in a minute natively and could run behind a button in the desktop app.
   - Weight the metagame by what the ladder plays (`ladder/` has opponents' teams), not only usage and top cuts.

## Later

- **Damage panel follow-ups:**
  - Let a user pin an opponent's set for the whole match.
- **More board effects:** Torment, Heal Block, Destiny Bond, Imprison, Ally Switch's protect counter, Commander, Wide Guard / Quick Guard history, Focus Energy, Laser Focus, and partial trapping (Whirlpool, Fire Spin) with turns.
- **Deeper lookahead** in endgames (3+ turns when few Pokémon remain), for Perish Song endgames, Trick Room turn counts and Protect stalling.
- **Closed sheets, information side:** model what the opponent knows about *your* sets, and value not revealing information.
- **Better win chances:** calibrate the playout policy against replay outcomes, so the reported chances become closer to real odds.
- **Team Finder:** show which tested team does best into each event's top cut, and weight event teams by recency and placing (today they fill up to half the metagame, newest first, equally weighted). Export a ladder-ready Showdown paste with EV/SP explanations.
- **Packaging:** a one-click desktop build (e.g. a single executable or an Electron/Tauri shell) for players without Node. The web build covers most of this need now; a desktop build would mainly add more threads.

## Ideas parking lot

- "Why" follow-up: name the opponent reply each recommended play guards against (needs per-reply payoffs from the search).
- Game log, next steps: a per-player view across teams.
- Test my team, next steps: status moves and spreads (needs a judge beyond the damage table, e.g. a few games per candidate); more games for the top version before calling it better.
- Puzzles, next steps: puzzles picked for turns where the engine and the player agree, so the answer is clear; the same options for everyone on the daily puzzle (a fixed engine seed, or the options in the link).
- Replay links, next steps: carry a finished review, so the link opens with grades.
- Analysis board, next steps: a branch tree instead of a single undo stack; a stronger practice opponent (the search's own pick from their chair, at a chosen strength); a practice game log you can review afterwards.
