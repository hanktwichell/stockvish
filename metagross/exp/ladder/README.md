# Learning from the ladder's own games (Dec 30)

`../../ladder` holds about 20,000 games our engines played on the ladder (public logs and records), 447 opponents, most of them bots. Metagross met only 51 different opponents in
1,293 games, five of them in 859. So what "the opponent" does on the ladder can be learned, unlike in self-play. Salamence did it for its v1.3 (its log); here the
shared tools and our own networks are used, nothing of Salamence's inside Metagross.

- `data.sh`: `fill.js` writes both sheets into each log (ours from the team files, theirs inferred from the whole game), `engine/tools/logs/ingest.js` makes positions, `split.py` keeps only the
  opponents' choices and splits them, `humanrec` writes records. Output `data/ladder/`: not for the repository. Opponents appear as numbers; chat and names are dropped.
- Split: `late` = the last tenth of the games by date; `new` = one opponent in eight, never trained on; opponents seen with a team of `teams/final.txt` are left out.
- `train.py`: fits a network of our shape on them, from n122 or from `panel2/nets/human.bin`.

**Rule, written before any of these numbers.**
1. *Offline.* The network must foretell choices on both `late` and `new` better than n122's and `human.bin`'s first guesses, by 0.05 or more a slot against the better of them. Else: stop.
2. *Simulator.* `../people/`'s match with this network as `people=NET`, shares 0.2 and 0.4, new seed 611, 500 pairs a member and arm. Candidate = larger loose-group gain. Goes on if that gain's whole
   95% range is above 0 and the strict group loses no more than 2. Then the candidate alone on seed 612, 1,000 pairs, same two conditions. (`ladder-search` stands on Salamence's network of the same ladder: it plays like the ladder, not
   like an independent test of it.)
3. *Full time.* Showdown, closed sheets with memory, no harm: against Salamence v1.3, 300 pairs, the candidate against v0.3's settings on the same pairs, not worse than -3 points.
4. Then it is v0.4 for the normal ladder, by the owner's standing rule; the ladder says what it is worth.
