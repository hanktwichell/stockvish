# For the integrator

## The frozen build
- `salamence/` on this branch, network `nets/salamence.bin` (sha256 `718ef566b22bdb42e38eeb5b409ed161097985e55d0f5fc9d855b63fb6ab5ee8`). Settings: `floor=1:pfloor=1`, which are the defaults.
- It hasn't played anyone but engines and hasn't been near a ladder account.

## Build and run
1. `cd salamence && RUSTFLAGS="-C target-cpu=native" cargo build --release`, **on the machine that will play**. The program picks up the
   processor's matrix tiles (AMX) by itself, but the rest is fixed at build time.
2. Harness player: `eng:2000:cts:pv=8000:ad:tp=engine/data/teams_md.json:path=salamence/target/release/salamence-engine`. No `mem=`: it keeps nothing between games.
3. One core a game, about 60 MB. No GPU. At 2,000 ms a move the slowest answer in the matches here was about 2.2 s, and 8.5 s at the preview:
   for a hard limit of 8 s at the preview use `pv=7400`.

## Before the ladder
- It only knows Reg M-D.
- Declining open sheets, turning on the timer and everything else around a live game is the harness's and the client's job; nothing here does it.
- On a processor without AMX the network is several times slower. 500 ms here was level with 2,000 ms, so 2 s leaves room, but play a few hundred games with `match/sal.sh` on the new machine first.
- It always takes the likeliest choice of its mix. That scored best against engines; people who see it often could learn it. `floor=0.2` plays the mix instead, dropping only choices it gives less than 20%.

## Against a known engine
`SAL_SET="floor=1:pfloor=1:people=nets/vs-dragonite.bin:ph=0.98:pe=0:ps=0:cap=0.5"` leans on a model of Dragonite v1.5's choices;
`nets/vs-tyranitar.bin` with `cap=0.9` on Tyranitar v1.2's. The results of both are in the README.
