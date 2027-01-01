# Teams for self-play

Pools `bin/gen` plays with, without players' names or nicknames (unpack with `gunzip -k`). None has a six of `teams/dev.txt`, `final.txt` or `final2.txt`; other projects' locked sets were not checked.

- `train_all.txt.gz`: 9,552 teams, most from the ladder in December 2026, the rest from our team generator
- `lad.txt.gz`: 1,621 teams our ladder opponents played, unseen parts of their sets filled in
- `own.txt.gz`: our 22 teams

The tables for `train/train.py` come from `target/release/tables tables.json`. `../../nets/human.bin` (from open-sheet games between people, VGC-Bench logs) is one of `gen`'s `other=` opponents.
