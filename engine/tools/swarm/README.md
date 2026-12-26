# Tuning teams on several machines

`setup.sh DIR` builds the tools and the opponents from this repository alone. `rank.py DIR HALF` looks for the best base among the 8,981 ladder teams;
`tune.sh DIR TEAMS N spreads|sets|members` tunes team N of a file (`spreadtune`). Both check against field B, which the tuning never met.

Our side previews as Dragonite does on the ladder (`own=MS`, default 400 ms per team and opponent; `tune.sh` gives the race its second human model). Until Dec 26 our four were drawn from the
human preview model, in the tuning and in `confirm.sh`: Team A Fake Out wins 80.8% of quick games with its own picks against 69.7%, so everything tuned before then was tuned for somebody else's picks.

`rank.py` since Dec 26: every team previews for itself in every stage (about 3.5 hours for half of the ladder's teams on 4 cores), beside the six teams of `data/teams_dragonite_own.txt`.

What counts as a gain: new games on field B, ahead by more than the error. A fast check isn't enough to recommend a team: the real search plays it too
(`confirm.sh DIR TEAMS SEED...`: field B and the 44 tournament teams of `teambuilder/meta/tour-field-2`, each team compared game by game with the file's first two), and the owner decides before a tuned team plays on the ladder. `data/teams_dragonite_sets.txt`
holds teams in testing (Team S with its tuned spreads, then ten teams with tuned items and moves), not recommendations.

`data/teams_dragonite_members.txt`: the two teams to beat, then those with changed members and the best lists of the ladder, for `confirm.sh`.

`field/`: the 50 sixes our bots met most since Dec 24 09:00 UTC (90.5% of 5,498 games), how they lead and what they bring, made by
`teambuilder/scripts/ladder-opponents.py --field`. The list of Dec 22 (`teambuilder/meta/ladder-field`) covers only 56% of v1.8's games, so rebuild it before a new
round of tuning. Opponents are named by their six, never by player. Since Dec 26 the sets, spreads included, are what our own games say (`tools/logs/field_sheets.js`).

`now/`: the same for the 60 sixes met since Dec 26 02:00 UTC (98.8% of 2,074 games). `compare.sh DIR TEAMS SEED...` plays every team of a file against them as often as we
meet them, with the real search and our own preview (`data/teams_dragonite_compare.txt`: the teams in question).
