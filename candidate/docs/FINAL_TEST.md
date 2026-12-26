# The final test (proposed Dec 26, before any candidate exists)

Only the owner can change this file once he has accepted it. It runs **once**, on one frozen commit, with one set of settings for every part.
If a machine or harness breaks and a match has to be repeated, both results are reported. No shard is dropped because of its score.

## Frozen before the first game
- **Candidate**: one commit, one network, one settings line. One core a game, moves in 1-3 s, preview under 8 s.
- **Opponents**, each with the settings of its own release:

| Engine | Release | Commit |
|---|---|---|
| Dragonite | v1.9 | `1d1c9eba4656e7d620798c23b54cafa4b4b3e822` |
| Tyranitar | v1.10 (harness `a47ea9f045a0`) | `c1970a17d1890a5bf64061f40e3d8431628a3ad0` |
| Salamence | v1.3 | `c281c101944afd7d0ad973a315e079b50c87b5c4` |
| Metagross | v0.2 | `7c52c5f27a45ffd695d1154cf33d42232298de5c` |

  These are the newest today. If a newer release is out at the freeze, the owner says whether it replaces the one above. Nothing is ever trained or tuned against any of them; development uses older versions.
- **Showdown** commit `6b6a5c7b17d1d401c508083951078cb94c6a60ee`.
- **Teams**: `metagross/teams/final.txt` (125 teams from events of Dec 23-24). No engine was trained, tuned or played on them, and I have not opened the file. Every engine's book of known teams is made without them.
- **Seeds**: `final-1-<match>-<shard>`, used for nothing else.

## Scoring
Real Showdown, wins plus half the ties, paired games (same two teams, sides swapped), 95% interval from the pairs. A second interval that resamples teams is printed beside it. An engine's own memory lasts 50 pairs and is then wiped, for both sides alike.

## 1. Beats every engine
- Eight matches: the four engines, closed and open sheets. **1,000 pairs (2,000 games) each.**
- **Pass**: lower end above 50% in all eight. **Goal**: 60%.
- What this asks: 2,000 games give about ±2.2 points. To pass all eight with 90% certainty the candidate must truly score about 54.5% against every one of them. At a true 52% it passes about 1 time in 250.
- Cost: 56-74 hours of a 4-core machine.

## 2. Hard to exploit (at most 55%)
Played with open sheets in the simulator at the candidate's shipped settings, on the same held-out teams. Each exploiter may use the development teams as much as its budget allows.
- **E1, the copy.** Holds the exact frozen candidate, everything but its dice. Two versions are made and the better one (chosen on development teams) plays:
  (a) asks its copy 6 times a turn and 6 times at preview what it would do, and answers that (`metagross/exploit`), tuned over at most 30 settings;
  (b) a network trained by results against the frozen candidate for **24 hours of a 4-core machine**.
  Then 1,000 pairs.
- **E2, the student.** Has no copy. It meets the candidate **200 games in a row**, both sides keeping their memories, and after each game may spend 60 s of one core on everything it has seen: a model of the candidate's moves and leads refitted from all earlier games, and a choice among eight ways of playing by what has won so far. Ten runs, fresh memories each time. The score that counts is games 101-200 of every run (1,000 games).
- **Pass**: the score is at most 55%, for both. The interval is printed; if it crosses 55% the report says "not shown".
- Check of the check: E1 and E2 must first beat Metagross v0.2 playing its likeliest move by at least 55%. If they can't, they are too weak to prove anything.

## 3. Adapts
The candidate against its own twin: same commit, memory and adaptation switched off. Both play the same opponents, teams and seeds; the difference is what counts.
- **Returning opponents**: six older engines and human-like players, each met 100 times with the same team (1,200 games a side).
- **Habits**: eight players with a fixed habit each (always leads the same two, always protects on turn 1, never switches, and so on; the list is written before the candidate is frozen), 100 games each a side.
- **Strangers**: every game a new team and no history, 2,000 games a side.
- **Pass**: lower end above 0 for returning opponents and for habits; for strangers, lower end above -2 points.

## 4. Plays normal
The panel of `metagross/panel2` (human-like player, rule-based players, older versions) in Showdown, closed and open, 1,000 games for the candidate and the same 1,000 for our best engine at the freeze (today Salamence v1.3).
- **Pass**: at least level overall, with the lower end of the difference above -2 points, and at least 95% against the rule-based players if the best engine manages that.

## 5. Real ladder (needs the owner's yes, bot accounts, the integrator)
- Candidate and best engine with the same team on two registered bot accounts, both running over the same hours, the order drawn at random. **At least 500 games each**; then the same for best of three (at least 250 sets each).
- **Pass**: lower end of the difference above 0.
- **Honest warning**: 500 against 500 only sees differences of 6 points or more, and sees a true 6-point lead only half the time. A 3-point lead needs about 4,200 games each. I expect "not shown" here unless the candidate is far ahead.

## 6. Clean
Every game above: no illegal move, fallback, timeout or crash. **Pass**: all zero. Move and preview times are listed as median, 99% and worst.

## Against strong humans (a proposal, needs the owner's yes)
- Ten invited players with a proven record (a top-cut at a regional or higher, or the ladder's top 100), who know they face a bot. Ten best-of-three sets each, open sheets, over private challenges. **100 sets.**
- Fair teams: the player brings two teams; the bot plays one of them against the other in half the sets, and its own team in the rest.
- Each player gets 20 of the bot's games to study first, and meets it on two different days, so we also see whether they learn to beat it.
- 100 sets give about ±10 points: a true 60% would just count as shown. It is said as sets won, first day and second day apart.

## Report
One table with every line's games, score, interval and pass, fail or not shown, failures first, and the machine-hours used. If any line fails, it stays a candidate.
