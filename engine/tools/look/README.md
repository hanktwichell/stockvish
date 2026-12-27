# The look of team preview, trained on our own ladder games

Team preview plays short games for every plan (the race) and mixes in what a network makes of the first position (`lk=SHARE/FILE`, `src/search/preview.rs`). v1.10 uses Salamence's
network, trained on its games against itself. This trains that network further on who won the ladder games of all our bots.

```bash
git archive origin/main ladder | tar -x -C DIR        # the integrator's records (public logs, names scrambled)
python3 -I tools/look/games.py DIR/ladder/games.json DIR/ladder/logs DIR
lookcheck DIR/games.tsv DIR/ours.txt DIR/foes.txt DIR/values.tsv race=64 rec=DIR/first.rec     # 4 minutes for 16,000 games on 4 cores
python3 tools/look/train.py DIR data/candidates/salamence_net.bin NEW.bin                      # 6 minutes: the test on the last four days, then the network
python3 -I tools/look/weigh.py DIR DIR/values.tsv OTHER.tsv      # does another way of playing the race (`lookcheck` with other settings) know better who wins?
```

`lookcheck` needs `$VGC_EVAL_WEIGHTS` and `$VGC_HUMAN` as the engine plays with them. `games.py` takes the opponents' sets from `tools/swarm/{field,now}`: renew those lists first, so that the
games against new teams count too.

**How it is judged.** Each day's games by a network trained only on the days before. Strong bots and weak opponents win whatever their plan, so what counts is two games between the
same two teams: did the better plan win? The table shows the share of who won explained there. It is small for anything: one plan against another moves a game's chance by a few points, the dice by fifty.

**What to watch for.** Never train or test on sets read from the game itself. A game shows more of a team the longer it lasts, so the first position "knows" how it ended: a network trained that way
looked twice as good on its own kind of positions and was no better than Salamence's on honest ones.

`book.py` mixes the network into a preview book (`tools/swarm/book.sh`), whose own scores come from simulated games only.
