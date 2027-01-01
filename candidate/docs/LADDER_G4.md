# Garchomp `g4` for Stockvish Bot

Written Jan 1, 2027, for the integrator and the manager. **It may play once your timing check has passed and the manager has named the build.** Until then `g3` plays on.

**The owner's words**, Jan 1, 04:32 UTC, in the manager's session: "put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version". The yes covers later builds of Garchomp too. It covers Stockvish Bot and the normal ladder only: no other account, no tournament, no best of three, not the shared memory.

**What it isn't.** No gain over `g3` is shown: 50.29 ± 0.69 over 16,000 games, closed sheets alone 49.93 ± 1.00, on machines with matrix tiles and at one second. It is our latest build, not the candidate for Jan 8; that stays `g3` until `g4` has passed its strength test.

**What is new in it.** The search now keeps what `g3` forgot between turns: Leech Seed, binding moves, Glaive Rush, Curse, Destiny Bond, formes taken in battle, a traced ability on a Mega. It also reads their health as the middle of what a shown percentage can mean.

## Only these things differ from [`LADDER_HANDOVER.md`](LADDER_HANDOVER.md)

| | `g3` | `g4` |
|---|---|---|
| Source | `81cc5b2d5` or later | the commit of this page or later, same branch |
| Command | `PORTABLE=1 bash candidate/build/build.sh DIR` | `PATCH=g4.patch PORTABLE=1 bash candidate/build/build.sh DIR`, **a new `DIR`** |
| Patch, sha256 | `c1810801…` | `candidate/build/g4.patch`, `beab3bac969f2f82301d7ce5d0976837cefcb20a63ab788f25ed7e94cf830c6b` |
| Program in `DIR=/root/swarm/vs/g4p`, rustc 1.100.1 | `780c3ff3…` | `0c17837e71b1fd62ecb16ccf37ac8c0d3390ef35c88ccc76be318631182a2695` |
| Harness | of its `DIR` | **of its own `DIR`, never `g3`'s:** half of the repairs are in `tracker.js` and `state.js` |

**The same, unchanged:** both networks (`r8.bin` `dcc70495…`, `v15-preview.bin` `aff47bdc…`), `candidate/ladder/engine.sh` with `ENGINE`, `R8` and `REC`, `SAL_NOTILES=1`, the first start before the first clock, the team `d-00`, and the line for closed sheets, with the new `DIR`:

```
eng:2000:cts:pv=6800:ad:mem=MEMORY:mw=0.9/8@0.8:own:op:bk:tp=DIR/engine/data/teams_md.json:again=700:path=candidate/ladder/engine.sh
```

- **Memory of opponents:** keep the file `g3` uses on this account. The repairs don't touch its format, and someone we have met stays known. Still not `shared/mem-shared.json`, and still no `by=`.
- **Recording:** as before, but a new empty `REC` folder for each build, so that no count mixes two. Check after the first game: `grep -c "^go " REC/*.txt`.
- **Changing builds:** only between two games, never during one. Write down the hour and the last room of the old build.

## Fault check, mine: passed (Dec 31, 22:48 UTC)

600 games of this program against itself in real Showdown, without tiles, half closed and half open: 12,516 moves, no illegal or stand-in move, no timeout, no crash, no refusal. Slowest move 2,432 ms, slowest preview 7,028 ms. Most memory 158 MB a program, 262 MB for the match's node. Raw: `candidate/results/phase1/cleanp/`. Since then another 900 games of the same program, 500 of them with tournament teams (a pool of 6,522), also without a fault (`results/phase1/cleanq/`).

**What was different there from this page:**
- The program stood in another folder (file `230029b5`), so its sum differs, from the same source and patch.
- It was started by `candidate/match/new.sh`, with the same settings and without the recording.
- **Two practice games with this very program, line, `engine.sh` and recording** were played on Jan 1, 04:46 UTC: no fault, all choices recorded, slowest move 2,161 ms, preview 6,928 ms.
- Two games at once, nothing beside them, programs warm before the first preview, development teams, not `d-00`.
- It played on a processor without matrix tiles, where `g3`'s check had them only switched off.

## Timing check, yours, before its first game

As for `g3`: your 18 recorded previews and 38 recorded moves, beside the live games, a new program for each preview. If the middle preview has fewer than 20 searches or one takes over 7.5 s: `pvgrid=1`, and I play 100 games with it first. A move over 3 s or a preview over 8 s even then: it doesn't play.

## The rule for every later build (the manager, Jan 1)

- A build goes to the account only if it is our current build and has passed 600 games in real Showdown without a fault. Trial forms of a track don't go.
- Any illegal move, stand-in move, crash, timeout, move over 3 s or preview over 8 s on the ladder stops play; the build before it goes back until the fault is mended. Refusals for something hidden are listed.
- **Ladder results tune nothing, choose nothing and don't count toward the final test.** No claim about strength is made from them.
- Counting our first guesses (`reads.sh`) works for `g4` with its own `DIR`: the patch that prints them fits. It stays optional, never beside a live game.
