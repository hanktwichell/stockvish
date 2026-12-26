# First ladder build (proposal, nothing built yet)

**Dec 26, 12:30 UTC: there is no build to play.** Lever 1 was dropped at full search depth (49.3 ± 2.4 over 1,200 games). What follows holds for the next candidate, with its lever in place of lever 1.

I play nothing on the ladder myself. The integrator starts a build, on accounts registered as bots, with the owner's word. No opponent names, chat or raw replays come into the repository.

**What plays.** The base chosen by the base match, plus lever 1: with closed sheets, 30% of the weight in working out their reply goes to an opponent who has to guess our sets. With open sheets it plays exactly as the base. If the simulator test at full depth (`blind1600`) drops lever 1, there is no build worth playing yet. If Metagross wins the base match, it already has lever 1, and the first build is Metagross v0.2 with its own memory of opponents.

**What is not shown.** That it is stronger than its base: against itself in the simulator +2.8 ± 3.6 at little thinking time, nothing shown against another engine, nothing at all against people.

**Before it is handed over**
1. The base match is finished.
2. The build plays move for move like its base with the switch off (200 simulator games).
3. Health check in Showdown at 2 s: 200 games each against Dragonite v1.8, Tyranitar v1.9 and Salamence v1.3, development teams, new seeds `health-1`, closed sheets. That is ± 7 points for each, so it can only stop a broken build. Stop if there is any illegal move, fallback, crash or late answer, or if the upper end is below 50% against any of them. Otherwise it goes on, and nothing is changed because of a score. I propose older versions instead of the frozen ones: they show the same faults, and the final opponents stay unused.

**What the ladder should answer, fixed before the first game**
- **Faults:** illegal moves, fallbacks, crashes, moves over 3 s, previews over 8 s. Any one stops the round until it is fixed.
- **Real players:** how often our first guess at their move, leads and four is right, for players we know to be human, for bots and for unknown ones apart. Compared with the 12% of the simulator's ladder player.
- **Large differences only:** 250 games each with Salamence v1.4, same team, shuffled together over the same hours. The difference is known to about ± 13 to 18 points, so only one above about 15 points means anything. A smaller one keeps nothing and drops nothing.
- Best of three only after the closed-sheet round is clean.

**Handover to the integrator:** commit and branch; build steps; one settings line for closed and one for open sheets; network files with their sha256; the book of known teams; memory on, the candidate and Salamence v1.4 each with a file of its own (using the memory our bots share needs the owner's yes); 2 s a move (never over 3), preview budget 6.8 s; the health check's files.

**Earliest date:** early on Dec 27 UTC. After today's simulator tests: base match about 5 hours, build and its simulator checks about 4, health check about 2. It does not wait for the 4,000-game match, but it shares this one machine with it: the health check goes first.
