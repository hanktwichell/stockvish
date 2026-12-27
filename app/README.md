# Stockvish

<img src="web/img/icon-512.png" width="96" align="right" alt="Stockvish icon">

Stockvish is a local engine app for Pokémon VGC (doubles) that:

- **Finds the best teams** for a regulation.
- **Picks your bring-4 and lead** at team preview against a specific opponent.
- **Recommends the best move** for any board state, with open or closed team sheets.

Battle mechanics come from the [Pokémon Showdown](https://github.com/smogon/pokemon-showdown) simulator, so abilities, items, field effects, Mega Evolution, Tera and the Champions stat system all follow real game rules. The decision-making on top of it is this engine's own: game-theory search, simulated games and usage-based set inference. Metagame data comes from [Smogon's monthly usage stats](https://www.smogon.com/stats/).

Supported regulations: every current Showdown VGC format from 2024 on. That includes Pokémon Champions **VGC 2026 Reg M-D / M-C / M-B** and Scarlet/Violet **Reg I / Reg G**.

## In the browser (no install)

Stockvish also runs entirely in the browser, from the project site's [`/app/`](https://hanktwichell.github.io/stockvish/app/) page. The same engine, simulator and usage stats run in Web Workers in your tab, and nothing is sent to a server. It works on a phone too.

- **First load** downloads about 6 MB (the simulator and engine, about 1 MB compressed), plus 1 to 2 MB of usage stats and teams per regulation.
- **Speed.** Searches run on up to 6 threads (2 on devices with 4 GB of memory or less), so the same thinking time gets less done than in the desktop app with all its cores.
- **Offline.** After the first visit it works without a connection (install it from the browser menu for an app icon). Regulations other than the newest need one online visit each first.
- **Usage stats** are baked into the build, so they only update when the site is rebuilt (`npm run build:web`, below).

- **Three engines.** The **Engine** menu in the top bar says who finds the best move in Champions regulations:
  - **Stockvish Dragonite** (the default) plays to how people play, and does better against them.
  - **Stockvish Salamence** expects the best reply. It beats Dragonite when the two meet on open sheets, so it's a good second opinion, and worth a try against another engine ([docs/BENCHMARKS.md](docs/BENCHMARKS.md#salamence-in-the-browser)). It loads (2 MB) with the first question it gets.
  - Both are Rust programs compiled to WebAssembly, running in your tab.
  - **Built-in search**, this app's own, gives another kind of analysis: worst case, the opponent's likely plays, two-turn tags, and simulated win chances for each preview pick. It uses Dragonite's model of how people play to predict the opponent.
  - **Team preview**, the **game and player reviews**, grades, Watch and Fair play use Dragonite, or the built-in search if you chose it.

## Install and run

You need **Node.js 22.18 or newer** ([nodejs.org](https://nodejs.org)) and **git**. Both are usually already on a developer laptop; check with `node -v` and `git --version`.

```bash
git clone https://github.com/hanktwichell/stockvish.git
cd stockvish/app
npm install      # first time only: downloads and builds the Showdown simulator (~2-3 min)
npm start        # opens http://localhost:3000 in your browser
```

The **Engine** menu works here too, with the engines the web version ships. After a change to `../engine` or `../salamence`, build them again (needs Rust with the `wasm32-unknown-unknown` target): `cd ../engine/web && npm install && node build.js`, and `npm run build:salamence` here.

Stop the app with `Ctrl+C`. In Chrome or Edge you can also install it as a desktop app (address bar → **Install Stockvish**). It still needs `npm start` running. To use another port, run `PORT=4000 npm start` (on Windows PowerShell: `$env:PORT=4000; npm start`).

**On your phone.** The layout works on a phone, for checking plays between games. Start the app with `HOST=0.0.0.0 npm start` (PowerShell: `$env:HOST="0.0.0.0"; npm start`). It prints an address such as `http://192.168.1.20:3000` to open on a phone on the same Wi-Fi. Anyone on that network can use the app while it runs, so only do this on a network you trust. Without `HOST`, the app only answers on your own computer.

The first time you pick a regulation, the app downloads its usage stats (about 10 MB) and caches them in `./cache`. After that it works offline, except for the Pokémon sprites.

## Using it

Pick a **Regulation** in the top bar. In the Battle Assistant, the slider from **Speed** to **Depth** sets how long the engine thinks, from 1 to 30 seconds. More time makes the win chances steadier; it rarely changes the best play ([measurements](docs/BENCHMARKS.md#thinking-time)).

### Team Finder

Click **Find best teams**. **Search** (Fast / Normal / Deep) sets how many teams and games it tries. You can optionally:

- **Build around** Pokémon by name (the finder chooses their sets), or **leave out** others.
- **Keep from your team:** paste one or more Pokémon under **Your team** in the Battle Assistant, then click the ones to keep. Their exact sets stay and the finder fills the other places.

Each result shows:

- **what to expect in real matches** against tournament teams, for two equally good players. It weighs two things the way real results say they should count:
  - its win rate in simulated games against the metagame (see **Test against** below)
  - how teams with each of its Pokémon really did, from every player's record in the regulation's online tournaments
- just the simulated win rate where there are no tournament records (Reg M-B, Scarlet/Violet formats)
- **tuned sets:** where another set people run did better than a Pokémon's most common one, what's different and what that won over thousands of games in real tournament teams
- **tuned stat points:** which Pokémon don't run the usual points for their nature, and what that won
- its speed control, Fake Out, Intimidate, redirection and weather cores
- shared weaknesses
- its best and worst matchups, naming the tournament teams (e.g. "Tzegu's team (1st)")
- a Showdown export

**Use as my team** loads a result into the Battle Assistant.

**Test my team** runs your own team (the one under **Your team** in the Battle Assistant) against the whole metagame instead of searching:
- its simulated win rate
- **Biggest threats:** the metagame Pokémon that beat most of your team one-on-one, with your answers to each (or "none") and how many metagame teams bring them
- **Every matchup**, worst first, naming each tournament team's player, placing and event
- **Swaps worth trying:** the three single swaps the model likes best, each played against the same teams, with the win-rate change and which threats the newcomer answers. **Use this version** puts it under **Your team**.
- **Set tweaks worth trying:** other sets, items and moves people run on your Pokémon. Each is played with the same luck as your team, so the change in win rate is the change's. **Use this version** edits that set in your paste.
- **Compare with a saved team:** pick one of your saved teams next to the button, and both play the same metagame teams. You get both win rates, both top threats, and every matchup with the change, biggest gains first.

**Beat their team** searches for teams built to beat the opponent in the Battle Assistant, e.g. the event winner you expect to face (their open sheet, or their likeliest sets on closed sheets). Teams are scored mostly against that team, with a little of the wider metagame so they stay playable, then each plays 16+ simulated games against it.

**Tournament teams**, below the results, come from the repo's team builder (`../teambuilder`):

- **Tested teams** (Reg M-D) are ranked as in `teambuilder/docs/TEAMS.md`. Load one as your team or as an open-sheet opponent.
- **Recent event top cuts** list the top 8 of the latest events for the regulation. **Use as opponent** loads that player's exact list as an open sheet, and **Use as my team** loads it as yours (stat points aren't published, so those are the usual ones). Where a list isn't available, **Use as opponent** fills a closed-sheet opponent with those six Pokémon and that player's Mega Stones.

**Test against** picks who the simulated games are against: the field forecast for the next major (real teams with their real sets, the default where there is one), or recent top cuts and teams drawn from usage.

### Play

Play whole battles against bots with a character of their own, or against the versions of our engines, on one difficulty scale. For Champions regulations.

1. **Choose an opponent.** Slide to your level or pick anyone from the gallery. Each bot has a way of playing, teams that go with it, and a weakness its description hints at. A trophy marks the ones you've beaten.
2. **Choose your team** (yours, a saved one, a tournament list, or paste one), open or closed sheets, one game or a best-of-three.
3. **Battle.** Click, tap or use the number keys. The bot decides before it could know your move, and never sees anything a player in its place couldn't.
   - **Hint** shows what Dragonite would play in your place. **Take back** plays your last turn again. A game with either doesn't count.
   - Reload or close the tab: your game waits for you.
4. **Afterwards** review the game, play again, or go on to a slightly stronger bot.

The ratings of the bots come from games among themselves and against our engines; the engines' own come from their matches. An engine (1 to 4 MB) is downloaded when you first pick it, or a bot that thinks with it, and works offline from then on.

### Coach

One thing to do next, and one place to start:

- **Review a game:** paste a replay, pick your side and choose **Guided review**. You play your costliest turns again before you see what was better. For a game on video, open it in **Watch** and choose **Guided review** there. For a best-of-three, **Guided review of all 3 games** picks the turns that cost you the most in the whole match.
- **Train:** your own puzzles from those reviews, the daily puzzle, or a turn from a top-rated game.
- **How to play my team** (also next to your team in the Battle Assistant): the plan, each Pokémon's job, what it knocks out and what knocks it out, who moves first, and your lead against the 16 common teams, found one at a time. You can stop and go on later, and print it.
- **Prepare:** **Make my opening book** finds your lead against eight teams, hardest first, with the lead of theirs to watch for. The teams are real ones that together look like what the next major should bring ([how](docs/META.md)); a regulation without a forecast has teams from its majors or recent top cuts. It takes about a minute.
- **Your progress:** reviewed games, and habits once a slip has come up five times over three games. It stays in this browser.

### Meta

- **What people will bring** to the next major: each Pokémon's share of teams with a likely range, next to the last major and the latest week online.
- **What to bring against it:** eight teams people have played, with their real records. Load one as yours or as the opponent, or test it against the forecast field.
- **The season so far:** every Champions major, who won, what did well and badly, and how the next one answered.
- **How far to trust it:** the blind test. The method is in [docs/META.md](docs/META.md).

### Fair Play

Paste the replay links of a match, or the match room's own link (or name a player, and it looks up their latest public best-of-three games) and click **Check**. For each player it shows:

- **How unusual their play is for a strong person,** next to where strong people and engines end up over as many turns. One match is almost never enough, and it says so.
- **How well they played:** win chance given up a turn, and how often it was the engine's pick, against tournament players and engines.
- **The turns that weigh most,** for and against. **Open** loads one on the board.

It says how unusual the choices are, never that somebody cheated: don't accuse anyone over it. Champions Reg M-C and M-D with open team sheets only. Everything runs on your device. How often it's wrong: [docs/BENCHMARKS.md](docs/BENCHMARKS.md#fair-play).

### Battle Assistant

0. **Import a replay (optional).** Paste a Showdown replay link or a whole battle log, or press **Browse top-rated games** to pick from the highest-rated public games of the selected regulation. Then choose which player you are and pick a turn.
   - **A whole best-of-three from one link:** paste the link of any of its games, or of the match room itself. The game opens, and its other games come up beside it with the score, one press each. **Save all 3 games to notes on …** logs the set at once, so the score, their leads and picks and their stat points are all there for what comes next.
   - Only games with a public replay can be found. If some are private, paste the link of each, one per line. The same goes for a set played as single battles.
   - **Put turn N on the board** fills both teams and the board as they stood at the start of that turn:
     - HP, status, boosts and positions
     - Mega/Tera, items used up and Protect last turn
     - Effects such as Encore, Substitute and Perish Song
     - Weather, terrain, Trick Room, Tailwind and screens, with turns left
     - Everything each Pokémon revealed so far
   - Sets nobody showed are guessed from what was revealed and from teams like theirs. Games with open team sheets use the real sets.
   - After **Find best move**, the result shows what the player actually clicked on that turn and where the engine ranks it.
   - **Review the game** grades every turn of the chosen player's game, like a chess engine's analysis.
     - Plays are marked in chess.com's words: !! Brilliant, ! Great, ★ Best, ✓ Good, ≡ Book, ✕ Miss, ? Mistake and ?? Blunder. What lies between Good and Mistake isn't marked.
       - **Brilliant** and **Great** are the engine's best play when few people would find one as good (at most 3 in 100, or 10 in 100) and the usual play is much worse.
       - **Book** is a usual, sound first turn. **Miss** lets a winning position go to about even.
       - Brilliant, Great and Book need Stockvish Dragonite, which knows how people play.
     - Each turn shows the engine's preferred play and an overall accuracy score.
     - **Guided review** has you play your costliest turns again before it shows what was better and why. They come back later under **Your puzzles**. Paste your team first, so it only suggests moves you run.
     - An **eval graph** plots how good the position was turn by turn, with the brilliant and great moves, misses, mistakes and blunders marked. Click a point to load that turn.
     - **Board** on any turn loads it onto the battle board.
   - **Puzzle: guess the play** loads a random turn from a top-rated game, from the winner's side. You pick among the engine's best plays and the play the player really made, shuffled. Then you see every option's engine value. It's 2 points for the engine's pick and 1 for the player's, with a running score in this browser. **Puzzle from this game** does the same with the loaded replay. **Daily puzzle** is the same game and turn for everyone that day (UTC). Only your first answer counts, and it keeps a streak.
   - **Review player** takes a Showdown username and reviews their most recent public games in the regulation (3 to 20). You get:
     - overall accuracy and their record
     - **What to work on**: the mistake patterns they repeat (Protected when attacking was better, stayed in when a switch was better, wrong target...), ranked by how many position points they cost
     - the costliest turns, each with an **Open** button that loads it onto the board
1. **Teams.** Choose **Open** or **Closed** team sheets.
   - **From a picture** (above either team box) reads a screenshot of Pokémon Champions' team screen instead, in any of the game's languages. Choose, drop or paste the picture, or give a link to a post on X that has one.
     - The **Moves** tab gives the Pokémon, items, abilities and moves. Add the **Stats** tab (as a second picture, or both in one) for the exact natures and stat points; without it they're the usual ones.
     - Anything hard to read is listed under the team, with what the picture seemed to say. A picture too blurry to trust is refused.
     - Pictures are read on your device and never uploaded. The first one downloads the text reader (about 5 MB). A post link is looked up through fxtwitter.com.
   - Paste your team in Showdown export format. **Save** keeps it in this browser under a name, and the **Saved teams** list loads it back (this regulation's teams first).
   - **Open sheets:** paste the opponent's sheet. Stat spreads aren't on open sheets, so missing EVs / stat points are filled from usage data.
   - **Closed sheets:** type the six Pokémon from team preview. The engine guesses their sets from the teams most like theirs that people have played (Reg M-D: 14,147 real teams; elsewhere usage stats).
   - **Speed tiers** (under the teams): your team, theirs and the metagame's 30 most-used Pokémon by actual Speed, with Mega Speed (and the Speed before Mega Evolving), Choice Scarf, and views for your Tailwind, their Tailwind and Trick Room.
   - **Notes on this opponent** (under their team): leads, revealed sets, habits. They're kept in this browser for that team's six Pokémon and open again whenever it comes up, for game 2 of a Bo3 or the same player later in a tournament.
   - **Game log:** after a game, **I won** / **I lost** under the board logs both leads and what they brought into those notes. An imported replay can be logged with **Save to notes on …'s team**. The notes then sum up their leads and picks, and team preview counts them in: what they brought before raises its odds in their likely picks, more so if they won, and your picks are ranked against that. A game from the last three hours counts as an earlier one of the same set.
   - **Next game:** once a game is logged, the button beside it (**Game 2 ▸**) goes straight to the preview for the next one. It shows the score, counts what they just did, and marks your own last pick so you can compare it with the new ones. Pressing the other result corrects the game instead of logging it twice. They also list what each Pokémon showed (moves, item, ability). On closed sheets, the likely sets for that team start from it.
   - **Their stat points:** open sheets hide them, but every hit and turn order gives something away, so on open sheets the app works them out over a best-of-three. It shows a range for each stat that the games have said something about, next to what it could have been before.
     - Showdown games: load the replay of any game of the match and press **Save all … games to notes** (or **Save to notes** for just one). They count from then on.
     - Games you play elsewhere: under the board, open **Their stat points** and add what you see, such as "their Incineroar's Flare Blitz on your Garchomp, leaving 43%" or "their Garchomp moved before your Kingambit". Adding a hit also sets the HP on the board. If something can't be right with the board as it stands, it says so and leaves it out.
     - Team preview and best moves then play up to three likely spreads of each Pokémon, each as often as it's likely. The table lists them. In our tests that made moves in games 2 and 3 slightly better ([measured](docs/BENCHMARKS.md#what-the-engine-does-with-them)). Damage numbers and speeds use the one in the middle. A tick box turns that off. Everything stays in this browser.
2. **Analyse team preview.** You get the recommended 4 to bring and 2 to lead, with a win chance and the alternatives. In Champions regulations all 90 ways to bring and lead play thousands of quick games against what people tend to bring with the opponent's team. You also see the opponent's likely picks and a 1-on-1 matchup grid with damage numbers. Click **Start with this** to set up the board. **Game plan** turns the preview into a one-page plan for the matchup: your bring and lead, plan B, their likely leads, the speed order, and for each of their Pokémon your answers, its big hits on your four, and who it outspeeds. **Print** it or **Copy as text**. **Why this lead** (Champions regulations, with Stockvish Dragonite) plays the recommended lead against each lead they're likely to open with. It shows your win chance against each, the weak spot and what does better there, the biggest hits both ways, and which parts of the lead matter: Fake Out, for example, is only called a reason if winning gets clearly harder without it.
3. **Battle board.** Set what's on the field:
   - Position of each Pokémon (left / right / bench / not brought)
   - HP %, status and stat boosts
   - Fainted, Mega Evolved, Terastallized, item used, Protect last turn, out for 1+ turns
   - Tailwind, screens, weather, terrain, Trick Room and gravity, with turns left
   - Closed sheets only: the opponent's revealed moves, item and ability, which narrow down their possible sets

   - **Effects** (per active Pokémon): Encore (move + turns), Substitute (HP left), Perish Song count, Taunt and Disable (move + turns), confusion, Leech Seed, Salt Cure, drowsy from Yawn, Throat Chop, charging a two-turn move (with target), and must recharge. The engine enforces these: an Encored Pokémon can only use its Encored move, Taunt and Disable remove moves, a charging Pokémon is locked in, and Perish Song faints at 0.

   Keep **Lead turn** ticked on turn 1 so switch-in effects (Intimidate, weather, terrain) are applied for you.
   The **Damage & speed** panel under the board updates as you edit:
   - Every active matchup, with damage ranges and KO chances, plus what changes if a Pokémon Mega Evolves or Terastallizes.
   - The turn's speed order (Tailwind, Trick Room, paralysis and Mega Speed included), with priority moves and speed ties.
   - Under closed sheets, it also shows how fast each opponent could be.
   - A **Crits** toggle redoes every calc as a critical hit.
   - **Switch-ins:** the strongest hit each benched Pokémon (yours and theirs) would take if it came in now, with Intimidate on entry applied.
4. **Find best move.** A first answer comes within a few seconds and gets steadier until the thinking time is up. **Stop** ends it early and keeps the answer so far. The engine ranks your plays (move + target, Mega/Tera, or switch for each Pokémon) and shows the opponent's likely plays. Under the recommendation, a short **why** gives the numbers behind each action: damage and KO chance with who moves first, or how hard a switch-in gets hit. After the turn plays out, update the board and click **Next turn**. It counts down durations (including Encore, Taunt, Disable and Perish Song), turns drowsy into sleep, and marks the active Pokémon as no longer able to Fake Out. Then ask again.
   - **Compare engines** (Champions regulations, when Stockvish Dragonite is there) runs all three engines on the board and lists their plays side by side, marking the plays another one also lists. When they disagree, it's a close or tricky turn.
   - **Play a turn ▸** picks your play and their reply from every legal option. It starts on the engine's pick and likeliest reply after **Find best move**. The simulator plays the turn and the board moves to the result: HP, boosts, field, effects, KOs. It asks you who comes in after a KO or a U-turn, and whom Revival Blessing brings back. **◂ Back** undoes the turn, and **Same plays, other luck** replays it with other damage rolls, accuracy and speed ties. It's an analysis board for exploring lines. Choose **Engine picks (hidden until played)** as their reply to practice against the engine. It draws a human-like reply, picks its own switch-ins, and tells you what it played after each turn. Tick **Grade my play** and each of your plays is marked against the engine's ranking (Brilliant … Blunder, as in the game review), with your accuracy for the game so far.
   - **Copy link to this turn** (on an imported Showdown replay) copies a short link that opens that replay at that turn, from that side.
   - **Share position** copies a link that opens this board and both teams in anyone's Stockvish. Everything travels inside the link; nothing is uploaded. Links from the web version work anywhere; links from the desktop app open that computer's app.

What the numbers mean:

- **Position:** the expected board score after the turn against the opponent's best mix of replies. 50 is even.
- **Worst case:** the score against their most punishing likely reply. Hover it to see which reply. When that reply costs the recommendation 3+ points, the card names it under **Watch out for**.
- **Win chance:** games played to the end by the engine's own heuristic players.
- **Mix:** how often the game-theory optimal strategy uses this play. Doubles turns are simultaneous guessing games, so mixing your plays is often correct.

### Watch a match

The **Watch** tab plays a Pokémon Champions battle with an eval bar under it: each side's chance to win, both sides' best play, and a graph by turn. Choose the match's regulation at the top first.

1. **Pick the video.**
   - A **YouTube link**, to a video or a live stream. Press **Start the eval bar** and share this tab when the browser asks: a page can't see inside YouTube's player otherwise. This needs Chrome or Edge on a computer.
   - **Open a video file** you've downloaded or recorded. Nothing has to be shared, and it works in any browser.
   - **Share another tab or window**, for other sites and for videos YouTube won't play inside a page.
2. **Give the teams, if you like.** Broadcasts' current team sheets are read when they're shown. Otherwise paste the sheets or use pictures. With closed sheets, leave the boxes empty or type the names you know, and the likeliest sets are used. A sheet added in the middle of a game keeps the turn and HP.
3. **Watch.** When both players are choosing and the screen holds still, the turn is read and judged, quickly at first and then deeper. Click the graph to go back to a turn, or **Open this turn on the board** to study it.

Under the graph the page tells the story of the match, and adds to it turn by turn:

- **Turning points:** the up to three turns that moved the bar most, with what happened in them ("Garchomp used Earthquake: Gholdengo fainted") and how both sides' plays were marked. Click one to go to that moment.
- **Every play:** what each side did each turn, marked Brilliant to Blunder as in the game review, with what the engine would have played. A play is only marked if the video showed enough of it. One the engine hadn't thought of is marked a little later, once it has had time to look. Marks need Stockvish Dragonite; the turning points don't.

**Stat points.** If both teams' sheets are there, the page also reads how much each hit took and who moved first. That gives away the stat points the sheets hide, more with every game of the match. Open **Stat points** under the story to see the likely range of each stat for both teams. The eval bar uses them from then on; a tick box turns that off. Damage only counts when it's clear which hits caused it, which is about half of them. Two hits on the same Pokémon in one turn count together.

**Who won?** When the game is over, the page says who won, in which turn and with how many Pokémon left, and marks the last turn too. It goes by the faints it read. If the video doesn't tell, as with a forfeit or a cut at the end, it asks you. **Who won?** under the teams says so at any time, and **Not right?** changes it. Over several games it keeps the score.

**Guided review.** Press it under the teams and say which side you were. The win chances and marks disappear, the video goes to your costliest turns one at a time, and you choose a play before seeing what was better. The turns come back later as puzzles in the Coach tab. A turn needs enough of your play on the video, and the review needs Stockvish Dragonite. If you've watched several games of the match, it offers to go through all of them together, costliest turns first.

**Something misread?** Press **Correct this turn** under the teams. You can put right who's out, HP, status, Mega Evolution, items, stat changes, weather and the like, and what each Pokémon did. Later turns are worked out again from there, and the marks with them. If the page counted a turn that wasn't one, press **This wasn't a new turn**. Where a play is missing from the table, **Fill in** opens the same form. Everything can be undone.

What it reads, in any of the game's languages:

- **The battle screen:** who's out, HP, status, who has fainted, and weather, terrain, Tailwind, screens and their turns.
- **What the game writes during a turn** ("The opposing Sneasler's Attack fell!"): stat changes, used-up items, moves and abilities, Mega Evolutions, Protect, Taunt, Encore and the like. They're listed under each side's team. On closed sheets, the guessed sets follow what each Pokémon has shown.

It can't know a hidden set, or what the video skips: after a jump, stat changes from before it are only known if you watched them. So the bar is an estimate.

The spectator's screen (broadcasts and watched battles) is read best. Your own screen works too, without the conditions on each side.

## How it works

| Piece | File | What it does |
|---|---|---|
| Formats | `src/data/formats.ts` | Lists VGC regulations from Showdown (rules, Mega/Tera, restricted limits). |
| Usage stats | `src/data/usage.ts` | Downloads Smogon "chaos" stats, picking the best-sampled recent month and rating cutoff, and caches them. Brand-new regulations borrow the previous one's stats, corrected by their own tournament lists. |
| Tournament lists | `src/data/lists.ts`, `src/data/lists/` | What players really brought: items, moves, natures and whole sets from the full lists of online tournaments. `npx tsx scripts/fetch-lists.ts` collects them after new events. |
| Tuned stat points | `scripts/tune-spreads.ts`, `src/data/spreads/` | The stat points that win the most for each set the finder gives out, where they beat the usual ones. About an hour a regulation; needs Rust. |
| Tuned sets | `src/data/tuned-sets.ts`, `src/data/sets/` | What each common version of a set wins over the most common one. `npx tsx scripts/tune-sets.ts` measures them, about 15 minutes a regulation. |
| Replay import | `src/data/replay.ts` | Replays a Showdown protocol log into per-turn board snapshots, plus what each side did each turn. |
| Matches | `src/data/match.ts`, `web/match.js` | Finds the other games of a best-of-three from the link of one, or of the match room. |
| Sets | `src/data/sets.ts` | Most likely set per species, random sets drawn from the usage distribution, and generated sets for species with no data. Every set is checked by Showdown's validator. |
| Board → battle | `src/engine/state.ts` | Builds a real Showdown battle matching the board: HP, status, boosts, items, Mega/Tera, field, side conditions, Protect counter, Fake Out eligibility, volatile effects, and the move restrictions they cause. |
| Damage | `src/engine/calc.ts` | Runs Showdown's damage formula with a fixed roll and no crits, so every modifier applies. |
| Damage & speed panel | `src/engine/report.ts` | Calcs for every active matchup (with Mega/Tera variants) and the speed order, fast enough to refresh on every edit. |
| Evaluation | `src/engine/eval.ts` | Scores a position: remaining HP and status, boosts, immediate KO threats (with speed order), speed control, screens, Tera in reserve. |
| Heuristic player | `src/engine/policy.ts` | A fast rule-and-damage-based player used for playouts and as the default opponent. |
| Move search | `src/engine/search.ts` | For each scenario: enumerate both sides' joint actions, screen them by simulation, build a payoff matrix, solve for the Nash equilibrium and expand it with best responses. Then look a second turn ahead for the leading plays, and play out the top options for win chances. |
| Game review | `src/engine/review.ts` | Runs the search on every turn of a replay and grades each play by how much position the engine thinks it gave up. |
| Marks | `src/engine/grades.ts` | Brilliant to Blunder, from what a play gave up and how many people would find a better one. Used by the reviews, the coach and the Watch tab. |
| Player review | `src/engine/profile.ts` | Reviews a player's recent games and groups their mistakes into patterns. |
| Closed sheets | `src/engine/worlds.ts` | Samples several plausible opponent scenarios (sets, unrevealed back Pokémon) consistent with what has been revealed, and averages over them. |
| Team preview | `src/engine/preview.ts` | Builds a damage/speed 1-on-1 matrix and scores all 90 × 90 bring/lead combinations. Solves that matrix game, then plays simulated games between the strongest picks. |
| Team preview, quick games | `src/engine/quick-preview.ts` | Champions regulations: races all 90 of your picks over the same fast games against the opponent's likely ones. |
| Coach tab | `web/coach.js` | What to do next, the opening book, puzzles and habits. |
| Guided review | `src/engine/guided.ts`, `web/watch-coach.js` | A review's costliest turns, or a watched match's, searched again for longer, as questions with the answer hidden. |
| Play | `src/play/`, `web/play.js` | Battles against the bots. `game.ts` and `view.ts`: the battle and what you may see of it; `brain.ts`, `think.ts`, `style.ts`: what a bot does; `cast.ts`: who they are. `npx tsx scripts/rate-bots.ts` measures them. |
| Engine versions | `scripts/build-versions.ts`, `engines-src/`, `web/engines/`, `web/play-engines.js` | Every version of our engines that can be built for the browser, each from its own commit with its own networks. Needs Rust. |
| Why this lead | `src/engine/lead-coach.ts` | Explains a bring and lead: quick games against each of their likely leads, then the same games without one part of the lead at a time. |
| How to play a team | `src/engine/guide.ts`, `web/guide.js` | The Teams project's guide writer (copied to `src/data/guide/` by `npm run guide`, which `build:web` runs first) with this app's sets and damage. |
| Team finder | `src/engine/teamfinder.ts` | Models the metagame as recent tournament top cuts plus usage- and teammate-weighted teams, then starts from tournament and usage-built teams and improves the best by changing one member at a time. Simulated games against the metagame and the Pokémon's tournament records decide every step. |
| Fast games | `games/`, `src/engine/fast-games.ts` | The finder's and team preview's games in Champions regulations: [Tyranitar](../tyranitar)'s battles and quick pilots, built to `web/games.wasm` (`node scripts/build-games.mjs` after changing either; needs Rust with the `wasm32-unknown-unknown` target). |
| Salamence | `salamence/`, `src/engine/salamence-worker.ts` | Stockvish Salamence's best move in the Engine's worker, built to `web/salamence.wasm` (`npm run build:salamence` after changing `../salamence`) |
| Their stat points | `src/engine/spread-evidence.ts`, `match-points.ts`, `spreads-worker.ts` | Weighs the spreads people run by the match's hits and turn orders, picks up to three that stand for them, and hands those to Dragonite and Salamence. |
| Tournament ratings | `src/data/results.ts` | How each Pokémon has really done, from the standings in `teambuilder/meta/events`. Worked out when the app loads them, so new events count by themselves. |
| Workers | `src/engine/pool.ts`, `worker.ts` | Spreads simulations across your CPU cores. |
| Team pictures | `web/team-image.js`, `web/picture.js`, `src/data/team-image.ts`, `web/ocr/` | Finds the six panels in a screenshot and reads the text in the browser ([Tesseract.js](https://github.com/naptha/tesseract.js), Apache 2.0, with its trained data), then matches it to the names in `src/data/names.json` (from [PokéAPI](https://github.com/PokeAPI/pokeapi); rebuild with `scripts/build-names.ts`). |
| Watching | `web/watch.js`, `web/watch-fix.js`, `web/battle-image.js`, `src/engine/watch.ts`, `src/engine/watch-fix.ts`, `src/engine/battle-text.ts`, `src/engine/watch-story.ts`, `src/engine/watch-hits.ts` | Plays the video, reads the battle screen and the game's messages off its frames, follows the match turn by turn for the engine, and says what happened in each turn. The messages' wording (`src/data/battle-text.json`) comes from the text files in the pokemon-showdown package; rebuild with `scripts/build-battle-text.ts`. |
| App | `src/server.ts`, `web/` | Local web server and browser UI. |

`npm test` runs these tests:

- the replay parser
- finding a match's other games, against a made-up replay site
- teams read from pictures, on the text of real screenshots in eight languages
- following a match from what its screen shows, over 24 simulated games
- correcting a misread turn: 12 simulated games with one thing misread at a time, which have to come out as if it was read right
- how a watched game ended: 16 simulated games, also with lines misread and missing, which may be left open but never given to the wrong side
- the hits and turn orders read off a watched match: eight simulated matches, also with lines missing, where nearly none may be impossible with the real stat points
- move marks and player-review mistake classification
- playing against the bots: hundreds of whole games, that nothing hidden reaches the page or the bot, that every team is legal, and that each bot plays the way its description says
- the engine versions: each loads and answers with moves that can be made
- board effects
- the opponent's likely stat points: that every hit and turn order is read right, and that they reach the engines
- Revival Blessing: whom it brings back, and that it works once a game
- an end-to-end smoke test: stats, sets, team preview, the damage panel, and move search with open and closed sheets

`npm run typecheck` type-checks the code.

`npm run test:ui` drives the app in a real browser, with its own server:

- open-sheet preview, board, damage panel, Encore and best move
- replay import, with the engine-vs-played comparison
- a whole best-of-three from one link (`test/match.cjs`, with a made-up replay site)
- the Team Finder
- the thinking-time slider, with answers that update and Stop (`test/think.cjs`)
- a team from a picture (`test/picture.cjs`, which draws its own team screen)
- a match on video, as a file and in a shared tab (`test/watch.cjs`, which draws its own match)

It needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`) and skips if they're missing.

`npm run build:web` builds the static web version into `site/` (served by the project site at `/app/`). Commit `site/` after rebuilding: Pages serves it as it is. `npm run test:web` builds into `scratch/` and runs the browser test against that build.

`npm run benchmark` checks how often the engine picks what top-rated players clicked in public replays. Results and history are in [docs/BENCHMARKS.md](docs/BENCHMARKS.md). Add `--engine rust` to score the Engine project's simulator on the same positions.

## Design and roadmap

- [docs/DESIGN.md](docs/DESIGN.md): product direction, brand, and the reasoning behind architecture and engine choices.
- [docs/ROADMAP.md](docs/ROADMAP.md): what's done, what's next, and ideas.
- [docs/BENCHMARKS.md](docs/BENCHMARKS.md): agreement with top players, run by run.

## Limitations

- The engine looks one turn ahead exactly, by simulating it, and judges the resulting position with a heuristic evaluation. Win chances come from games between its own fairly simple heuristic players, so treat them as relative, not as calibrated odds.
- Under closed sheets it averages over sampled opponent sets. It doesn't reason about what you have revealed to the opponent.
- The board editor covers the common battle states and volatile effects. Rarer ones (Torment, Heal Block, Destiny Bond, Ally Switch counters and so on) aren't editable.
- Results depend on Smogon ladder usage data for the chosen regulation.
