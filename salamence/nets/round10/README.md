Networks of v1.5's self-play round 10 (docs/LOG.md), for measuring. No release loads them; `$SAL_NET=salamence/nets/round10/b64.bin` does. Same format and tables as `../salamence.bin`.

- `a64.bin`: 64 wide, two deep, trained on the first 300,000 games; 52.4% ± 1.2 against `../salamence.bin` at equal steps
- `b64.bin`: the same on all 600,000; 51.4% ± 1.3 against `a64`
- `a128.bin`: 128 wide, three deep, first 300,000 games; judges better, twice as slow
- `c64.bin`: from `b64`, on the newest 600,000 of 900,000 games; 51.8% ± 1.3 against `b64`
- `c128.bin`: from `a128`, 16,000 steps on the newest 600,000 of 900,000 games

`c64.pt` and `c128.pt`: the same two as PyTorch weights, to carry training on from (`train/train.py --init`).
